import { createFileStore } from "@alemonjs/db";
import { getConfigValue } from "alemonjs";
import { join, posix, resolve } from "node:path";
import fs, { existsSync, lstatSync, readFileSync } from "node:fs";
import * as native from "node:fs/promises";

// src/model/files.ts
const externalRoots = /* @__PURE__ */ new Set();
function externalDirectory(path) {
	if (!path) return;
	const root = resolve(path).replaceAll("\\", "/");
	externalRoots.add(root);
	return root;
}
function legacyDirectory(path) {
	return existsSync(path) ? externalDirectory(path) : void 0;
}
const plugin = "alemonjs-mhy";
let binding;
function managed() {
	if (!binding) {
		const config = getConfigValue();
		const root = resolve((config.db || config["@alemonjs/db"])?.filesDir || "data/files");
		binding = {
			store: createFileStore(plugin),
			root
		};
	}
	return binding;
}
function external(path) {
	if (!posix.isAbsolute(path) && !/^[A-Za-z]:\//.test(path)) return false;
	const normalized = resolve(path).replaceAll("\\", "/");
	for (const root of externalRoots) if (normalized === root || normalized.startsWith(root.endsWith("/") ? root : root + "/")) return true;
	throw Error("未配置的外部目录");
}
function nativePath(path) {
	if (external(path)) return path;
	const { root } = managed();
	let target = root;
	for (const part of [
		"",
		plugin,
		...path.split("/")
	]) {
		if (part === "." || part === ".." || /[\\:]/.test(part)) throw Error("非法存储路径");
		target = join(target, part);
		const info = lstatSync(target, { throwIfNoEntry: false });
		if (info && !info.isDirectory() && !(info.isFile() && info.nlink === 1)) throw Error("存储路径不允许链接或特殊文件");
	}
	return target;
}
const files = {
	readFile: (path) => external(path) ? native.readFile(path) : managed().store.readFile(path),
	text(path) {
		return external(path) ? native.readFile(path, "utf8") : managed().store.readFile(path, "utf8");
	},
	writeFile: (path, data) => external(path) ? native.writeFile(path, data, { mode: 384 }) : managed().store.writeFile(path, data),
	async mkdir(path) {
		if (external(path)) await native.mkdir(path, {
			recursive: true,
			mode: 448
		});
		else await managed().store.mkdir(path);
	},
	readdir: (path) => external(path) ? native.readdir(path) : managed().store.readdir(path),
	stat: (path) => external(path) ? native.lstat(path) : managed().store.stat(path),
	exists: (path) => external(path) ? native.access(path).then(() => true, () => false) : managed().store.exists(path),
	unlink: (path) => external(path) ? native.unlink(path) : managed().store.unlink(path),
	async rename(from, to) {
		if (external(from) !== external(to)) throw Error("不能跨存储目录移动");
		if (external(from)) await native.rename(from, to);
		else await managed().store.rename(from, to);
	}
};
const compatibility = {
	readSync: (path) => readFileSync(nativePath(path)),
	existsSync: (path) => existsSync(nativePath(path)),
	async stage(dir, prefix) {
		await files.mkdir(dir);
		const path = await native.mkdtemp(join(nativePath(dir), prefix));
		return posix.join(dir, path.slice(path.lastIndexOf(prefix)));
	},
	async removeStage(path) {
		if (!/^(release-|\.install-)[A-Za-z0-9]+$/.test(posix.basename(path))) throw Error("非法临时目录");
		await native.rm(nativePath(path), {
			recursive: true,
			force: true
		});
	},
	removeEmpty: (path) => native.rmdir(nativePath(path)),
	touch: (path, atime, mtime) => native.utimes(nativePath(path), atime, mtime),
	gitWorkspace(dir) {
		if (!/^\.install-[a-zA-Z0-9]+$/.test(posix.basename(dir))) throw Error("非法 Git 工作目录");
		return {
			fs,
			dir: nativePath(dir)
		};
	},
	archivePath(path) {
		if (!/\/release-[a-zA-Z0-9]+\/package\.zip$/.test(path)) throw Error("非法图鉴路径");
		return nativePath(path);
	},
	writeStream(path, exclusive = false) {
		if (!/\/release-[a-zA-Z0-9]+\//.test(path)) throw Error("非法图鉴目录");
		return fs.createWriteStream(nativePath(path), {
			flags: exclusive ? "wx" : "w",
			mode: 384
		});
	}
};

export { compatibility, externalDirectory, files, legacyDirectory };