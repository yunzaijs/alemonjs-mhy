import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { keys, packs, publishedPack, project, materialSelection } from '../../src/model/materials/materials.ts';
import { artKey, libraries, library } from '../../src/model/materials/artworkKeys.ts';
import { extraArt } from '../../src/model/materials/bh3Art.ts';
import { armors as stats } from '../../src/model/mihoyo/bh3Data.ts';
const armors = [...stats, ...extraArt];
import { channels, news } from './sources.mjs';
import { materialFormat, parseCatalog } from '../../src/model/materials/materialFormat.ts';
const read = file => JSON.parse(readFileSync(file));
const counts = read('scripts/materials/counts.json');
const published = read('src/assets/material-manifests.json');
assert.deepEqual(Object.keys(published).sort(), keys.slice().sort());
assert.equal(new Set(keys.map(k => packs[k].branch)).size, keys.length);
const api = new Set();
for (const [game, ids] of Object.entries(channels)) for (const type of Object.values(ids)) api.add(game + '/' + type);
for (const [, game] of news) api.add(game + '/news');
for (let n = 0; n < 8; n++) api.add('bh3/art' + n);
assert.deepEqual([...api].sort(), Object.keys(counts).sort());
assert.equal(counts['bh3/face'], armors.length);
const expected = new Map();
for (const route of api) {
  const [game, type] = route.split('/');
  const key = library(game, type);
  assert.ok(counts[route] > 0 && libraries[key] && project(key) === 'alemonjs-mhy', route);
  if (type.startsWith('art')) assert.equal(counts[route], 2 * armors.filter(a => a.id % 8 === Number(type.slice(-1))).length);
  expected.set(key, (expected.get(key) || 0) + counts[route]);
}
assert.deepEqual([...expected.keys()].sort(), keys.filter(k => project(k) === 'alemonjs-mhy').sort());
for (const name of ['原神', '星铁', '绝区零', '崩坏3', '星布谷地', '因缘精灵', '未定事件簿']) {
  const group = materialSelection('安装', name);
  assert.ok(group.length && !group.some(k => /Art|Cards/.test(k)), name);
}
let checked = 0;
const sibling = process.env.MIAO_DIR || '../alemonjs-miao';
const old = sibling + '/src/assets/material-manifests.json';
if (existsSync(old)) for (const [key, manifest] of Object.entries(read(old))) assert.deepEqual(published[key], manifest, '旧清单不同步 ' + key);
for (const k of keys) {
  const p = publishedPack(k);
  assert.ok(p.key === published[k].key && p.count > 0 && p.version >= 2 && Number(p.size) <= 256 && /^[a-f0-9]{64}$/.test(p.digest), k);
  if (expected.has(k)) assert.ok(expected.get(k) >= p.count, k);
  const dir = join(project(k) === 'alemonjs-mhy' ? '.' : sibling, 'data/alemonjs-miao/bundles', packs[k].branch);
  if (!existsSync(dir)) {
    if (process.argv.includes('--files') && libraries[k]) assert.fail('缺少 ' + dir);
    continue;
  }
  assert.deepEqual(read(dir + '/materials.json'), p);
  if (!libraries[k]) continue;
  const catalog = readFileSync(dir + '/catalog.json');
  const rows = parseCatalog(catalog);
  const refs = new Set(Object.values(rows));
  assert.equal(refs.size, p.count, k);
  const files = readdirSync(dir + '/files')
    .map(x => 'files/' + x)
    .sort();
  assert.deepEqual(files, [...refs].sort(), k);
  for (const id of Object.keys(rows)) {
    const [game, type] = id.split('|');
    assert.equal(library(game, type), k, id);
  }
  if (k === 'bh3Role') for (const row of armors) assert.ok(rows[artKey('bh3', 'face', row.name)], row.name);
  if (k.startsWith('bh3Art'))
    for (const row of armors.filter(a => a.id % 8 === Number(k.slice(-1))))
      for (const part of ['portrait', 'background']) assert.ok(rows[artKey('bh3', 'art' + k.slice(-1), '#' + row.id, part)], row.name);
  const hash = createHash('sha256').update('catalog.json\0').update(catalog);
  for (const path of files) {
    const b = readFileSync(join(dir, path));
    assert.ok(materialFormat(b, false, k.startsWith('bh3Art')), path);
    assert.equal('files/' + createHash('sha256').update(b).digest('hex'), path);
    hash.update(path + '\0').update(b);
    checked++;
  }
  assert.equal(hash.digest('hex'), p.digest, k);
}
console.log('清单', keys.length, '来源分类', api.size, '校验文件', checked);
const { navigationGames, community } = await import('../../src/constants/gameDirectory.ts');
const registered = new Set([...navigationGames, community].map(game => game.id));
assert.deepEqual(registered, new Set([...news.map(([, game]) => game), 'bh2']), '新游戏须配置素材来源');
for (const game of registered) {
  const path = 'src/assets/img/other/bg-' + game + '.webp';
  assert.ok(materialFormat(readFileSync(path), false), path);
}
const { hasBh2, auditBh2 } = await import('../../src/model/materials/bh2.ts');
try {
  if (await hasBh2()) {
    const result = await auditBh2();
    assert.deepEqual(result.broken, []);
    assert.deepEqual(result.missing, []);
    console.log('崩坏2', result.version, '条目', result.total, '原图', result.images, '复用', result.reused);
  }
} finally {
  globalThis.__config?.dispose?.();
}
