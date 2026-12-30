import { createHash, randomUUID } from 'node:crypto';
import { files, compatibility, externalDirectory, legacyDirectory } from '../files';
import { posix, isAbsolute } from 'node:path';
const { join } = posix;
const { readFile, writeFile, rename, unlink, stat } = files;

export const day = 86400000;
const ttl = 30 * day;

type Entry = { bytes: number; created: number; used: number };

// 仅管理本插件写入的文件，采用写入时间判定过期，访问时间用于 LRU。
export function createArtworkDisk(dir: string, capacity = 100 * 1024 * 1024) {
  if (isAbsolute(dir)) dir = externalDirectory(dir)!;
  const entries = new Map<string, Entry>();
  let size = 0;
  let ready = false;
  // 文件系统 atime 带有亚毫秒精度，同一毫秒内的连续操作也要保留先后顺序。
  let lastAccess = 0;

  function accessTime() {
    lastAccess = Math.max(Date.now(), lastAccess + 0.01);

    return lastAccess;
  }
  let queue = Promise.resolve();

  async function remove(file: string) {
    const item = entries.get(file);

    if (!item) return;
    await unlink(file).catch(e => {
      if (e.code !== 'ENOENT') throw e;
    });
    entries.delete(file);
    size -= item.bytes;
  }
  async function trim(extra: number) {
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
      const file = join(dir, f);
      const s = await stat(file).catch(() => undefined);

      if (!s?.isFile()) continue;

      if (f.endsWith('.tmp')) {
        if (Date.now() - s.mtimeMs > day) await unlink(file);
        continue;
      }
      const used = Math.min(s.atimeMs, Date.now() + 1);

      lastAccess = Math.max(lastAccess, used);
      entries.set(file, { bytes: s.size, created: s.mtimeMs, used });
      size += s.size;
      if (s.size > 2 * 1024 * 1024 || Date.now() - s.mtimeMs >= ttl) await remove(file);
    }
    await trim(0);
    ready = true;
  }
  function run<T>(key: string, fn: (file: string) => Promise<T>) {
    if (!dir) return Promise.resolve(undefined);
    const task = queue
      .then(async () => {
        await init();

        return fn(join(dir, createHash('sha256').update(key).digest('hex') + '.art'));
      })
      .catch(() => undefined);

    queue = task.then(() => {});

    return task;
  }

  return {
    get: (key: string, maxAge = ttl, validate?: (data: Buffer) => boolean) =>
      run(key, async file => {
        const item = entries.get(file);

        if (!item) return;
        const age = Date.now() - item.created;

        if (age >= ttl) {
          await remove(file);

          return;
        }
        if (age >= maxAge) return;
        const data = await readFile(file);

        if (data.length !== item.bytes || (validate && !validate(data))) {
          await remove(file);

          return;
        }
        item.used = accessTime();
        await compatibility.touch(file, item.used / 1000, item.created / 1000);

        return data;
      }),
    put: (key: string, data: Buffer) =>
      run(key, async file => {
        if (!data.length || data.length > Math.min(capacity, 2 * 1024 * 1024)) return;
        await remove(file);
        await trim(data.length);
        const tmp = join(dir, randomUUID() + '.tmp');

        try {
          await writeFile(tmp, data);
          await rename(tmp, file);
        } finally {
          await unlink(tmp).catch(() => undefined);
        }
        const now = Date.now();

        entries.set(file, { bytes: data.length, created: now, used: accessTime() });
        size += data.length;
      })
  };
}
export const artworkDisk = createArtworkDisk(
  process.env.MHY_ARTWORK_DIR !== undefined
    ? (externalDirectory(process.env.MHY_ARTWORK_DIR) ?? '')
    : process.env.NODE_TEST_CONTEXT
      ? ''
      : (legacyDirectory('data/alemonjs-mhy/artwork') ?? 'artwork')
);
