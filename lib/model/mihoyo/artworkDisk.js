import { compatibility, externalDirectory, files, legacyDirectory } from "../files.js";
import { createHash, randomUUID } from "node:crypto";
import { isAbsolute, posix } from "node:path";

// src/model/mihoyo/artworkDisk.ts
const { join: join$1 } = posix;
const { readFile, writeFile, rename, unlink, stat } = files;
const day = 864e5;
const ttl = 30 * day;
function createArtworkDisk(dir, capacity = 104857600) {
	if (isAbsolute(dir)) dir = externalDirectory(dir);
	const entries = /* @__PURE__ */ new Map();
	let size = 0;
	let ready = false;
	let lastAccess = 0;
	function accessTime() {
		lastAccess = Math.max(Date.now(), lastAccess + .01);
		return lastAccess;
	}
	let queue = Promise.resolve();
	async function remove(file) {
		const item = entries.get(file);
		if (!item) return;
		await unlink(file).catch((e) => {
			if (e.code !== "ENOENT") throw e;
		});
		entries.delete(file);
		size -= item.bytes;
	}
	async function trim(extra) {
		if (size + extra <= capacity) return;
		for (const [file] of [...entries].sort((a, b) => a[1].used - b[1].used)) {
			await remove(file);
			if (size + extra <= capacity) break;
		}
	}
	async function init() {
		if (ready) return;
		await files.mkdir(dir);
		entries.clear();
		size = 0;
		for (const f of await files.readdir(dir)) {
			if (!/^([a-f0-9]{64}\.art|[a-f0-9-]{36}\.tmp)$/.test(f)) continue;
			const file = join$1(dir, f);
			const s = await stat(file).catch(() => void 0);
			if (!s?.isFile()) continue;
			if (f.endsWith(".tmp")) {
				if (Date.now() - s.mtimeMs > 864e5) await unlink(file);
				continue;
			}
			const used = Math.min(s.atimeMs, Date.now() + 1);
			lastAccess = Math.max(lastAccess, used);
			entries.set(file, {
				bytes: s.size,
				created: s.mtimeMs,
				used
			});
			size += s.size;
			if (s.size > 2097152 || Date.now() - s.mtimeMs >= ttl) await remove(file);
		}
		await trim(0);
		ready = true;
	}
	function run(key, fn) {
		if (!dir) return Promise.resolve(void 0);
		const task = queue.then(async () => {
			await init();
			return fn(join$1(dir, createHash("sha256").update(key).digest("hex") + ".art"));
		}).catch(() => void 0);
		queue = task.then(() => {});
		return task;
	}
	return {
		get: (key, maxAge = ttl, validate) => run(key, async (file) => {
			const item = entries.get(file);
			if (!item) return;
			const age = Date.now() - item.created;
			if (age >= ttl) {
				await remove(file);
				return;
			}
			if (age >= maxAge) return;
			const data = await readFile(file);
			if (data.length !== item.bytes || validate && !validate(data)) {
				await remove(file);
				return;
			}
			item.used = accessTime();
			await compatibility.touch(file, item.used / 1e3, item.created / 1e3);
			return data;
		}),
		put: (key, data) => run(key, async (file) => {
			if (!data.length || data.length > Math.min(capacity, 2097152)) return;
			await remove(file);
			await trim(data.length);
			const tmp = join$1(dir, randomUUID() + ".tmp");
			try {
				await writeFile(tmp, data);
				await rename(tmp, file);
			} finally {
				await unlink(tmp).catch(() => void 0);
			}
			const now = Date.now();
			entries.set(file, {
				bytes: data.length,
				created: now,
				used: accessTime()
			});
			size += data.length;
		})
	};
}
const artworkDisk = createArtworkDisk(process.env.MHY_ARTWORK_DIR !== void 0 ? externalDirectory(process.env.MHY_ARTWORK_DIR) ?? "" : process.env.NODE_TEST_CONTEXT ? "" : legacyDirectory("data/alemonjs-mhy/artwork") ?? "artwork");

export { artworkDisk, createArtworkDisk, day };