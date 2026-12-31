import { readArtwork, recordArtworkMiss } from '../materials/materials.js';
import type { ArtGame } from '../materials/artworkKeys.js';
import { createHash } from 'node:crypto';
import { artworkDisk } from './artworkDisk.js';
import { officialArtwork, lookupArtwork, type Gallery } from './artworkIndex.js';
export { officialArtwork } from './artworkIndex.js';
const cache = new Map<string, { value: string; expires: number }>();
const pending = new Map<string, Promise<string>>();
const capacity = 12 * 1024 * 1024;
let used = 0;

// upload-bbs 的缺图响应会返回 HTTP 200 和有效 PNG。只匹配已核验的占位图，保留同尺寸的正常插图。
const missingPng = 'ae5d4d9be2e3ee89c0fc94a326aaefd8412c55d916bef6f7d28c88ebf771af7b';
const imageMimeTypes = ['image/png', 'image/webp', 'image/jpeg'];

export function validImage(type: string, data: Buffer) {
  if (data.length < 24) return false;
  if (type === 'image/png') {
    if (
      data.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
      data.toString('ascii', 12, 16) !== 'IHDR' ||
      data.subarray(-12).toString('hex') !== '0000000049454e44ae426082'
    )
      return false;

    return data.length !== 55633 || createHash('sha256').update(data).digest('hex') !== missingPng;
  }
  if (type === 'image/webp')
    return (
      data.toString('ascii', 0, 4) === 'RIFF' &&
      data.readUInt32LE(4) + 8 === data.length &&
      data.toString('ascii', 8, 15) === 'WEBPVP8' &&
      [32, 76, 88].includes(data[15])
    );

  return type === 'image/jpeg' && data.readUInt16BE(0) === 0xffd8 && data[2] === 0xff && data.readUInt16BE(data.length - 2) === 0xffd9;
}
function validCachedImage(data: Buffer) {
  const split = data.indexOf(0);

  return split > 0 && split <= 10 && validImage(data.toString('utf8', 0, split), data.subarray(split + 1));
}

async function readImage(url: string, limit: number, timeout: number) {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(timeout) });
  const type = response.headers.get('content-type')?.split(';')[0].trim();

  if (!response.ok || !response.body || !type || !imageMimeTypes.includes(type) || Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel();

    return '';
  }
  const parts: Uint8Array[] = [];
  let size = 0;

  for await (const part of response.body) {
    size += part.length;
    if (size > limit) return '';
    parts.push(part);
  }

  const data = Buffer.concat(parts, size);

  return validImage(type, data) ? 'data:' + type + ';base64,' + data.toString('base64') : '';
}
export function birthdayArt(url: string) {
  return url && officialArtwork(url) ? readImage(url, 4 * 1024 * 1024, 5000).catch(() => '') : '';
}
let activeDownloads = 0;
const waiting: Array<() => void> = [];

async function download(url: string, deadline: number) {
  const bytes = await artworkDisk.get(url, undefined, validCachedImage);

  if (bytes) {
    const type = bytes.subarray(0, bytes.indexOf(0)).toString();

    return 'data:' + type + ';base64,' + bytes.subarray(type.length + 1).toString('base64');
  }
  if (activeDownloads >= 4) await new Promise<void>(resolve => waiting.push(resolve));
  else activeDownloads++;
  try {
    const left = deadline - Date.now();

    if (left <= 0) return '';
    const value = await readImage(url, 512 * 1024, Math.min(left, 3000));

    if (value) {
      const [header, payload] = value.split(',');

      await artworkDisk.put(url, Buffer.concat([Buffer.from(header.slice(5, -7) + '\0'), Buffer.from(payload, 'base64')]));
    }

    return value;
  } finally {
    const next = waiting.shift();

    if (next) next();
    else activeDownloads--;
  }
}
function icon(url: string, timeout: number) {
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
  if (timeout <= 0 || pending.size >= 48) return '';
  const task = download(url, Date.now() + timeout)
    .then(value => {
      if (value) {
        while (cache.size >= 96 || used + value.length > capacity) {
          const key = cache.keys().next().value!;

          used -= cache.get(key)!.value.length;
          cache.delete(key);
        }
        cache.set(url, { value, expires: Date.now() + 1800000 });
        used += value.length;
      }

      return value;
    })
    .catch(() => '')
    .finally(() => pending.delete(url));

  pending.set(url, task);

  return task;
}

const materialRoutes: Record<string, [ArtGame, string]> = {
  characterCard: ['gs', 'characterCard'],
  actionCard: ['gs', 'actionCard'],
  bh3: ['bh3', 'face'],
  hyg: ['hyg', 'face'],
  gs: ['gs', 'face'],
  sr: ['sr', 'face'],
  zzz: ['zzz', 'face'],
  buddy: ['zzz', 'buddy'],
  weapon: ['gs', 'weapon'],
  lightCone: ['sr', 'weapon'],
  wEngine: ['zzz', 'weapon'],
  material: ['gs', 'item'],
  srMaterial: ['sr', 'item'],
  zzzMaterial: ['zzz', 'item'],
  monster: ['gs', 'monster'],
  srMonster: ['sr', 'monster'],
  zzzMonster: ['zzz', 'monster'],
  artifact: ['gs', 'artifact'],
  srArtifact: ['sr', 'artifact'],
  disk: ['zzz', 'artifact']
};

type IconItem = {
  id?: number | string;
  setName?: string;
  pos?: number;

  name?: string;
  name_mi18n?: string;
  full_name_mi18n?: string;
  icon?: string;
  avatar_icon?: string;
  role_square_url?: string;
  image_url?: string;
  avatar_icon_url?: string;
  square_icon?: string;
  image?: string;
  avatar?: string;
  alternatives?: string[];
};
function artworkSources(item: IconItem) {
  const candidates = [
    item.icon,
    item.avatar_icon,
    item.role_square_url,
    item.image_url,
    item.avatar_icon_url,
    item.square_icon,
    item.image,
    item.avatar,
    ...(Array.isArray(item.alternatives) ? item.alternatives.slice(0, 4) : [])
  ];

  return [...new Set(candidates.filter((s): s is string => typeof s === 'string' && (officialArtwork(s) || s.startsWith('data:image/'))))];
}
export function artworkSource(item: IconItem) {
  return artworkSources(item)[0] ?? '';
}
// 传入本次响应的视图数据，空字符串表示已尝试过，渲染时直接用徽章。
function thumbnail(url: string, width: number) {
  if (!url || url.includes('?') || !/^https:\/\/(?:(?:act-upload|uploadstatic|sdk-webstatic)\.mihoyo|(?:upload-bbs|bbs-static)\.miyoushe)\.com\//.test(url))
    return url;

  return url + '?x-oss-process=image/resize,w_' + width + '/format,webp';
}
async function scaledIcon(url: string, width: number, end: number) {
  const small = thumbnail(url, width);
  const value = await icon(small, end - Date.now());

  return !value && url !== small ? icon(url, end - Date.now()) : value;
}
export async function prepareIcons(items: IconItem[], kind?: Gallery | 'banner' | 'bh3' | 'hyg') {
  const end = Date.now() + 7500;
  let cursor = 0;

  async function worker() {
    while (cursor < items.length) {
      const item = items[cursor++];
      const sources = artworkSources(item);
      let value = '';

      if (kind && Object.hasOwn(materialRoutes, kind) && !item.icon?.startsWith('data:image/')) {
        const [game, type] = materialRoutes[kind];

        if (type === 'artifact' && item.setName && item.pos) value = (await readArtwork(game, 'part', item.setName, String(item.pos))) || '';
        for (const name of [
          item.id && game !== 'bh3' && game !== 'hyg' && !type.endsWith('Card') ? '#' + item.id : '',
          item.full_name_mi18n,
          item.name_mi18n,
          item.name
        ]) {
          if (value) break;
          if (name) value = (await readArtwork(game, type, name)) || '';
        }
        if (!value) await recordArtworkMiss('图片', game, type, item.name ?? item.full_name_mi18n ?? item.name_mi18n, item.id);
      }
      for (const url of value ? [] : sources) {
        value = officialArtwork(url) ? await scaledIcon(url, kind === 'banner' ? 640 : 240, end) : url;
        if (value) break;
      }

      if (!value && kind && kind !== 'banner' && kind !== 'bh3' && kind !== 'hyg' && Date.now() < end) {
        const backup = await lookupArtwork(kind, [item.full_name_mi18n, item.name_mi18n, item.name]);

        if (backup && !sources.includes(backup)) value = await scaledIcon(backup, 240, end);
      }
      item.icon = value;
    }
  }
  await Promise.all(Array.from({ length: Math.min(items.length, 4) }, worker));
}
