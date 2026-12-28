import { artworkDisk } from "./artworkDisk.js";
import { lookupArtwork, officialArtwork } from "./artworkIndex.js";

// src/model/mihoyo/artwork.ts
const cache = /* @__PURE__ */ new Map();
const pending = /* @__PURE__ */ new Map();
const capacity = 12582912;
let used = 0;
async function readImage(url, limit, timeout) {
	const response = await fetch(url, {
		redirect: "error",
		signal: AbortSignal.timeout(timeout)
	});
	const type = response.headers.get("content-type")?.split(";")[0].trim();
	if (!response.ok || !response.body || !type || ![
		"image/png",
		"image/webp",
		"image/jpeg"
	].includes(type) || Number(response.headers.get("content-length")) > limit) {
		await response.body?.cancel();
		return "";
	}
	const parts = [];
	let size = 0;
	for await (const part of response.body) {
		size += part.length;
		if (size > limit) return "";
		parts.push(part);
	}
	return size ? "data:" + type + ";base64," + Buffer.concat(parts).toString("base64") : "";
}
function birthdayArt(url) {
	return url && officialArtwork(url) ? readImage(url, 4194304, 5e3).catch(() => "") : "";
}
let activeDownloads = 0;
const waiting = [];
async function download(url, deadline) {
	const bytes = await artworkDisk.get(url);
	if (bytes) {
		const type = bytes.subarray(0, bytes.indexOf(0)).toString();
		if ([
			"image/png",
			"image/webp",
			"image/jpeg"
		].includes(type)) return "data:" + type + ";base64," + bytes.subarray(type.length + 1).toString("base64");
	}
	if (activeDownloads >= 4) await new Promise((resolve) => waiting.push(resolve));
	else activeDownloads++;
	try {
		const left = deadline - Date.now();
		if (left <= 0) return "";
		const value = await readImage(url, 524288, Math.min(left, 3e3));
		if (value) {
			const [header, payload] = value.split(",");
			await artworkDisk.put(url, Buffer.concat([Buffer.from(header.slice(5, -7) + "\0"), Buffer.from(payload, "base64")]));
		}
		return value;
	} finally {
		const next = waiting.shift();
		if (next) next();
		else activeDownloads--;
	}
}
function icon(url, timeout) {
	const hit = cache.get(url);
	if (hit) {
		cache.delete(url);
		if (hit.expires > Date.now()) {
			cache.set(url, hit);
			return hit.value;
		}
		used -= hit.value.length;
	}
	const active = pending.get(url);
	if (active) return active;
	if (timeout <= 0 || pending.size >= 48) return "";
	const task = download(url, Date.now() + timeout).then((value) => {
		if (value) {
			while (cache.size >= 96 || used + value.length > capacity) {
				const key = cache.keys().next().value;
				used -= cache.get(key).value.length;
				cache.delete(key);
			}
			cache.set(url, {
				value,
				expires: Date.now() + 18e5
			});
			used += value.length;
		}
		return value;
	}).catch(() => "").finally(() => pending.delete(url));
	pending.set(url, task);
	return task;
}
function artworkSource(item) {
	return [
		item.icon,
		item.avatar_icon,
		item.role_square_url,
		item.image_url,
		item.avatar_icon_url,
		item.square_icon,
		item.image,
		item.avatar
	].find((s) => typeof s === "string" && (officialArtwork(s) || s.startsWith("data:image/"))) || "";
}
function thumbnail(url, width) {
	if (!url || url.includes("?") || !/^https:\/\/(?:(?:act-upload|uploadstatic|sdk-webstatic)\.mihoyo|(?:upload-bbs|bbs-static)\.miyoushe)\.com\//.test(url)) return url;
	return url + "?x-oss-process=image/resize,w_" + width + "/format,webp";
}
async function scaledIcon(url, width, end) {
	const small = thumbnail(url, width);
	const value = await icon(small, end - Date.now());
	return !value && url !== small ? icon(url, end - Date.now()) : value;
}
async function prepareIcons(items, kind) {
	const end = Date.now() + 7500;
	let cursor = 0;
	async function worker() {
		while (cursor < items.length) {
			const item = items[cursor++];
			const url = artworkSource(item);
			let value = officialArtwork(url) ? await scaledIcon(url, kind === "banner" ? 640 : 240, end) : url;
			if (!value && kind && kind !== "banner" && Date.now() < end) {
				const backup = await lookupArtwork(kind, [
					item.full_name_mi18n,
					item.name_mi18n,
					item.name
				]);
				if (backup && backup !== url) value = await scaledIcon(backup, 240, end);
			}
			item.icon = value;
		}
	}
	await Promise.all(Array.from({ length: Math.min(items.length, 4) }, worker));
}

export { artworkSource, birthdayArt, officialArtwork, prepareIcons };