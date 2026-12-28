import test from 'node:test';
import { newsCover, newsDetail } from '../lib/model/mihoyo/mysNews.js';
import assert from 'node:assert/strict';
import { prepareIcons, birthdayArt } from '../lib/model/mihoyo/artwork.js';
const root = 'https://upload-bbs.mihoyo.com/';

test('官方图标按需加载，同址合并并按最近使用顺序淘汰', async t => {
  const requests = [];

  t.mock.method(globalThis, 'fetch', (url, options) => {
    assert.equal(options.redirect, 'error');
    requests.push(url);

    return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/png' } });
  });
  const first = { avatar_icon_url: root + '0' };
  const second = { icon: root + '0' };

  await Promise.all([prepareIcons([first]), prepareIcons([second])]);
  assert.equal(first.icon, 'data:image/png;base64,AQID');
  assert.equal(second.icon, first.icon);
  assert.equal(requests.length, 1);
  const get = i => prepareIcons([{ icon: root + i }]);

  for (let i = 1; i < 96; i++) await get(i);
  await get(0);
  await get(96);
  await get(0);
  assert.equal(requests.length, 97);
  await get(1);
  assert.equal(requests.length, 98);
});
test('非官方地址、超限、错误类型及网络失败回退。生日大图不驻留', async t => {
  let calls = 0;

  t.mock.method(globalThis, 'fetch', url => {
    calls++;
    if (url.endsWith('offline')) throw Error('offline');

    return new Response(new Uint8Array(513 * 1024), { headers: { 'content-type': url.endsWith('text') ? 'text/html' : 'image/webp' } });
  });
  const invalid = [
    'https://mihoyo.com.invalid/art.png',
    'http://upload-bbs.mihoyo.com/x',
    'file:///test',
    'https://upload-bbs.mihoyo.com@invalid.local/img'
  ].map(icon => ({ icon }));

  await prepareIcons(invalid);
  assert.equal(calls, 0);
  const items = ['large', 'text', 'offline'].map(name => ({ icon: root + name }));

  await prepareIcons(items);
  assert.ok([...invalid, ...items].every(i => i.icon === ''));
  for (let i = 0; i < 2; i++) assert.ok((await birthdayArt(root + 'large')).startsWith('data:image/webp;'));
  assert.equal(calls, 5);
});
test('图片缓存同时限制总字节数', async t => {
  let calls = 0;

  t.mock.method(globalThis, 'fetch', () => {
    calls++;

    return new Response(new Uint8Array(512 * 1024), { headers: { 'content-type': 'image/png' } });
  });
  for (let i = 0; i < 19; i++) await prepareIcons([{ icon: root + 'large' + i }]);
  await prepareIcons([{ icon: root + 'large0' }]);
  assert.equal(calls, 20);
});

test('社区配图只用官方图片，详情缺正文时按帖子 ID 补全', async t => {
  const item = {
    post: { post_id: '100', content: '', cover: 'https://example.org/post.png' },
    image_list: [{ url: 'https://upload-bbs.miyoushe.com/upload/news.png', width: 690, height: 320 }]
  };
  const seen = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    seen.push(url);
    assert.equal(options.headers?.Cookie, undefined);
    if (url.includes('getPostFull')) return Response.json({ retcode: 0, data: { post: { post: { post_id: '100', content: '活动正文' } } } });
    return new Response('mock', { headers: { 'content-type': 'image/webp' } });
  });
  assert.equal(await newsCover({ post: item.post }), '');
  assert.match(await newsCover(item), /^data:image.webp/);
  assert.match(seen[0], /upload-bbs\.miyoushe\.com.*w_640/);
  const detail = await newsDetail(10, item);
  assert.equal(detail.post.content, '活动正文');
  assert.equal(await newsDetail(10, detail), detail);
  assert.equal(seen.length, 2);
});
test('正文 ID 不符或封面不可用时保留原帖', async t => {
  const item = { post: { post_id: '101', content: '', cover: 'https://upload-bbs.miyoushe.com/upload/missing.jpg' } };
  t.mock.method(globalThis, 'fetch', async () => Response.json({ retcode: 0, data: { post: { post: { post_id: '102', content: '其他正文' } } } }));
  assert.equal(await newsDetail(2, item), item);
  assert.equal(await newsCover(item), '');
});
