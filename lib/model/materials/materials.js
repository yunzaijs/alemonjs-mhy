import { __exportAll } from "../../_virtual/_rolldown/runtime.js";
import { ores, sets } from "../../assets/artworkAliases.js";
import { downloadSources, transferClient } from "./materialMirrors.js";
import material_manifests_default from "../../assets/material-manifests.js";
import { artKey, faceAliases, libraries, library } from "./artworkKeys.js";
import { blobPattern, facePattern, iconPattern, materialFormat, parseCatalog } from "./materialFormat.js";
import { compatibility, externalDirectory, files, legacyDirectory } from "../files.js";
import { createHash } from "node:crypto";
import { posix } from "node:path";

// src/model/materials/materials.ts
var materials_exports = /* @__PURE__ */ __exportAll({
	artwork: () => artwork,
	bundled: () => bundled,
	checkMaterials: () => checkMaterials,
	currentPack: () => currentPack,
	imageData: () => imageData,
	installMaterials: () => installMaterials,
	installed: () => installed,
	keys: () => keys,
	materialFailure: () => materialFailure,
	materialSelection: () => materialSelection,
	materialStatus: () => materialStatus,
	missingMaterials: () => missingMaterials,
	packs: () => packs,
	project: () => project,
	publishedPack: () => publishedPack,
	readArtwork: () => readArtwork,
	readMissing: () => readMissing,
	recordArtworkMiss: () => recordArtworkMiss,
	reportMissing: () => reportMissing,
	resolveIcon: () => resolveIcon,
	sources: () => sources,
	uninstallMaterials: () => uninstallMaterials
});
const { join: join$1, dirname } = posix;
const { mkdir, rename, readFile, writeFile, unlink } = files;
const { readSync } = compatibility;
const indexed = Object.fromEntries(Object.entries(libraries).map(([key, [label, slug]]) => [key, {
	label,
	branch: "materials-" + slug,
	revision: "absent-" + key,
	count: 0,
	size: "0.0",
	digest: ""
}]));
const packs = {
	...indexed,
	gs: {
		label: "原神头像",
		branch: "materials-gs",
		revision: "834d334423595d84623d70cbd1071d108ae0ea59",
		count: 117,
		size: "3.3",
		digest: "8ab896d74e2f0b55502ae8835cdf234308d3d0a9b6eb44d42395923fdfc29dbe"
	},
	sr: {
		label: "星铁头像",
		branch: "materials-sr",
		revision: "1ed1541fc7f66ac02b3f8363c38e1ab0fcd1d77c",
		count: 90,
		size: "3.2",
		digest: "84459ba31925416360717754f391c31c9480641278f565a5a52568dcd2440dbe"
	},
	icons: {
		label: "星铁图标",
		branch: "materials",
		revision: "ba05bf18bf9a14b18c6bbfe017af7de82417c245",
		count: 1420,
		size: "23.1",
		digest: "a436ef7862b86352922e98a403c0da56c5c1eff78befae65d90c70edae726487"
	}
};
const keys = Object.keys(packs);
const custom = externalDirectory(process.env.MHY_MATERIAL_DIR ?? process.env.MIAO_MATERIAL_DIR);
const legacy = "data/alemonjs-miao/materials";
const locations = /* @__PURE__ */ new Map();
function root(key) {
	if (custom) return custom;
	let dir = locations.get(key);
	if (!dir) {
		dir = legacyDirectory(join$1(legacy, key + ".json")) || legacyDirectory(join$1(legacy, packs[key].revision, "complete")) ? externalDirectory(legacy) : "materials";
		locations.set(key, dir);
	}
	return dir;
}
const bundle = (key) => {
	const branch = packs[key].branch;
	if (custom) return externalDirectory(join$1(custom, "..", "bundles", branch));
	return legacyDirectory(join$1(legacy, "..", "bundles", branch)) ?? join$1("bundles", branch);
};
const indexes = /* @__PURE__ */ new Map();
const isLibrary = (key) => Object.hasOwn(libraries, key);
const sha = (data) => createHash("sha256").update(data).digest("hex");
const project = (key) => /^(bh3|hyg|hna|nxx|gsCards|gsNews|srNews|zzzNews)/.test(key) ? "alemonjs-mhy" : "alemonjs-miao";
const pointer = (key) => join$1(root(key), key + ".json");
const target = (pack) => join$1(root(pack.key), pack.version === 1 ? packs[pack.key].revision : pack.key + "-" + pack.digest);
function valid(key, data) {
	return data?.key === key && Number.isSafeInteger(data.version) && data.version >= 2 && Number.isInteger(data.count) && data.count > 0 && data.count <= 2e4 && typeof data.digest === "string" && /^[a-f0-9]{64}$/.test(data.digest) && typeof data.size === "string" && /^\d{1,3}\.\d$/.test(data.size);
}
function complete(pack) {
	if (!pack.digest) return false;
	try {
		return readSync(join$1(target(pack), "complete")).toString() === pack.digest;
	} catch {
		return false;
	}
}
function baseline(key) {
	const { count, digest, size } = packs[key];
	return {
		key,
		version: 1,
		count,
		digest,
		size
	};
}
const active = /* @__PURE__ */ new Map();
function currentPack(key) {
	if (!active.has(key)) {
		try {
			const pack = JSON.parse(readSync(pointer(key)).toString());
			if (valid(key, pack)) active.set(key, pack);
		} catch {}
		if (!active.has(key)) active.set(key, baseline(key));
	}
	return active.get(key);
}
function installed(key) {
	return complete(currentPack(key));
}
async function loadPack(key) {
	const cached = active.get(key);
	if (cached) return cached;
	let found = baseline(key);
	try {
		const info = JSON.parse(await files.text(pointer(key)));
		if (valid(key, info)) found = info;
	} catch (error) {
		if (!(error instanceof SyntaxError) && error.code !== "ENOENT") throw error;
	}
	if (!active.has(key)) active.set(key, found);
	return active.get(key);
}
async function isComplete(pack) {
	return !!pack.digest && await files.text(join$1(target(pack), "complete")).catch(() => "") === pack.digest;
}
async function loadBundle(key) {
	try {
		const info = JSON.parse(await files.text(join$1(bundle(key), "materials.json")));
		if (valid(key, info)) return info;
	} catch {}
}
async function materialStatus() {
	return new Map(await Promise.all(keys.map(async (key) => {
		const pack = await loadPack(key);
		const [ready, local, pointed] = await Promise.all([
			isComplete(pack),
			loadBundle(key),
			files.exists(pointer(key))
		]);
		return [key, {
			pack,
			ready,
			local,
			pointed
		}];
	})));
}
function publishedPack(key) {
	return {
		...material_manifests_default[key],
		key
	};
}
async function latest(key) {
	const branch = packs[key].branch;
	const urls = ["https://raw.githubusercontent.com/yunzaijs/" + project(key) + "/" + branch + "/materials.json", "https://api.github.com/repos/yunzaijs/" + project(key) + "/contents/materials.json?ref=" + branch];
	for (const url of urls) {
		let pack;
		try {
			const res = await fetch(url, {
				redirect: "error",
				signal: AbortSignal.timeout(5e3),
				headers: { Accept: "application/vnd.github.raw+json" }
			});
			if (res.status === 404 && !isLibrary(key)) return baseline(key);
			if (!res.ok) throw Error("HTTP " + res.status);
			pack = await res.json();
		} catch (error) {
			globalThis.logger?.warn("[mhy] 清单请求失败", key, new URL(url).host, error);
			continue;
		}
		if (!valid(key, pack)) throw Error("素材清单无效");
		return pack;
	}
}
function artwork(game, type, name, detail = "") {
	if (!name) return;
	const key = library(game, type);
	if (!isLibrary(key)) return;
	const pack = currentPack(key);
	if (!pack.digest) return;
	let index = indexes.get(key);
	if (!index) try {
		index = parseCatalog(readSync(join$1(target(pack), "catalog.json")));
		indexes.set(key, index);
	} catch {
		return;
	}
	const file = lookup(index, game, type, name, detail);
	return file ? imageData(key, file) : void 0;
}
function lookup(index, game, type, name, detail) {
	const raw = String(name).trim();
	const numeric = /^#?(\d+)$/.exec(raw)?.[1];
	const canonical = game === "gs" && type === "item" && Object.hasOwn(ores, raw) ? ores[raw] : game === "sr" && numeric && ["artifact", "part"].includes(type) ? sets[numeric] ?? raw : raw;
	const label = game === "zzz" && type === "artifact" ? canonical.replace(/\s*[[【（(][1-6][\]】）)]$/, "") : canonical;
	return (numeric ? index[artKey(game, type, "#" + numeric, detail)] : void 0) ?? index[artKey(game, type, label, detail)] ?? (label !== raw ? index[artKey(game, type, raw, detail)] : void 0) ?? (game === "zzz" && type === "face" && Object.hasOwn(faceAliases, numeric ? "#" + numeric : raw) ? index[artKey(game, type, faceAliases[numeric ? "#" + numeric : raw], detail)] : void 0);
}
async function readArtwork(game, type, name, detail = "") {
	const key = library(game, type);
	if (!name || !isLibrary(key)) return;
	try {
		const pack = await loadPack(key);
		if (!pack.digest) return;
		let index = indexes.get(key);
		if (!index) {
			index = parseCatalog(await readFile(join$1(target(pack), "catalog.json")));
			if (active.get(key) === pack) indexes.set(key, index);
		}
		const path = lookup(index, game, type, name, detail);
		if (path && blobPattern.test(path)) return encodeImage(key, path, await readFile(join$1(target(pack), path)));
	} catch {}
}
function imageData(key, path) {
	if (isLibrary(key) ? !blobPattern.test(path) : !(key === "icons" ? iconPattern : facePattern).test(path)) return;
	try {
		return encodeImage(key, path, readSync(join$1(target(currentPack(key)), path)));
	} catch {
		return;
	}
}
function encodeImage(key, path, data) {
	if (isLibrary(key) && "files/" + sha(data) !== path) return;
	const type = materialFormat(data, key === "icons", key.startsWith("bh3Art"));
	return type ? "data:image/" + type + ";base64," + data.toString("base64") : void 0;
}
function resolveIcon(name) {
	return imageData("icons", name) ?? "";
}
function sources(mirrors, key = "common") {
	const repository = "https://github.com/yunzaijs/" + project(key) + ".git";
	const urls = /* @__PURE__ */ new Set();
	if (Array.isArray(mirrors)) for (const value of mirrors) {
		if (typeof value !== "string") continue;
		try {
			const prefix = new URL(value.trim());
			if (prefix.protocol === "https:" && !prefix.username && !prefix.password && !prefix.search && !prefix.hash) urls.add(prefix.href.replace(/\/+$/, "") + "/" + repository);
		} catch {
			continue;
		}
	}
	urls.add(repository);
	return [...urls];
}
async function download(pack, url, dir, report) {
	const output = join$1(dir, "verified");
	if (!url) {
		const from = bundle(pack.key);
		const paths = await filesAt(from, pack.key);
		for (const folder of new Set(paths.map(dirname))) await mkdir(join$1(output, folder));
		let bytes = 0;
		for (const path of paths) {
			const source = join$1(from, path);
			const info = await files.stat(source);
			bytes += info.size;
			if (!info.isFile() || bytes > 268435456) throw Error("超过容量限制");
			await writeFile(join$1(output, path), await readFile(source));
		}
	} else await clone(pack, url, dir, output, report);
	await verify(output, pack);
	await writeFile(join$1(output, "complete"), pack.digest);
	const dest = target(pack);
	const backup = join$1(root(pack.key), ".previous-" + pack.key + "-" + dir.split(".install-").pop());
	let moved = false;
	try {
		await rename(dest, backup);
		moved = true;
	} catch (e) {
		if (e.code !== "ENOENT") throw e;
	}
	try {
		await rename(output, dest);
	} catch (error) {
		if (moved) await rename(backup, dest);
		throw error;
	}
	if (moved) try {
		for (const path of await filesAt(backup, pack.key)) await unlink(join$1(backup, path));
		await unlink(join$1(backup, "complete")).catch(() => void 0);
		for (const folder of [
			"files",
			"icon/item",
			"icon/skill",
			"icon",
			"face",
			""
		]) await compatibility.removeEmpty(join$1(backup, folder)).catch(() => void 0);
	} catch {
		globalThis.logger?.warn("[mhy] 已保留旧素材目录", backup);
	}
}
function allowed(key, path) {
	return isLibrary(key) ? path === "catalog.json" || blobPattern.test(path) : (key === "icons" ? iconPattern : facePattern).test(path);
}
async function filesAt(dir, key) {
	const paths = [];
	const folders = isLibrary(key) ? ["", "files"] : key === "icons" ? ["icon/item", "icon/skill"] : ["face"];
	for (const folder of folders) {
		const entries = await files.readdir(join$1(dir, folder)).catch((error) => {
			if (error.code !== "ENOENT") throw error;
			return [];
		});
		for (const entry of entries) {
			const path = join$1(folder, entry);
			if (allowed(key, path)) paths.push(path);
		}
	}
	return paths.sort();
}
async function verify(dir, pack) {
	const paths = await filesAt(dir, pack.key);
	const indexed = isLibrary(pack.key);
	if (paths.length !== pack.count + Number(indexed)) throw Error("数量不匹配");
	const hash = createHash("sha256");
	let total = 0;
	for (const path of paths) {
		const data = await readFile(join$1(dir, path));
		total += data.length;
		if (total > 268435456) throw Error("超过容量限制");
		if (path === "catalog.json") {
			const rows = parseCatalog(data);
			for (const id of Object.keys(rows)) {
				const [game, type] = id.split("|");
				if (library(game, type) !== pack.key) throw Error("素材分区错误");
			}
			const refs = new Set(Object.values(rows));
			if (refs.size !== pack.count || paths.some((p) => p !== path && !refs.has(p))) throw Error("索引引用不完整");
		} else if (!materialFormat(data, pack.key === "icons", pack.key.startsWith("bh3Art")) || indexed && path !== "files/" + sha(data)) throw Error("图片损坏 " + path);
		hash.update(path + "\0").update(data);
	}
	if (hash.digest("hex") !== pack.digest) throw Error("素材校验失败");
}
async function checkMaterials(key) {
	const pack = await loadPack(key);
	if (pack.version === 1 && await files.exists(pointer(key))) throw Error("安装清单异常");
	if (!pack.digest || pack.version === 1 && !await isComplete(pack)) return packs[key].label + "未安装";
	await verify(target(pack), pack);
	if (!await isComplete(pack)) throw Error("安装标记异常");
	return packs[key].label + " v" + pack.version + " 完整，共 " + pack.count + " 张";
}
async function clone(pack, url, dir, output, report) {
	const git = await import("isomorphic-git");
	const { key } = pack;
	const options = {
		...compatibility.gitWorkspace(dir),
		cache: {}
	};
	await git.clone({
		...options,
		url,
		ref: packs[key].branch,
		depth: 1,
		singleBranch: true,
		noTags: true,
		noCheckout: true,
		http: await transferClient(url, report)
	});
	const oid = await git.resolveRef({
		...options,
		ref: "HEAD"
	});
	if (pack.version === 1 && oid !== packs[key].revision) throw new Error("素材版本不匹配");
	const paths = (await git.listFiles({
		...options,
		ref: "HEAD"
	})).filter((path) => allowed(key, path)).sort();
	if (paths.length !== pack.count + Number(isLibrary(key))) throw Error("数量不匹配");
	for (const folder of new Set(paths.map(dirname))) await mkdir(join$1(output, folder));
	let bytes = 0;
	for (const path of paths) {
		const { blob } = await git.readBlob({
			...options,
			oid,
			filepath: path
		});
		bytes += blob.length;
		if (bytes > 268435456) throw Error("素材格式或大小异常");
		await writeFile(join$1(output, path), blob);
	}
}
function bundled(key) {
	try {
		const info = JSON.parse(readSync(join$1(bundle(key), "materials.json")).toString());
		if (valid(key, info)) return info;
	} catch {}
}
async function install(key, mirrors, update, repair, options) {
	const { label } = packs[key];
	const previous = await loadPack(key);
	const exists = await isComplete(previous);
	if (exists && !update && !repair) return label + "已安装，跳过下载";
	if (!exists && update && !repair) return label + "未安装，已跳过";
	if (exists && repair) try {
		return await checkMaterials(key);
	} catch {}
	const local = await loadBundle(key);
	let remote = local && (!update || repair) && local.version >= previous.version ? local : await latest(key);
	if (!remote) {
		const pinned = publishedPack(key);
		if (local && (!exists || local.version > previous.version || repair)) remote = local;
		else if (pinned.version > previous.version || !exists && pinned.version === previous.version) remote = pinned;
		else if (repair && previous.version >= 2) remote = previous;
		else throw Error("GitHub Raw 和 API 清单均不可用");
	}
	const pack = local && local.version > remote.version ? local : remote;
	if (local && local.version === remote.version && local.digest !== remote.digest) throw Error("离线包与远端同版本内容不一致");
	if (!pack.digest) throw Error("缺少发布清单");
	if (pack.version < previous.version) throw Error("远端版本较旧，拒绝回退");
	if (pack.version === previous.version) {
		if (pack.digest !== previous.digest) throw Error("同版本素材校验值发生变化");
		if (exists && !repair) return label + "已是最新版本 v" + pack.version;
	}
	let reason = "";
	for await (const url of downloadSources(sources(mirrors, key), local?.digest === pack.digest, options.automatic !== false)) {
		const dir = await compatibility.stage(root(key), ".install-");
		try {
			if (repair || !await isComplete(pack)) await download(pack, url, dir, options.report);
			else await verify(target(pack), pack);
			if (pack.version > 1) {
				const tmp = join$1(dir, "active.json");
				await writeFile(tmp, JSON.stringify(pack));
				await rename(tmp, pointer(key));
			}
			indexes.delete(key);
			active.set(key, pack);
			return label + (repair ? "已修复" : exists ? "已更新" : "已安装") + "至 v" + pack.version + "，共 " + pack.count + " 张";
		} catch (error) {
			const detail = materialFailure(error);
			if (!reason || !detail.startsWith("Git ")) reason = detail;
			globalThis.logger?.warn("[mhy] 素材下载失败", key, url ? new URL(url).host : "local", error);
		} finally {
			await compatibility.removeStage(dir);
		}
	}
	throw new Error("所有下载源均失败", { cause: reason });
}
function materialFailure(error) {
	const code = error?.code;
	if (code === "ENOSPC") return "磁盘空间不足";
	if (code === "EACCES" || code === "EPERM" || code === "EROFS") return "素材目录不可写";
	if (error instanceof Error) {
		if (error.message === "所有下载源均失败" && typeof error.cause === "string") return error.cause;
		if (code === "HttpError") return "Git 下载请求被拒绝，请检查镜像与分支";
		if (code === "NotFoundError" || code === "RemoteRefNotFoundError") return "Git 素材分支不存在或尚未同步";
		if (code && [
			"ENOTFOUND",
			"ECONNRESET",
			"EAI_AGAIN",
			"ECONNREFUSED"
		].includes(code)) return "Git 连接失败，请检查网络或镜像";
		if (error.message.startsWith("图片损坏")) return "图片损坏";
		if ([
			"GitHub Raw 和 API 清单均不可用",
			"素材清单无效",
			"数量不匹配",
			"素材校验失败",
			"素材版本不匹配",
			"素材分区错误",
			"索引引用不完整",
			"素材索引无效",
			"超过容量限制",
			"素材格式或大小异常",
			"远端版本较旧，拒绝回退",
			"同版本素材校验值发生变化",
			"离线包与远端同版本内容不一致",
			"安装标记异常"
		].includes(error.message)) return error.message;
		if (error.name === "TimeoutError" || error.name === "AbortError" || code === "ETIMEDOUT") return "Git 下载超时，请检查镜像";
	}
	return "Git 下载或文件处理失败，请查看机器人日志";
}
const pending = /* @__PURE__ */ new Map();
function installMaterials(key, mirrors = [], update = false, repair = false, options = {}) {
	const current = pending.get(key);
	if (current) return current;
	const task = install(key, mirrors, update, repair, options).finally(() => pending.delete(key));
	pending.set(key, task);
	return task;
}
function uninstallMaterials(key) {
	if (pending.has(key)) return Promise.reject(Error("素材包正在使用"));
	const task = removeCurrent(key).finally(() => pending.delete(key));
	pending.set(key, task);
	return task;
}
async function removeCurrent(key) {
	const pack = await loadPack(key);
	if (!pack.digest || pack.version === 1 && !await isComplete(pack)) return packs[key].label + "未安装";
	await checkMaterials(key);
	const dir = target(pack);
	const paths = await filesAt(dir, key);
	if (pack.version > 1) await unlink(pointer(key));
	active.delete(key);
	indexes.delete(key);
	for (const path of [...paths, "complete"]) await unlink(join$1(dir, path));
	return packs[key].label + "已卸载";
}
function materialSelection(action, arg = "", status) {
	if (!action) return [];
	const ready = (k) => status ? status.get(k).ready : installed(k);
	const current = () => keys.filter((k) => status ? status.get(k).ready || status.get(k).pointed || status.get(k).pack.version > 1 : installed(k) || currentPack(k).version > 1 || compatibility.existsSync(pointer(k)));
	if (!arg) return [
		"更新",
		"修复",
		"检查"
	].includes(action) ? current() : [];
	if (arg === "全部") return action === "安装" ? keys.filter(isLibrary) : current();
	if (/^(崩坏3|崩坏三|崩三|崩3)高清$/.test(arg)) return keys.filter((k) => k.startsWith("bh3Art"));
	arg = arg.replace(/^(崩坏三|崩三|崩3)/, "崩坏3").replace(/^崩坏[：:]?因缘精灵/, "因缘精灵");
	const groups = {
		崩坏3: "bh3",
		bh3: "bh3",
		hyg: "hyg",
		hna: "hna",
		nxx: "nxx",
		星布: "hyg",
		星穹铁道: "sr",
		星布谷地: "hyg",
		因缘精灵: "hna",
		未定事件簿: "nxx",
		未定: "nxx",
		崩坏星穹铁道: "sr",
		原神: "gs",
		星铁: "sr",
		绝区零: "zzz",
		zzz: "zzz"
	};
	if (Object.hasOwn(groups, arg)) {
		const game = groups[arg];
		return keys.filter((k) => isLibrary(k) ? k.startsWith(game) && (!/Art\d*$|^gsCards$/.test(k) || action !== "安装" && ready(k)) || k === "common" && [
			"gs",
			"sr",
			"zzz"
		].includes(game) && action === "安装" : action !== "安装" && ready(k) && (k === game || game === "sr" && k === "icons"));
	}
	const aliases = {
		崩坏3圣痕: "bh3Equip",
		崩坏3武器: "bh3Equip",
		原神圣遗物: "gsEquip",
		星铁遗器: "srEquip",
		绝区零驱动盘: "zzzEquip"
	};
	if (Object.hasOwn(aliases, arg)) return [aliases[arg]];
	if (action === "安装" && arg === "星铁图标") return ["srRole", "srItem"];
	return keys.filter((k) => k === arg || packs[k].label === arg);
}
const misses = /* @__PURE__ */ new Map();
function reportMissing(feature, game, type, name, id) {
	if (!isLibrary(library(game, type)) || !installed(library(game, type))) return;
	recordMissing(feature, game, type, name, id);
}
async function recordArtworkMiss(feature, game, type, name, id) {
	const key = library(game, type);
	const pack = active.get(key);
	if (isLibrary(key) && pack && await isComplete(pack)) recordMissing(feature, game, type, name, id);
}
function recordMissing(feature, game, type, name, id) {
	const safe = String(name ?? "").trim();
	const code = /^\d{1,7}$/.test(String(id)) ? String(id) : "";
	const title = safe.length <= 48 && !/[:/\\\r\n@]|\d{8}/.test(safe) ? safe : "";
	if (!title && !code) return;
	const key = [
		feature,
		game,
		type,
		title,
		code
	].join("|");
	const now = Date.now();
	if (now - (misses.get(key) ?? 0) < 6e5) return;
	if (misses.size >= 256) misses.delete(misses.keys().next().value);
	misses.set(key, now);
	globalThis.logger?.warn("[mhy] 本地素材未命中", {
		feature,
		game,
		type,
		name: title,
		id: code
	});
}
function missingMaterials() {
	return [...misses.keys()].reverse().filter((k) => {
		const [, game, type, name, id] = k.split("|");
		return installed(library(game, type)) && !(id && artwork(game, type, "#" + id)) && !artwork(game, type, name);
	}).map((k) => k.split("|").filter(Boolean).join(" · "));
}
async function readMissing(status) {
	const rows = [];
	for (const k of [...misses.keys()].reverse()) {
		const [, game, type, name, id] = k.split("|");
		const kind = game;
		if (!status.get(library(kind, type))?.ready) continue;
		if (id && await readArtwork(kind, type, "#" + id)) continue;
		if (!await readArtwork(kind, type, name)) rows.push(k.split("|").filter(Boolean).join(" · "));
	}
	return rows;
}

export { artwork, bundled, checkMaterials, currentPack, imageData, installMaterials, installed, keys, materialFailure, materialSelection, materialStatus, materials_exports, missingMaterials, packs, project, publishedPack, readArtwork, readMissing, recordArtworkMiss, reportMissing, resolveIcon, sources, uninstallMaterials };