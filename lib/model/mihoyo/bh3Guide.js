import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";

// src/model/mihoyo/bh3Guide.ts
const root = "https://raw.githubusercontent.com/MskTmi/ElysianRealm-Data/HEAD/";
const directory = process.env.BH3_GUIDE_DIR;
let current;
let expires = 0;
let pending;
async function readIndex() {
	if (directory) return JSON.parse(await readFile(join(directory, "dist/elysian-realm-index.json"), "utf8"));
	const response = await fetch(root + "dist/elysian-realm-index.json", {
		redirect: "error",
		signal: AbortSignal.timeout(6e3)
	});
	if (!response.ok) throw Error("攻略索引不可用");
	return response.json();
}
async function refresh() {
	const index = await readIndex();
	if (index.schema_version !== 1 || !index.keywords || !index.resources) throw Error("攻略索引格式错误");
	current = index;
	expires = Date.now() + 36e5;
	return index;
}
async function guideIndex(force = false) {
	if (!force && current && Date.now() < expires) return current;
	pending ??= refresh().finally(() => {
		pending = void 0;
	});
	try {
		return await pending;
	} catch (error) {
		if (force || !current) throw error;
		expires = Date.now() + 6e4;
		return current;
	}
}
async function guideStatus(force = false) {
	const index = await guideIndex(force);
	const names = /* @__PURE__ */ new Map();
	for (const [key, ids] of Object.entries(index.keywords)) if (key.endsWith("乐土")) {
		for (const id of ids) if (!names.has(id)) names.set(id, key.slice(0, -2));
	}
	const recent = Object.entries(index.resources).sort(([, a], [, b]) => (b.last_updated ?? "").localeCompare(a.last_updated ?? "")).slice(0, 8).map(([id, r]) => [
		r.last_updated?.slice(0, 10),
		names.get(id) ?? id,
		id
	].join(" · "));
	return {
		version: index.generated_at?.slice(0, 10) ?? "未标注",
		total: Object.keys(index.resources).length,
		keywords: Object.keys(index.keywords).length,
		recent,
		source: directory ? "本地" : "在线"
	};
}
async function findGuides(name) {
	const index = await guideIndex();
	const keys = Object.keys(index.keywords);
	const term = name.trim().toLowerCase();
	const key = keys.find((k) => k.toLowerCase() === term + "乐土") ?? keys.find((k) => k.toLowerCase() === term);
	if (!key) return [];
	return index.keywords[key].flatMap((id) => {
		const resource = index.resources[id];
		if (!resource || !/^data\/[\w-]+\.jpg$/.test(resource.image)) return [];
		return [{
			url: root + resource.image,
			date: resource.last_updated?.slice(0, 10) ?? ""
		}];
	});
}
async function readGuide(url) {
	if (!url.startsWith(root) || !/^data\/[\w-]+\.jpg$/.test(url.slice(64))) return false;
	if (directory) {
		const path = join(directory, url.slice(64));
		if ((await stat(path)).size > 8388608) return false;
		return readFile(path);
	}
	const response = await fetch(url, {
		redirect: "error",
		signal: AbortSignal.timeout(1e4)
	});
	const max = 8388608;
	if (!response.ok || !response.body || response.headers.get("content-type")?.split(";")[0] !== "image/jpeg" || Number(response.headers.get("content-length")) > max) {
		await response.body?.cancel();
		return false;
	}
	const chunks = [];
	let size = 0;
	for await (const part of response.body) {
		size += part.length;
		if (size > max) return false;
		chunks.push(part);
	}
	return Buffer.concat(chunks);
}

export { findGuides, guideStatus, readGuide };