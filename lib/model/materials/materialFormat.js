// src/model/materials/materialFormat.ts
const iconPattern = /^icon\/(skill|item)\/[a-zA-Z0-9_]+\.png$/;
const facePattern = /^face\/[^/\\:]+\.webp$/u;
function materialFormat(data, icons, hd = false) {
	if (data.length < 24 || data.length > (hd ? 24 : 8) * 1024 * 1024) return;
	if (data.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") {
		if (data.toString("ascii", 12, 16) !== "IHDR" || !data.includes(Buffer.from("0000000049454e44ae426082", "hex"), 24)) return;
		return "png";
	}
	if (!icons && ["GIF87a", "GIF89a"].includes(data.toString("ascii", 0, 6))) return "gif";
	if (!icons && data.readUInt16BE(0) === 65496 && data.readUInt16BE(data.length - 2) === 65497) return "jpeg";
	if (!icons && data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP") {
		if (data.readUInt32LE(4) + 8 !== data.length) return;
		return "webp";
	}
}
const blobPattern = /^files\/[a-f0-9]{64}$/;
function parseCatalog(data) {
	const rows = JSON.parse(data.toString("utf8"));
	if (!rows || typeof rows !== "object" || Array.isArray(rows) || !Object.keys(rows).length || Object.entries(rows).some(([k, v]) => !/^(gs|sr|zzz|bh3|hyg|hna|nxx)\|[a-zA-Z0-9]+\|/.test(k) || typeof v !== "string" || !blobPattern.test(v))) throw Error("素材索引无效");
	return rows;
}

export { blobPattern, facePattern, iconPattern, materialFormat, parseCatalog };