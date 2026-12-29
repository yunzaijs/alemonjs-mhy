import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { extraArt } from '../../src/model/materials/bh3Art.ts';
import { armors as stats } from '../../src/model/mihoyo/bh3Data.ts';
const armors = [...stats, ...extraArt];
import { library, libraries, artKey } from '../../src/model/materials/artworkKeys.ts';
import { materialFormat } from '../../src/model/materials/materialFormat.ts';
const D = process.env.MATERIAL_CACHE;
if (!D) throw Error('请指定 MATERIAL_CACHE');
const read = f => JSON.parse(fs.readFileSync(f));
const sha = b => createHash('sha256').update(b).digest('hex');
import { channels, news, cover } from './sources.mjs';
const groups = {},
  counts = {};
function add(game, type, id, name, url, detail = '') {
  const key = library(game, type);
  const group = (groups[key] ??= { rows: new Map(), files: new Map() });
  const file = D + '/icons/' + sha(url);
  const bytes = fs.readFileSync(file);
  if (!materialFormat(bytes, false, key.startsWith('bh3Art'))) throw Error(file);
  const path = 'files/' + sha(bytes);
  group.files.set(path, file);
  for (const label of ['#' + id, name].filter(Boolean)) {
    const k = artKey(game, type, label, detail);
    if (group.rows.has(k) && group.rows.get(k) !== path) {
      if (label === '#' + id) throw Error(k);
      group.rows.set(k, null);
    } else group.rows.set(k, path);
  }
  const tag = game + '/' + type;
  counts[tag] = (counts[tag] || 0) + 1;
}
for (const [game, channel] of Object.entries(channels)) {
  const source = read(D + '/' + game + '_wiki.json');
  if (game === 'bh3') {
    const missing = source[18].filter(([id]) => !armors.some(a => a.id === Number(id)));
    if (missing.length) throw Error('缺少高清立绘 ' + missing.map(x => x[1]).join('、'));
  }
  for (const [id, type] of Object.entries(channel)) {
    if (!source[id]?.length) throw Error(game + id);
    for (const row of source[id]) add(game, type, ...row);
  }
}
for (const a of armors) for (const detail of ['portrait', 'background']) add('bh3', 'art' + (a.id % 8), a.id, a.name, a[detail], detail);
for (const [gid, g] of news) {
  for (const [id, , url] of read(D + '/news' + gid)) if (url) add(g, 'news', id, '', cover(url));
}
const json = 'src/assets/material-manifests.json';
const index = read(json);
const compressed = read('scripts/materials/compression.json');
const save = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 2) + '\n');
for (const [key, { files, rows }] of Object.entries(groups)) {
  const dir = 'data/alemonjs-miao/bundles/materials-' + libraries[key][1];
  const catalog = Buffer.from(JSON.stringify(Object.fromEntries([...rows].filter(x => x[1]).sort(([a], [b]) => (a < b ? -1 : 1)))));
  const hash = createHash('sha256').update('catalog.json\0').update(catalog);
  let size = catalog.length;
  for (const path of [...files.keys()].sort()) {
    const bytes = fs.readFileSync(files.get(path));
    hash.update(path + '\0').update(bytes);
    size += bytes.length;
  }
  if (size > 256 * 1024 * 1024) throw Error(key);
  const digest = hash.digest('hex');
  // 官方原图与已发布的无损压缩包有不同摘要。只接受同一批次的配对，避免每周误报或覆盖压缩结果。
  if (compressed[key]?.source === digest && index[key]?.digest === compressed[key].compressed) {
    if (!process.argv.includes('--check') && !fs.existsSync(dir + '/materials.json')) {
      throw Error(key + ' 已发布无损压缩版，请先获取对应的离线包');
    }
    console.log(key, '原图未变化，保留无损压缩版');
    continue;
  }
  const version = index[key]?.digest === digest ? index[key].version : (index[key]?.version ?? 1) + 1;
  index[key] = { key, version, count: files.size, size: (size / 1048576).toFixed(1), digest };
  console.log(key, files.size, index[key].size);
  if (process.argv.includes('--check')) continue;
  fs.mkdirSync(dir + '/files', { recursive: true });
  for (const [path, file] of files) {
    const dest = dir + '/' + path;
    if (!fs.existsSync(dest)) fs.copyFileSync(file, dest, fs.constants.COPYFILE_FICLONE | fs.constants.COPYFILE_EXCL);
    if ('files/' + sha(fs.readFileSync(dest)) !== path) throw Error(dest);
  }
  for (const f of fs.readdirSync(dir + '/files')) if (/^[a-f0-9]{64}$/.test(f) && !files.has('files/' + f)) fs.unlinkSync(dir + '/files/' + f);
  fs.writeFileSync(dir + '/catalog.json', catalog);
  save(dir + '/materials.json', index[key]);
  fs.writeFileSync(dir + '/README.md', libraries[key][0] + ' · 图片来源为米游社官方百科、游戏资料与官方资讯，版权归原权利人所有。\n');
}
if (process.argv.includes('--check')) {
  const previous = read('scripts/materials/counts.json');
  for (const [type, total] of Object.entries(previous)) if (counts[type] !== total) console.error(type, total, '→', counts[type]);
  for (const key of Object.keys(groups)) if (index[key].digest !== read(json)[key]?.digest) throw Error('素材待更新 ' + key);
} else {
  save(json, index);
  save('scripts/materials/counts.json', counts);
}
