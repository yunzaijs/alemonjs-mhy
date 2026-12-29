import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = await mkdtemp(join(tmpdir(), 'mhy-materials-'));
process.env.MHY_MATERIAL_DIR = join(dir, 'materials');
test.after(() => rm(dir, { recursive: true, force: true }));
const api = await import('../lib/model/materials/materials.js');
const { artKey } = await import('../lib/model/materials/artworkKeys.js');
const { prepareIcons } = await import('../lib/model/mihoyo/artwork.js');
const { bh2ImageEntry } = await import('../lib/model/mihoyo/bh2Catalog.js');
test('游戏、高清和旧版素材的安装范围', () => {
  assert.equal(api.materialSelection('安装', '崩三高清').length, 8);
  assert.deepEqual(api.materialSelection('安装', '崩坏3圣痕'), ['bh3Equip']);
  assert.deepEqual(api.materialSelection('安装', '原神圣遗物'), ['gsEquip']);
  assert.deepEqual(api.materialSelection('安装', '星铁图标'), ['srRole', 'srItem']);
  assert.equal(api.materialSelection('安装', '全部').length, 34);
  assert.ok(api.sources([], 'gsEquip').at(-1).endsWith('/alemonjs-miao.git'));
  assert.ok(api.sources([], 'hygRole').at(-1).endsWith('/alemonjs-mhy.git'));
  assert.deepEqual(api.materialSelection('卸载'), []);
});
test('崩坏2复用校验类型与星级', () => {
  const item = { id: 'hsod2-cn-28036', type: 'weapon', name: '红之布里欧修', rarity: 6 };
  const other = { ...item, id: 'hsod2-cn-21194', image: 'img/weapon/a.png' };
  assert.equal(bh2ImageEntry(item, [other]), other);
  assert.equal(bh2ImageEntry(item, [{ ...other, rarity: 5 }]), item);
});
test('同进程安装、读图、缺失记录、篡改检测、修复和卸载', async () => {
  const key = 'bh3Role';
  const bundle = join(dir, 'bundles', api.packs[key].branch);
  await mkdir(join(bundle, 'files'), { recursive: true });
  const data = await readFile(new URL('../src/assets/img/character/march7.png', import.meta.url));
  const file = 'files/' + createHash('sha256').update(data).digest('hex');
  const catalog = JSON.stringify({ [artKey('bh3', 'face', '测试装甲')]: file });
  const digest = createHash('sha256')
    .update('catalog.json\0' + catalog)
    .update(file + '\0')
    .update(data)
    .digest('hex');
  await writeFile(join(bundle, file), data);
  await writeFile(join(bundle, 'catalog.json'), catalog);
  await writeFile(join(bundle, 'materials.json'), JSON.stringify({ key, version: 2, count: 1, size: '0.1', digest }));
  assert.equal(api.artwork('bh3', 'face', '测试装甲'), undefined);
  await api.installMaterials(key);
  const items = [{ name: '测试装甲' }, { name: '待补装甲' }];
  await prepareIcons(items, 'bh3');
  assert.match(items[0].icon, /^data:image\/png/);
  assert.ok(api.missingMaterials().some(x => x.includes('待补装甲')));
  await writeFile(join(dir, 'materials', key + '-' + digest, file), 'invalid');
  await assert.rejects(api.checkMaterials(key));
  assert.equal(api.artwork('bh3', 'face', '测试装甲'), undefined);
  await api.installMaterials(key, [], false, true);
  assert.match(await api.checkMaterials(key), /完整/);
  await api.uninstallMaterials(key);
  assert.equal(api.artwork('bh3', 'face', '测试装甲'), undefined);
});
