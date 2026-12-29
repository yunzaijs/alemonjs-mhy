import { artworkDisk, day } from "./artworkDisk.js";

// src/model/mihoyo/artworkIndex.ts
const channels = {
	gs: ["ys_obc", 25],
	sr: ["sr_wiki", 18],
	lightCone: ["sr_wiki", 19],
	zzz: ["zzz_wiki", 43],
	buddy: ["zzz_wiki", 44],
	wEngine: ["zzz_wiki", 45],
	disk: ["zzz_wiki", 46],
	zzzMaterial: ["zzz_wiki", 47],
	zzzMonster: ["zzz_wiki", 65],
	srMonster: ["sr_wiki", 23],
	artifact: ["ys_obc", 218],
	srArtifact: ["sr_wiki", 30],
	weapon: ["ys_obc", 5],
	monster: ["ys_obc", 6],
	characterCard: ["ys_obc", 233],
	actionCard: ["ys_obc", 234],
	material: ["ys_obc", 13],
	srMaterial: ["sr_wiki", 20]
};
function officialArtwork(src) {
	return typeof src === "string" && src.length <= 2048 && /^https:\/\/(?:[\w-]+\.)+(?:mihoyo\.com|hoyoverse\.com|hoyolab\.com|hoyoverse\.cn|miyoushe\.com)\//i.test(src);
}
function key(s) {
	return s.normalize("NFKC").replace(/[\s「」『』]/g, "").replace(/[•・]/g, "·").toLowerCase();
}
function buildIndex(kind, rows) {
	const titles = /* @__PURE__ */ new Map(), aliases = /* @__PURE__ */ new Map();
	for (const row of rows) {
		if (!officialArtwork(row?.icon) || typeof row.title !== "string") continue;
		const title = key(row.title.replace(/【(?:角色牌|行动牌)】$/, ""));
		titles.set(title, row.icon);
		const alias = typeof row.alias_name === "string" ? key(row.alias_name) : "";
		if (alias) aliases.set(alias, aliases.has(alias) && aliases.get(alias) !== row.icon ? "" : row.icon);
		if (kind === "material" && row.ext?.includes("武器突破素材") && row.ext.includes("星级/二星")) aliases.set(title.split(title.includes("的") ? "的" : "之")[0], row.icon);
	}
	for (const [name, url] of aliases) if (url && !titles.has(name)) titles.set(name, url);
	return titles;
}
function fromCache(rows) {
	const ids = /* @__PURE__ */ new Map();
	const images = /* @__PURE__ */ new Map();
	for (const [label, url, id] of rows) {
		if (!officialArtwork(url)) continue;
		images.set(label, url);
		if (id && Number.isSafeInteger(id) && id > 0) ids.set(label, id);
	}
	return {
		images,
		ids
	};
}
const memory = /* @__PURE__ */ new Map();
async function load(kind) {
	const [app, id] = channels[kind];
	const url = "https://api-takumi-static.mihoyo.com/common/blackboard/ys_obc/v1/home/content/list?app_sn=" + app + "&channel_id=" + id;
	async function read(age) {
		const bytes = await artworkDisk.get(url, age);
		if (bytes) try {
			return fromCache(JSON.parse(bytes.toString()));
		} catch {}
	}
	const cached = await read(day);
	const roles = kind === "gs" || kind === "sr";
	if (cached?.images.size && (!roles || cached.ids.size)) return cached;
	try {
		const res = await fetch(url, {
			redirect: "error",
			signal: AbortSignal.timeout(3e3)
		});
		if (res.ok && res.body) {
			const parts = [];
			let size = 0;
			for await (const part of res.body) {
				size += part.length;
				if (size > 4194304) throw Error("百科目录超出限制");
				parts.push(part);
			}
			const body = JSON.parse(Buffer.concat(parts).toString());
			const rows = body.retcode === 0 && body.data?.list?.find((c) => c.id === id)?.list;
			if (rows) {
				const images = buildIndex(kind, rows);
				const ids = /* @__PURE__ */ new Map();
				if (roles) for (const row of rows) {
					if (!row.content_id || !Number.isSafeInteger(row.content_id) || row.content_id < 1 || !officialArtwork(row.icon)) continue;
					for (const value of [row.title, row.alias_name]) {
						if (typeof value !== "string" || !value.trim()) continue;
						const label = key(value);
						if (images.get(label) === row.icon) ids.set(label, ids.has(label) && ids.get(label) !== row.content_id ? 0 : row.content_id);
					}
				}
				const entries = [...images].map(([name, url]) => ids.get(name) ? [
					name,
					url,
					ids.get(name)
				] : [name, url]);
				const index = fromCache(entries);
				if (index.images.size) {
					await artworkDisk.put(url, Buffer.from(JSON.stringify(entries)));
					return index;
				}
			}
		}
	} catch {}
	return await read() ?? fromCache([]);
}
async function lookupArtwork(kind, names) {
	const labels = names.filter((s) => typeof s === "string" && !!s.trim()).map(key);
	if (!labels.length) return "";
	const { images: index } = await gallery(kind);
	for (const label of labels) {
		const url = index.get(label);
		if (url && officialArtwork(url)) return url;
	}
	return "";
}
function gallery(kind) {
	let entry = memory.get(kind);
	if (!entry || entry.expires < Date.now()) {
		entry = {
			task: load(kind),
			expires: Date.now() + 3e5
		};
		memory.set(kind, entry);
	}
	return entry.task;
}
async function characterEntry(game, name) {
	if (game !== "gs" && game !== "sr" || !name) return;
	const { ids } = await gallery(game);
	return ids.get(key(name));
}

export { buildIndex, characterEntry, lookupArtwork, officialArtwork };