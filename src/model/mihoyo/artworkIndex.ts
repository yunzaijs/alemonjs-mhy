import { artworkDisk, day } from './artworkDisk.js';

// 米游社百科 home/map 中的分类。百科 content_id 与游戏角色 ID 并不通用。
const channels = {
  gs: ['ys_obc', 25],
  sr: ['sr_wiki', 18],
  lightCone: ['sr_wiki', 19],
  zzz: ['zzz_wiki', 43],
  buddy: ['zzz_wiki', 44],
  weapon: ['ys_obc', 5],
  monster: ['ys_obc', 6],
  characterCard: ['ys_obc', 233],
  actionCard: ['ys_obc', 234],
  material: ['ys_obc', 13]
} as const;

export type Gallery = keyof typeof channels;
export function officialArtwork(src: string) {
  return (
    typeof src === 'string' &&
    src.length <= 2048 &&
    /^https:\/\/(?:[\w-]+\.)+(?:mihoyo\.com|hoyoverse\.com|hoyolab\.com|hoyoverse\.cn|miyoushe\.com)\//i.test(src)
  );
}
type Row = { title: string; icon: string; alias_name?: string; ext?: string };
type Wiki = { retcode: number; data?: { list?: Array<{ id: number; list?: Row[] }> } };
function key(s: string) {
  return s
    .normalize('NFKC')
    .replace(/[\s「」『』]/g, '')
    .replace(/[•・]/g, '·')
    .toLowerCase();
}
export function buildIndex(kind: Gallery, rows: Row[]) {
  const titles = new Map<string, string>(),
    aliases = new Map<string, string>();

  for (const row of rows) {
    if (!officialArtwork(row?.icon) || typeof row.title !== 'string') continue;
    const title = key(row.title.replace(/【(?:角色牌|行动牌)】$/, ''));

    titles.set(title, row.icon);
    const alias = typeof row.alias_name === 'string' ? key(row.alias_name) : '';

    if (alias) aliases.set(alias, aliases.has(alias) && aliases.get(alias) !== row.icon ? '' : row.icon);
    if (kind === 'material' && row.ext?.includes('武器突破素材') && row.ext.includes('星级/二星'))
      aliases.set(title.split(title.includes('的') ? '的' : '之')[0], row.icon);
  }
  for (const [name, url] of aliases) if (url && !titles.has(name)) titles.set(name, url);

  return titles;
}
type Index = Map<string, string>;
const memory = new Map<Gallery, { expires: number; task: Promise<Index> }>();

async function load(kind: Gallery) {
  const [app, id] = channels[kind];
  const url = 'https://api-takumi-static.mihoyo.com/common/blackboard/ys_obc/v1/home/content/list?app_sn=' + app + '&channel_id=' + id;

  async function read(age?: number) {
    const bytes = await artworkDisk.get(url, age);

    if (bytes)
      try {
        return new Map<string, string>(JSON.parse(bytes.toString()));
      } catch {}
  }
  const cached = await read(day);

  if (cached?.size) return cached;
  try {
    const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(3000) });

    if (res.ok && res.body) {
      const parts: Uint8Array[] = [];
      let size = 0;

      for await (const part of res.body) {
        size += part.length;
        if (size > 4 * 1024 * 1024) throw Error('百科目录超出限制');
        parts.push(part);
      }
      const body = JSON.parse(Buffer.concat(parts).toString()) as Wiki;
      const rows = body.retcode === 0 && body.data?.list?.find(c => c.id === id)?.list;

      if (rows) {
        const index = buildIndex(kind, rows);

        if (index.size) {
          await artworkDisk.put(url, Buffer.from(JSON.stringify([...index])));

          return index;
        }
      }
    }
  } catch {
    /* 继续使用未超过磁盘保留期的旧目录 */
  }

  return (await read()) ?? new Map<string, string>();
}
export async function lookupArtwork(kind: Gallery, names: unknown[]) {
  const labels = names.filter((s): s is string => typeof s === 'string' && !!s.trim()).map(key);

  if (!labels.length) return '';
  let entry = memory.get(kind);

  if (!entry || entry.expires < Date.now()) {
    entry = { task: load(kind), expires: Date.now() + 300000 };
    memory.set(kind, entry);
  }
  const index = await entry.task;

  for (const label of labels) {
    const url = index.get(label);

    if (url && officialArtwork(url)) return url;
  }

  return '';
}
