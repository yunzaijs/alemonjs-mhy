import { files, externalDirectory, legacyDirectory } from '../files';
import { posix } from 'node:path';
import { createHash } from 'node:crypto';
import { mihoyoConstants } from '@src/constants/mihoyo';

const { join } = posix;
const root = 'https://raw.githubusercontent.com/l52312516-cell/Honkai-Academy-2-Illustrated-Guide/HEAD/';

export const directory = externalDirectory(process.env.BH2_CATALOG_DIR) ?? 'bh2';

export type Entry = {
  equipmentTypeName?: string;
  series?: { name?: string };
  gameId?: number;
  cost?: number;
  maxLevel?: number;
  stats?: Record<string, number | string>;
  skills?: Array<{ title?: string; group?: string; damageType?: string; description?: string; maxLevelDescription?: string }>;
  name: string;
  type: 'weapon' | 'character';
  aliases?: string[];
  description?: string;
  image?: string;
  rarity?: string | number;
  id: string;
};
let cache: Entry[] = [];
let refreshAt = 0;
let loading: Promise<Entry[]> | undefined;

async function download(path: string) {
  const res = await fetch(root + path, { signal: AbortSignal.timeout(mihoyoConstants.requestTimeoutMs) });

  if (!res.ok) throw new Error('图鉴下载失败');

  return Buffer.from(await res.arrayBuffer());
}

export const imagePath = /^img\/(?:weapon|character)\/[\w.-]+\.(?:png|webp|jpe?g)$/i;
let currentDir = directory;
let version = '';
let local = false;

export function parseCatalog(manifest: { catalogSha256: string; entries: number; version: string }, bytes: Buffer): Entry[] {
  if (createHash('sha256').update(bytes).digest('hex') !== manifest.catalogSha256) throw Error('图鉴校验失败');
  const { entries } = JSON.parse(bytes.toString());

  if (!manifest.version || !Array.isArray(entries) || !entries.length || entries.length !== manifest.entries || entries.length > 50000)
    throw Error('图鉴数量错误');
  const ids = new Set();

  for (const e of entries) {
    if (
      !e?.id ||
      ids.has(e.id) ||
      typeof e.name !== 'string' ||
      !e.name.trim() ||
      !['weapon', 'character'].includes(e.type) ||
      (e.image && !imagePath.test(e.image)) ||
      (e.aliases && !Array.isArray(e.aliases))
    )
      throw Error('图鉴条目错误');
    ids.add(e.id);
  }

  return entries;
}
export async function localDirectory() {
  let base = directory;

  if (base === 'bh2' && !(await files.exists('bh2/current')) && !(await files.exists('bh2/manifest.json'))) {
    base = legacyDirectory('.data/bh2') ?? directory;
  }
  const selected = await files.text(join(base, 'current')).catch(() => '');

  return /^release-[a-zA-Z0-9]+$/.test(selected) ? join(base, selected) : base;
}
export async function readCatalog(dir: string) {
  const manifest = JSON.parse(await files.text(join(dir, 'manifest.json')));
  const entries = parseCatalog(manifest, await files.readFile(join(dir, 'data', 'catalog.json')));

  return { manifest, entries };
}
export function catalogInfo() {
  return { version, local, currentDir };
}
export async function reloadCatalog() {
  await loading;
  refreshAt = 0;

  return getBh2Catalog();
}
async function refresh(): Promise<Entry[]> {
  try {
    const dir = await localDirectory();
    const installed = await readCatalog(dir).catch(error => {
      if (error.code !== 'ENOENT') throw error;

      return null;
    });

    if (installed) {
      cache = installed.entries;
      version = installed.manifest.version;
      local = true;
      currentDir = dir;
    } else {
      const manifest = JSON.parse((await download('manifest.json')).toString());

      cache = parseCatalog(manifest, await download('data/catalog.json')).map(e => ({ ...e, image: undefined }));
      version = manifest.version;
      local = false;
    }
    refreshAt = Date.now() + 86400000;
  } catch {
    refreshAt = Date.now() + 60000;
  } finally {
    loading = undefined;
  }

  return cache;
}

export function getBh2Catalog() {
  if (Date.now() < refreshAt) return Promise.resolve(cache);

  return (loading ??= refresh());
}

const normalize = (v: unknown) =>
  String(v ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}・]+/gu, '');

function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);

  for (let i = 1; i <= a.length; i++) {
    let previous = row[0];

    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const old = row[j];

      row[j] = Math.min(old + 1, row[j - 1] + 1, previous + Number(a[i - 1] !== b[j - 1]));
      previous = old;
    }
  }

  return row[b.length];
}
export function searchBh2(entries: Entry[], command: string, arg: string) {
  const suffix = arg.match(/第\s*(\d+)\s*页$/);
  const requested = Number(suffix?.[1] ?? 1);
  const keyword = arg.slice(0, suffix?.index).trim();
  const term = normalize(keyword);
  const type = command.startsWith('武器') ? 'weapon' : command.startsWith('角色') ? 'character' : '';
  const matches = entries
    .flatMap((entry, i) => {
      if (type && entry.type !== type) return [];
      const no = i + 1;
      const id = normalize(entry.id);
      const names = [entry.name, ...(entry.aliases ?? [])].map(normalize);
      let score = 0;

      if (!keyword) score = 1;
      else if (String(no) === keyword || (id && id === term)) score = 10;
      else if (!/^\d+$/.test(keyword) && term) {
        if (names[0] === term) score = 9;
        else if (names.includes(term)) score = 8;
        else if (names.some(n => n.startsWith(term))) score = 6;
        else if (names.some(n => n.includes(term))) score = 4;
        else if (id.includes(term)) score = 2;
      }

      return score ? [{ ...entry, no, score }] : [];
    })
    .sort((a, b) => b.score - a.score);
  const best = matches[0];
  const item = best && best.score !== matches[1]?.score && (best.score >= 8 || (command.endsWith('详情') && matches.length === 1)) ? best : undefined;
  const pages = Math.ceil(matches.length / 8);
  const page = pages ? Math.min(requested, pages) : requested;
  const suggestions =
    matches.length || term.length < 2 || term.length > 32 || /^\d+$/.test(term)
      ? []
      : entries
          .flatMap((e, i) => {
            if (type && e.type !== type) return [];
            const name = normalize(e.name);

            if (Math.abs(name.length - term.length) > 2 && name.length < term.length) return [];
            const d = Math.min(distance(term, name.slice(0, term.length)), distance(term, name));

            return d <= Math.min(2, Math.ceil(term.length / 3)) ? [{ ...e, no: i + 1, d }] : [];
          })
          .sort((a, b) => a.d - b.d)
          .slice(0, 5);

  return { item, keyword, page, pages, total: matches.length, suggestions, rows: page < 1 ? [] : matches.slice((page - 1) * 8, page * 8) };
}

// teos2.fandom.com/zh 的旧图鉴页面以首个装备 ID 标注基础形态，419 重定向至芬里尔獠牙。
// 这里的编号对应图片文件编号，不等同于新版条目 gameId。
const archivePictures: Record<string, [string, number, string]> = {
  'fandom-2762': ['芙蕾雅的召唤', 384, '芙蕾雅的祈祷'],
  'fandom-2737': ['普朗克阻击枪', 366, '普朗克狙击枪'],
  'fandom-419': ['苏里尔獠牙', 137, '芬里尔獠牙'],
  'fandom-431': ['F4N9高爆火焰弹发射器', 113, 'F4N9火焰弹发射器']
};
const sibling: Record<string, string> = { 'hsod2-cn-28036': 'hsod2-cn-21194', 'hsod2-cn-28026': 'hsod2-cn-21040' };

export function bh2ImageEntry(item: Entry, entries: Entry[]) {
  if (item.image) return item;
  if (Object.hasOwn(archivePictures, item.id)) {
    const [title, no, name] = archivePictures[item.id];

    if (item.type !== 'weapon' || item.name !== title) return item;

    return entries.find(e => e.type === 'weapon' && e.name === name && e.image === 'img/weapon/hsod2-' + no + '.png') ?? item;
  }
  if (!Object.hasOwn(sibling, item.id)) return item;

  return entries.find(e => e.id === sibling[item.id] && e.name === item.name && e.type === item.type && e.rarity === item.rarity && e.image) ?? item;
}
export async function bh2Picture(item: Entry) {
  item = bh2ImageEntry(item, cache);
  if (!item.image || !imagePath.test(item.image)) return;
  const bytes = await files.readFile(join(currentDir, 'resources', item.image)).catch(() => null);

  if (!bytes?.length || bytes.length > 5 * 1024 * 1024) return;
  const mime = item.image.endsWith('.png') ? 'png' : item.image.endsWith('.webp') ? 'webp' : 'jpeg';

  return 'data:image/' + mime + ';base64,' + bytes.toString('base64');
}

export function bh2Detail(item: Entry & { no: number }) {
  const info = ['No.' + item.no, item.type === 'weapon' ? '武器' : '角色', item.rarity ? item.rarity + ' 星' : '', item.gameId ? '游戏编号 ' + item.gameId : '']
    .filter(Boolean)
    .join(' · ');
  const f = item.stats ?? {};
  const elements: Record<string, string> = {
    physic: '物理',
    physical: '物理',
    element: '元素',
    fire: '火焰',
    snow: '冰霜',
    ice: '冰冻',
    thunder: '雷电',
    light: '光能',
    poison: '毒素',
    power: '能量'
  };
  const stats: string[] = [];
  const format = (value: unknown) => (typeof value === 'number' && value >= 0 ? String(Number(value.toFixed(2))) : '');

  for (const [key, label] of [
    ['damage', '攻击'],
    ['hp', '生命'],
    ['ammo', '载弹'],
    ['fireRate', '攻速'],
    ['countDownTime', '冷却']
  ]) {
    const base = format(f[key + 'Base']),
      max = format(f[key + 'MaxLv']),
      add = format(f[key + 'Add']);

    if (base || max)
      stats.push(label + ' ' + (base && max && base !== max ? base + ' → ' + max : (base || max) + (add && add !== '0' ? ' (+' + add + '/级)' : '')));
  }
  for (const [label, n] of [
    ['多重射击', f.multiShootLineNum],
    ['负重', item.cost],
    ['等级上限', item.maxLevel],
    ['部署上限', f.limitedNumber]
  ])
    if (format(n)) stats.push(label + ' ' + format(n));
  if (typeof f.criticalRate === 'number') stats.push('暴击率 ' + format(f.criticalRate * (f.criticalRate <= 1 ? 100 : 1)) + '%');
  const clean = (s: unknown) =>
    String(s ?? '')
      .replace(/#!\w+\([^)]*\)|<\/?color[^>]*>/gi, '')
      .replace(/#\d+/g, '〔未知〕')
      .trim()
      .slice(0, 500);
  const skills = Array.isArray(item.skills)
    ? item.skills.slice(0, 12).map(s => {
        const desc = clean(s.description),
          max = clean(s.maxLevelDescription);

        return [[s.group, clean(s.title), elements[s.damageType ?? '']].filter(Boolean).join(' · '), desc, max && max !== desc ? '满级　' + max : '']
          .filter(Boolean)
          .join('　');
      })
    : [];
  const lines = [info, [item.equipmentTypeName, elements[f.damageType], item.series?.name].filter(Boolean).join(' · '), clean(item.description)];

  for (let i = 0; i < stats.length; i += 3) lines.push(stats.slice(i, i + 3).join(' · '));

  return [...lines, ...skills, skills.some(s => s.includes('〔未知〕')) ? '部分技能参数未公开。' : '', '来源 · 崩坏学园2社区图鉴'].filter(Boolean).join('\n');
}
