import { artworkDisk } from './artworkDisk.js';
import { officialArtwork, lookupArtwork, type Gallery } from './artworkIndex.js';
export { officialArtwork } from './artworkIndex.js';
const cache = new Map<string, { value: string; expires: number }>();
const pending = new Map<string, Promise<string>>();
const capacity = 12 * 1024 * 1024;
let used = 0;

async function readImage(url: string, limit: number, timeout: number) {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(timeout) });
  const type = response.headers.get('content-type')?.split(';')[0].trim();

  if (
    !response.ok ||
    !response.body ||
    !type ||
    !['image/png', 'image/webp', 'image/jpeg'].includes(type) ||
    Number(response.headers.get('content-length')) > limit
  ) {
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

  return size ? 'data:' + type + ';base64,' + Buffer.concat(parts).toString('base64') : '';
}
export function birthdayArt(url: string) {
  return url && officialArtwork(url) ? readImage(url, 4 * 1024 * 1024, 5000).catch(() => '') : '';
}
let activeDownloads = 0;
const waiting: Array<() => void> = [];

async function download(url: string, deadline: number) {
  const bytes = await artworkDisk.get(url);

  if (bytes) {
    const type = bytes.subarray(0, bytes.indexOf(0)).toString();

    if (['image/png', 'image/webp', 'image/jpeg'].includes(type)) return 'data:' + type + ';base64,' + bytes.subarray(type.length + 1).toString('base64');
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

type IconItem = {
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
};
export function artworkSource(item: IconItem) {
  return (
    [item.icon, item.avatar_icon, item.role_square_url, item.image_url, item.avatar_icon_url, item.square_icon, item.image, item.avatar].find(
      s => typeof s === 'string' && (officialArtwork(s) || s.startsWith('data:image/'))
    ) || ''
  );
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
export async function prepareIcons(items: IconItem[], kind?: Gallery | 'banner') {
  const end = Date.now() + 7500;
  let cursor = 0;

  async function worker() {
    while (cursor < items.length) {
      const item = items[cursor++];
      const url = artworkSource(item);
      let value = officialArtwork(url) ? await scaledIcon(url, kind === 'banner' ? 640 : 240, end) : url;

      if (!value && kind && kind !== 'banner' && Date.now() < end) {
        const backup = await lookupArtwork(kind, [item.full_name_mi18n, item.name_mi18n, item.name]);

        if (backup && backup !== url) value = await scaledIcon(backup, 240, end);
      }
      item.icon = value;
    }
  }
  await Promise.all(Array.from({ length: Math.min(items.length, 4) }, worker));
}
