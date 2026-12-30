import { files, externalDirectory } from '../files';
import { posix } from 'node:path';
import type { GuideIndex } from './types';

const root = 'https://raw.githubusercontent.com/MskTmi/ElysianRealm-Data/HEAD/';
const external = externalDirectory(process.env.BH3_GUIDE_DIR);
const directory = external ?? 'bh3';
let local = false;
let current: GuideIndex | undefined;
let expires = 0;
let pending: Promise<GuideIndex> | undefined;

async function readIndex(): Promise<{ index: GuideIndex; offline: boolean }> {
  const path = posix.join(directory, 'dist/elysian-realm-index.json');

  if (external || (await files.exists(path))) return { index: JSON.parse(await files.text(path)), offline: true };
  const response = await fetch(root + 'dist/elysian-realm-index.json', { redirect: 'error', signal: AbortSignal.timeout(6000) });

  if (!response.ok) throw Error('攻略索引不可用');

  return { index: await response.json(), offline: false };
}
async function refresh() {
  const { index, offline } = await readIndex();

  if (index.schema_version !== 1 || !index.keywords || !index.resources) throw Error('攻略索引格式错误');
  local = offline;
  current = index;
  expires = Date.now() + 3600000;

  return index;
}
async function guideIndex(force = false) {
  if (!force && current && Date.now() < expires) return current;
  pending ??= refresh().finally(() => {
    pending = undefined;
  });
  try {
    return await pending;
  } catch (error) {
    if (force || !current) throw error;
    expires = Date.now() + 60000;

    return current;
  }
}
export async function guideStatus(force = false) {
  const index = await guideIndex(force);
  const names = new Map<string, string>();

  for (const [key, ids] of Object.entries(index.keywords)) if (key.endsWith('乐土')) for (const id of ids) if (!names.has(id)) names.set(id, key.slice(0, -2));
  const recent = Object.entries(index.resources)
    .sort(([, a], [, b]) => (b.last_updated ?? '').localeCompare(a.last_updated ?? ''))
    .slice(0, 8)
    .map(([id, r]) => [r.last_updated?.slice(0, 10), names.get(id) ?? id, id].join(' · '));

  return {
    version: index.generated_at?.slice(0, 10) ?? '未标注',
    total: Object.keys(index.resources).length,
    keywords: Object.keys(index.keywords).length,
    recent,
    source: local ? '本地' : '在线'
  };
}
export async function findGuides(name: string) {
  const index = await guideIndex();
  const keys = Object.keys(index.keywords);
  const term = name.trim().toLowerCase();
  const key = keys.find(k => k.toLowerCase() === term + '乐土') ?? keys.find(k => k.toLowerCase() === term);

  if (!key) return [];

  return index.keywords[key].flatMap(id => {
    const resource = index.resources[id];

    if (!resource || !/^data\/[\w-]+\.jpg$/.test(resource.image)) return [];

    return [{ url: root + resource.image, date: resource.last_updated?.slice(0, 10) ?? '' }];
  });
}
export async function readGuide(url: string) {
  if (!url.startsWith(root) || !/^data\/[\w-]+\.jpg$/.test(url.slice(root.length))) return false;
  if (external || local) {
    const path = posix.join(directory, url.slice(root.length));

    if ((await files.stat(path)).size > 8 * 1024 * 1024) return false;

    return files.readFile(path);
  }
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(10000) });
  const max = 8 * 1024 * 1024;

  if (
    !response.ok ||
    !response.body ||
    response.headers.get('content-type')?.split(';')[0] !== 'image/jpeg' ||
    Number(response.headers.get('content-length')) > max
  ) {
    await response.body?.cancel();

    return false;
  }
  const chunks: Uint8Array[] = [];
  let size = 0;

  for await (const part of response.body) {
    size += part.length;
    if (size > max) return false;
    chunks.push(part);
  }

  return Buffer.concat(chunks);
}
