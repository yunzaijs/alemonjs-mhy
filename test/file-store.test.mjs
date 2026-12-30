import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { zipSync, strToU8 } from 'fflate';

const hash = value => createHash('sha256').update(value).digest('hex');

test('FileStore 使用宿主自定义目录，兼容旧图鉴、同步素材接口和安装失败回滚', async t => {
  const base = await mkdtemp(join(tmpdir(), 'mhy-store-'));
  const cwd = process.cwd();
  const names = ['MHY_ARTWORK_DIR', 'BH2_CATALOG_DIR', 'BH3_GUIDE_DIR', 'MHY_MATERIAL_DIR', 'MIAO_MATERIAL_DIR', 'CFG_PATH'];
  const env = new Map(names.map(name => [name, process.env[name]]));
  process.chdir(base);
  t.after(async () => {
    globalThis.__config?.dispose?.();
    process.chdir(cwd);
    for (const [key, value] of env) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await rm(base, { recursive: true, force: true });
  });
  for (const name of names) delete process.env[name];
  process.env.CFG_PATH = join(base, 'alemon.config.yaml');
  await mkdir('logs');
  await writeFile(process.env.CFG_PATH, 'db:\n  filesDir: managed\n');
  const { createFileStore } = await import('@alemonjs/db');
  const store = createFileStore('alemonjs-mhy');
  const root = join(base, 'managed', 'alemonjs-mhy');
  const { createArtworkDisk } = await import('../lib/model/mihoyo/artworkDisk.js');
  const { files, compatibility } = await import('../lib/model/files.js');
  assert.throws(() => files.readFile(join(base, 'unconfigured')), /未配置/);
  await assert.rejects(files.readFile('../escape'));
  assert.throws(() => compatibility.readSync('../escape'));
  const cache = createArtworkDisk('artwork', 8);
  await cache.put('one', Buffer.from('data'));
  assert.equal((await createArtworkDisk('artwork', 8).get('one')).toString(), 'data');
  assert.equal(await readFile(join(root, 'artwork', hash('one') + '.art'), 'utf8'), 'data');

  const { guideStatus, findGuides, readGuide } = await import('../lib/model/mihoyo/bh3Guide.js');
  await store.writeFile(
    'bh3/dist/elysian-realm-index.json',
    JSON.stringify({ schema_version: 1, keywords: { 测试乐土: ['1'] }, resources: { 1: { image: 'data/demo.jpg' } } })
  );
  await store.writeFile('bh3/data/demo.jpg', 'offline');
  assert.equal((await guideStatus()).source, '本地');
  assert.equal((await readGuide((await findGuides('测试'))[0].url)).toString(), 'offline');

  const { artKey } = await import('../lib/model/materials/artworkKeys.js');
  const api = await import('../lib/model/materials/materials.js');
  const key = 'bh3Role';
  const bundle = 'bundles/' + api.packs[key].branch + '/';
  const png = await readFile(new URL('../src/assets/img/character/march7.png', import.meta.url));
  const file = 'files/' + hash(png);
  const catalog = JSON.stringify({ [artKey('bh3', 'face', '测试')]: file });
  const digest = createHash('sha256')
    .update('catalog.json\0' + catalog)
    .update(file + '\0')
    .update(png)
    .digest('hex');
  await store.writeFile(bundle + file, png);
  await store.writeFile(bundle + 'catalog.json', catalog);
  await store.writeFile(bundle + 'materials.json', JSON.stringify({ key, version: 2, count: 1, size: '0.1', digest }));
  await api.installMaterials(key);
  assert.equal((await api.materialStatus()).get(key).ready, true);
  assert.match(await api.checkMaterials(key), /完整/);
  const picture = await api.readArtwork('bh3', 'face', '测试');
  assert.match(picture, /^data:image\/png/);
  assert.equal(api.artwork('bh3', 'face', '测试'), picture);
  const path = 'materials/' + key + '-' + digest + '/' + file;
  await store.writeFile(path, 'broken');
  await assert.rejects(api.checkMaterials(key));
  await api.installMaterials(key, [], false, true);
  assert.equal(await api.readArtwork('bh3', 'face', '测试'), picture);
  await api.uninstallMaterials(key);
  assert.equal(await store.exists(path), false);
  assert.ok(!(await store.readdir('materials')).some(n => n.startsWith('.install-')));

  const bytes = strToU8(JSON.stringify({ entries: [{ id: '1', name: '测试', type: 'weapon' }] }));
  const manifest = version => JSON.stringify({ version, entries: 1, images: 0, catalogSha256: hash(bytes) });
  await mkdir('.data/bh2/data', { recursive: true });
  await writeFile('.data/bh2/data/catalog.json', bytes);
  await writeFile('.data/bh2/manifest.json', manifest('1.0'));
  const { bh2Status, updateBh2Catalog } = await import('../lib/model/mihoyo/bh2Update.js');
  assert.match(await bh2Status(), /本地图鉴 1.0/);
  const name = 'Honkai-Academy-2-Illustrated-Guide.zip';
  const url = 'https://github.com/l52312516-cell/Honkai-Academy-2-Illustrated-Guide/releases/download/v_2.0/' + name;
  let zip = zipSync({ 'manifest.json': strToU8(manifest('2.0')), 'data/catalog.json': bytes });
  t.mock.method(globalThis, 'fetch', async input =>
    input.startsWith('https://api.github.com/')
      ? Response.json({ tag_name: 'v_2.0', assets: [{ name, size: zip.length, digest: 'sha256:' + hash(zip), browser_download_url: url }] })
      : new Response(zip)
  );
  assert.match(await updateBh2Catalog(false), /已加载图鉴 2.0/);
  const pointer = await store.readFile('bh2/current', 'utf8');
  assert.match(pointer, /^release-/);
  assert.match(await bh2Status(), /本地图鉴 2.0/);
  zip = zipSync({ 'manifest.json': strToU8(manifest('3.0')), 'data/catalog.json': bytes });
  assert.match(await updateBh2Catalog(true), /失败/);
  assert.equal(await store.readFile('bh2/current', 'utf8'), pointer);
  assert.deepEqual((await readdir(join(root, 'bh2'))).sort(), ['current', pointer]);
  assert.equal(await readFile('.data/bh2/manifest.json', 'utf8'), manifest('1.0'));
});
