import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readdir, utimes, writeFile, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createArtworkDisk, day } from '../lib/model/mihoyo/artworkDisk.js';
import { prepareIcons } from '../lib/model/mihoyo/artwork.js';
import { buildIndex, characterEntry } from '../lib/model/mihoyo/artworkIndex.js';

const cdn = 'https://act-upload.mihoyo.com/';

async function sandbox(t) {
  const d = await mkdtemp(join(tmpdir(), 'mhy-test-artwork-'));

  t.after(() => rm(d, { recursive: true, force: true }));

  return d;
}
test('磁盘跨实例命中、按最近访问淘汰，过期清理不影响其他文件', async t => {
  const dir = await sandbox(t);
  const other = join(dir, 'notes.txt');

  await writeFile(other, 'keep');
  const cache = createArtworkDisk(dir, 8);

  await cache.put('one', Buffer.from('1111'));
  await cache.put('two', Buffer.from('2222'));
  const back = createArtworkDisk(dir, 8);

  assert.equal((await back.get('one')).toString(), '1111');
  await back.put('three', Buffer.from('3333'));
  assert.equal(await back.get('two'), undefined);
  assert.equal((await back.get('one')).toString(), '1111');
  const old = new Date(Date.now() - 31 * day);

  for (const f of await readdir(dir)) await utimes(join(dir, f), old, old);
  assert.equal(await createArtworkDisk(dir).get('one'), undefined);
  assert.deepEqual(await readdir(dir), ['notes.txt']);
  assert.equal(await readFile(other, 'utf8'), 'keep');
  assert.equal(await createArtworkDisk(other).get('one'), undefined);
});
test('同一毫秒访问的图片按实际读取顺序淘汰', async t => {
  const dir = await sandbox(t);
  const fixed = Date.now();
  t.mock.method(Date, 'now', () => fixed);
  const cache = createArtworkDisk(dir, 2);
  await cache.put('a', Buffer.from('a'));
  await cache.put('b', Buffer.from('b'));
  await cache.get('a');
  await cache.put('c', Buffer.from('c'));
  assert.equal(await cache.get('b'), undefined);
  assert.equal((await cache.get('a')).toString(), 'a');
});
test('目录使用官方别名，同名冲突、非官方来源不自动配图', () => {
  const index = buildIndex('zzz', [
    { title: '猫宫 又奈', alias_name: '猫又', icon: cdn + '1' },
    { title: '甲', alias_name: '冲突', icon: cdn + '2' },
    { title: '乙', alias_name: '冲突', icon: cdn + '3' },
    { title: '丙', icon: 'https://invalid.example/x' }
  ]);

  assert.equal(index.get('猫宫又奈'), cdn + '1');
  assert.equal(index.get('猫又'), cdn + '1');
  assert.ok(!index.has('冲突') && !index.has('丙'));
});
test('原始地址失败后按类别补图，合并并发，未找到时使用徽章', async t => {
  let catalog = 0,
    images = 0;

  t.mock.method(globalThis, 'fetch', (url, opts) => {
    assert.equal(opts.redirect, 'error');
    if (url.startsWith('https://api-takumi-static.mihoyo.com/')) {
      catalog++;
      const id = Number(new URL(url).searchParams.get('channel_id'));

      return Response.json({
        retcode: 0,
        data: { list: [{ id, list: [{ content_id: 1627, title: id === 233 ? '胡桃【角色牌】' : '胡桃', icon: cdn + id + '.png' }] }] }
      });
    }
    if (url.endsWith('bad')) return new Response(null, { status: 404 });
    assert.match(url, /resize,w_240\/format,webp/);
    images++;

    return readFile(new URL('../src/assets/img/stickers/' + (url.includes('/233.png') ? 'gs' : 'bh3') + '.webp', import.meta.url)).then(
      bytes => new Response(bytes, { headers: { 'content-type': 'image/webp' } })
    );
  });
  const items = [{ name: '胡桃', icon: 'https://upload-bbs.mihoyo.com/bad' }, { name: '胡桃' }, { name: '不存在' }];

  await prepareIcons(items, 'characterCard');
  assert.ok(items[0].icon.startsWith('data:image/webp;'));
  assert.equal(items[0].icon, items[1].icon);
  assert.equal(items[2].icon, '');
  const role = { name: '胡桃' };

  await prepareIcons([role], 'gs');
  assert.notEqual(items[0].icon, role.icon);
  assert.equal(await characterEntry('gs', '胡桃'), 1627);
  assert.equal(await characterEntry('gs', '未收录'), undefined);
  assert.equal(catalog, 2);
  assert.equal(images, 2);
});

test('材料系列保留名称内的之，兼容两种后缀', () => {
  const ext = '武器突破素材 星级/二星';
  const table = buildIndex('material', [
    { title: '无垢之海的酒盏', icon: cdn + 'cup', ext },
    { title: '今昔剧画之恶尉', icon: cdn + 'mask', ext }
  ]);

  assert.equal(table.get('无垢之海'), cdn + 'cup');
  assert.equal(table.get('今昔剧画'), cdn + 'mask');
});

test('不合格的磁盘条目按键移除，不占缓存空间也不会命中', async t => {
  const cache = createArtworkDisk(await sandbox(t), 8);
  await cache.put('good', Buffer.from('good'));
  await cache.put('bad', Buffer.from('bad!'));
  assert.equal(await cache.get('bad', undefined, () => false), undefined);
  assert.equal(await cache.get('bad'), undefined);
  await cache.put('next', Buffer.from('next'));
  assert.equal((await cache.get('good', undefined, b => b.length === 4)).toString(), 'good');
});

test.after(() => globalThis.__config?.dispose?.());
