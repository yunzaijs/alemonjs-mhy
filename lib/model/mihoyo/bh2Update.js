import { bh2ImageEntry, catalogInfo, directory, getBh2Catalog, imagePath, readCatalog, reloadCatalog } from "./bh2Catalog.js";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, mkdtemp, readdir, rename, rm, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { open } from "yauzl";

// src/model/mihoyo/bh2Update.ts
const repo = "l52312516-cell/Honkai-Academy-2-Illustrated-Guide";
const file = "Honkai-Academy-2-Illustrated-Guide.zip";
const version = createRequire(import.meta.url)("../../../package.json").version;
async function bh2Status() {
	const entries = await getBh2Catalog();
	const { version: revision, local, currentDir } = catalogInfo();
	const characters = entries.filter((e) => e.type === "character").length;
	const images = /* @__PURE__ */ new Set();
	if (local) for (const type of ["character", "weapon"]) for (const name of await readdir(join(currentDir, "resources/img", type)).catch(() => [])) images.add("img/" + type + "/" + name);
	const missing = entries.filter((e) => !images.has(bh2ImageEntry(e, entries).image ?? "")).length;
	return [
		"alemonjs-mhy v" + version,
		entries.length ? (local ? "本地图鉴 " : "在线精简图鉴 ") + revision : "图鉴暂不可用",
		"角色 " + characters + " · 武器 " + (entries.length - characters) + " · 合计 " + entries.length,
		"本地图片 " + images.size + " · 无配图条目 " + missing,
		"主人指令　/崩坏2图鉴更新"
	].join("\n");
}
async function checkBh2Plugin() {
	let latest = "暂时无法查询 npm 版本";
	for (const host of ["registry.npmjs.org", "registry.npmmirror.com"]) {
		const published = await fetch("https://" + host + "/alemonjs-mhy/latest", { signal: AbortSignal.timeout(5e3) }).then(async (r) => r.ok ? (await r.json()).version : void 0).catch(() => void 0);
		if (typeof published === "string" && /^\d+\.\d+\.\d+[.a-z0-9-]*$/i.test(published)) {
			latest = (host === "registry.npmjs.org" ? "npm 发布版本" : "npm 镜像版本") + " v" + published;
			break;
		}
	}
	return [
		"当前版本 v" + version,
		latest,
		"崩坏2随 alemonjs-mhy 发布，请在宿主的插件管理中更新。",
		"只更新图鉴请发送 /崩坏2图鉴更新。"
	].join("\n");
}
async function unpack(path, stage) {
	const files = /* @__PURE__ */ new Set();
	await mkdir(join(stage, "data"));
	for (const type of ["character", "weapon"]) await mkdir(join(stage, "resources/img", type), { recursive: true });
	await new Promise((resolve, reject) => {
		open(path, {
			lazyEntries: true,
			strictFileNames: true
		}, (err, zip) => {
			if (err || !zip) return reject(err);
			let size = 0;
			const stop = (error) => {
				zip.close();
				reject(error);
			};
			zip.on("error", stop);
			zip.on("end", resolve);
			zip.on("entry", (entry) => {
				const name = entry.fileName;
				if (name !== "manifest.json" && name !== "data/catalog.json" && !(name.startsWith("resources/") && imagePath.test(name.slice(10)))) return zip.readEntry();
				size += entry.uncompressedSize;
				if (!entry.uncompressedSize || size > 536870912 || entry.uncompressedSize > 33554432 || files.has(name) || files.size >= 2e4) return stop(Error("图鉴文件异常"));
				files.add(name);
				zip.openReadStream(entry, (error, stream) => {
					if (error) return stop(error);
					pipeline(stream, createWriteStream(join(stage, name), { flags: "wx" })).then(() => zip.readEntry(), stop);
				});
			});
			zip.readEntry();
		});
	});
	const { entries, manifest } = await readCatalog(stage);
	if (entries.some((e) => e.image && !files.has("resources/" + e.image)) || files.size - 2 !== manifest.images) throw Error("配图缺失");
	return manifest.version;
}
async function download(asset, path) {
	for (const prefix of [
		"https://gh-proxy.com/",
		"https://gh-proxy.org/",
		""
	]) {
		const idle = new AbortController();
		const timer = setTimeout(() => idle.abort(), 3e4);
		try {
			const signal = AbortSignal.any([idle.signal, AbortSignal.timeout(12e5)]);
			const response = await fetch(prefix + asset.browser_download_url, { signal });
			if (!response.ok || !response.body) continue;
			let size = 0;
			const hash = createHash("sha256");
			const reader = response.body.getReader();
			async function* chunks() {
				try {
					for (;;) {
						const { done, value } = await reader.read();
						if (done) break;
						timer.refresh();
						size += value.length;
						if (size > asset.size) throw Error("图鉴包过大");
						hash.update(value);
						yield value;
					}
				} finally {
					await reader.cancel();
				}
			}
			await pipeline(chunks(), createWriteStream(path));
			if (size === asset.size && "sha256:" + hash.digest("hex") === asset.digest) return;
		} catch {
			continue;
		} finally {
			clearTimeout(timer);
		}
	}
	throw Error("下载或校验失败");
}
async function latestRelease() {
	const response = await fetch("https://api.github.com/repos/" + repo + "/releases/latest", { signal: AbortSignal.timeout(1e4) });
	if (response.ok) return response.json();
	if (![403, 429].includes(response.status)) throw Error("版本查询失败");
	const base = "https://github.com/" + repo + "/releases/";
	const location = (await fetch(base + "latest", {
		redirect: "manual",
		signal: AbortSignal.timeout(1e4)
	})).headers.get("location") ?? "";
	const tag = location.slice(82);
	if (!location.startsWith(base + "tag/") || !/^v_?\d+(?:\.\d+)+$/.test(tag)) throw Error("版本重定向异常");
	const page = await fetch(base + "expanded_assets/" + tag, {
		redirect: "error",
		signal: AbortSignal.timeout(1e4)
	});
	if (!page.ok) throw Error("版本页面不可用");
	const url = base + "download/" + tag + "/Honkai-Academy-2-Illustrated-Guide.zip";
	const link = "href=\"" + new URL(url).pathname + "\"";
	const digest = (await page.text()).split("</li>").find((r) => r.includes(link))?.match(/sha256:[0-9a-f]{64}\b/)?.[0];
	if (!digest) throw Error("缺少发布摘要");
	const head = await fetch(url, {
		method: "HEAD",
		signal: AbortSignal.timeout(15e3)
	});
	if (!head.ok) throw Error("无法获取发布文件大小");
	return {
		tag_name: tag,
		assets: [{
			name: file,
			size: Number(head.headers.get("content-length")),
			digest,
			browser_download_url: url
		}]
	};
}
let busy = false;
async function updateBh2Catalog(force) {
	if (busy) return "图鉴更新正在进行中。";
	busy = true;
	let stage = "";
	let archive = "";
	try {
		const release = await latestRelease();
		const asset = release.assets.find((a) => a.name === file);
		const revision = release.tag_name.replace(/^v_?/, "");
		if (!asset || !/^\d+(?:\.\d+)+$/.test(revision) || asset.browser_download_url !== "https://github.com/" + repo + "/releases/download/" + release.tag_name + "/Honkai-Academy-2-Illustrated-Guide.zip" || !/^sha256:[0-9a-f]{64}$/.test(asset.digest) || !(asset.size > 0 && asset.size < 268435456)) throw Error("发布信息异常");
		await getBh2Catalog();
		const current = catalogInfo();
		if (!force && current.local && current.version.localeCompare(revision, "en", { numeric: true }) >= 0) return "本地图鉴 " + current.version + " 已是最新版本。";
		await mkdir(directory, { recursive: true });
		stage = await mkdtemp(join(directory, "release-"));
		archive = join(stage, "package.zip");
		await download(asset, archive);
		if (await unpack(archive, stage) !== revision) throw Error("版本不一致");
		await rm(archive);
		await writeFile(join(stage, "pointer"), basename(stage));
		await rename(join(stage, "pointer"), join(directory, "current"));
		stage = "";
		const entries = await reloadCatalog();
		return "已加载图鉴 " + revision + "，共 " + entries.length + " 条。";
	} catch {
		return "图鉴更新失败，原图鉴已保留。请检查 GitHub 连接、资源包完整性与目录写入权限。";
	} finally {
		busy = false;
		if (stage) await rm(stage, {
			recursive: true,
			force: true
		}).catch(() => void 0);
	}
}

export { bh2Status, checkBh2Plugin, updateBh2Catalog };