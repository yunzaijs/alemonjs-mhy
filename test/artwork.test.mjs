import test from 'node:test';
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
