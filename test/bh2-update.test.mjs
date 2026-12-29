import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, rm, readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { zipSync, strToU8 } from 'fflate';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
test('图鉴更新经代理校验并切换，重复跳过、强制重装、损坏包和路径越界均保留旧图鉴', async t => {
  const root = await mkdtemp(join(tmpdir(), 'bh2-check-'));
  const previous = process.env.BH2_CATALOG_DIR;
  process.env.BH2_CATALOG_DIR = root;
  t.after(async () => {
    if (previous === undefined) delete process.env.BH2_CATALOG_DIR;
    else process.env.BH2_CATALOG_DIR = previous;
    await rm(root, { recursive: true, force: true });
  });
  const { updateBh2Catalog, bh2Status } = await import('../lib/model/mihoyo/bh2Update.js');
  const { getBh2Catalog } = await import('../lib/model/mihoyo/bh2Catalog.js');
  const packageFiles = (version, image = 'img/weapon/a.png') => {
    const bytes = strToU8(JSON.stringify({ entries: [{ id: 'item-1', name: '测试' + version, type: 'weapon', image }] }));
    return {
      'data/catalog.json': bytes,
      'manifest.json': strToU8(JSON.stringify({ version, entries: 1, images: 1, catalogSha256: hash(bytes) })),
      'resources/img/weapon/a.png': strToU8('image')
    };
  };
  await mkdir(join(root, 'data'));
  const initial = packageFiles('1.0.0');
  for (const path of ['manifest.json', 'data/catalog.json']) await writeFile(join(root, path), initial[path]);
  const name = 'Honkai-Academy-2-Illustrated-Guide.zip';
  let zip = zipSync(packageFiles('2.0.0'));
  let badDigest = false;
  const requests = [];
  let limited = false;
  const base = 'https://github.com/l52312516-cell/Honkai-Academy-2-Illustrated-Guide/releases/';
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    requests.push(url);
    if (limited) {
      if (url.startsWith('https://api.github.com/')) return new Response('', { status: 403 });
      if (url === base + 'latest') return new Response(null, { status: 302, headers: { location: base + 'tag/v_2.0.0' } });
      if (url === base + 'expanded_assets/v_2.0.0') {
        const path = new URL(base + 'download/v_2.0.0/' + name).pathname;
        return new Response('<li><a href="' + path + '">zip</a>sha256:' + hash(zip) + '</li>');
      }
      if (init?.method === 'HEAD') return new Response(null, { headers: { 'content-length': zip.length } });
    }
    return url.startsWith('https://api.github.com/')
      ? Response.json({
          tag_name: 'v_2.0.0',
          assets: [
            {
              name,
              browser_download_url: 'https://github.com/l52312516-cell/Honkai-Academy-2-Illustrated-Guide/releases/download/v_2.0.0/' + name,
              size: zip.length,
              digest: 'sha256:' + (badDigest ? '0'.repeat(64) : hash(zip))
            }
          ]
        })
      : new Response(zip);
  });
  assert.match(await updateBh2Catalog(false), /已加载图鉴 2.0.0/);
  assert.match(requests[1], /^https:\/\/gh-proxy.com\//);
  assert.match(await bh2Status(), /本地图片 1/);
  assert.equal((await getBh2Catalog())[0].name, '测试2.0.0');
  assert.match(await updateBh2Catalog(false), /已是最新/);
  assert.equal(requests.length, 3);
  const updating = updateBh2Catalog(true);
  assert.match(await updateBh2Catalog(true), /正在进行/);
  assert.match(await updating, /已加载/);
  limited = true;
  assert.match(await updateBh2Catalog(true), /已加载图鉴 2.0.0/);
  assert.ok(requests.includes(base + 'expanded_assets/v_2.0.0'));
  limited = false;
  const pointer = await readFile(join(root, 'current'), 'utf8');
  const files = await readdir(root);
  badDigest = true;
  assert.match(await updateBh2Catalog(true), /更新失败/);
  badDigest = false;
  zip = zipSync(packageFiles('2.0.0', '../../hidden.png'));
  assert.match(await updateBh2Catalog(true), /更新失败/);
  assert.equal(await readFile(join(root, 'current'), 'utf8'), pointer);
  assert.deepEqual(await readdir(root), files);
});
