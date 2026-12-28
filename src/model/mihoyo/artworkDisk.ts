import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readdir, stat, readFile, writeFile, rename, unlink, utimes } from 'node:fs/promises';
import { join } from 'node:path';

export const day = 86400000;
const ttl = 30 * day;

type Entry = { bytes: number; created: number; used: number };

// 仅管理本插件写入的文件，采用写入时间判定过期，访问时间用于 LRU。
export function createArtworkDisk(dir: string, capacity = 100 * 1024 * 1024) {
  const entries = new Map<string, Entry>();
  let size = 0;
  let ready = false;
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
    await mkdir(dir, { recursive: true });
    entries.clear();
    size = 0;
    for (const f of await readdir(dir, { withFileTypes: true })) {
      if (!f.isFile() || !/^([a-f0-9]{64}\.art|[a-f0-9-]{36}\.tmp)$/.test(f.name)) continue;
      const file = join(dir, f.name);
      const s = await stat(file);

      if (f.name.endsWith('.tmp')) {
        if (Date.now() - s.mtimeMs > day) await unlink(file);
        continue;
      }
      entries.set(file, { bytes: s.size, created: s.mtimeMs, used: s.atimeMs });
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
    get: (key: string, maxAge = ttl) =>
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

        if (data.length !== item.bytes) {
          await remove(file);

          return;
        }
        item.used = Date.now();
        await utimes(file, new Date(item.used), new Date(item.created));

        return data;
      }),
    put: (key: string, data: Buffer) =>
      run(key, async file => {
        if (!data.length || data.length > Math.min(capacity, 2 * 1024 * 1024)) return;
        await remove(file);
        await trim(data.length);
        const tmp = join(dir, randomUUID() + '.tmp');

        try {
          await writeFile(tmp, data, { flag: 'wx', mode: 0o600 });
          await rename(tmp, file);
        } finally {
          await unlink(tmp).catch(() => undefined);
        }
        const now = Date.now();

        entries.set(file, { bytes: data.length, created: now, used: now });
        size += data.length;
      })
  };
}
export const artworkDisk = createArtworkDisk(
  process.env.MHY_ARTWORK_DIR ?? (process.env.NODE_TEST_CONTEXT ? '' : join(process.cwd(), 'data', 'alemonjs-mhy', 'artwork'))
);
