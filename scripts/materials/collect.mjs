import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { extraArt } from '../../src/model/materials/bh3Art.ts';
import { armors as stats } from '../../src/model/mihoyo/bh3Data.ts';
const armors = [...stats, ...extraArt];
import { channels, news, cover } from './sources.mjs';
const dir = process.env.MATERIAL_CACHE;
if (!dir) throw Error('请指定 MATERIAL_CACHE');
fs.mkdirSync(dir + '/icons', { recursive: true });
const urls = new Set(armors.flatMap(x => [x.portrait, x.background]));
async function request(url, image = false) {
  if (!/^https:\/\/[\w.-]+\.(mihoyo|miyoushe)\.com\//.test(url)) throw Error('无效来源 ' + url);
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, {
        redirect: 'error',
        headers: { Referer: 'https://www.miyoushe.com', 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(30000)
      });
      if (!r.ok) throw Error(r.status + ' ' + url);
      if (image) {
        if (!r.headers.get('content-type')?.startsWith('image/') || Number(r.headers.get('content-length')) > 24 * 1048576) throw Error('无效图片 ' + url);
        return Buffer.from(await r.arrayBuffer());
      }
      const { retcode, data } = await r.json();
      if (retcode !== 0 || !data?.list) throw Error('接口异常 ' + url);
      return data.list;
    } catch (e) {
      if (i === 2) throw e;
    }
  }
}
const save = (name, v) => fs.writeFileSync(dir + '/' + name, JSON.stringify(v));
const reuse = process.argv.includes('--reuse');
for (const [game, ids] of Object.entries(channels)) {
  const file = game + '_wiki.json';
  const data = {};
  const sn = game === 'gs' ? 'ys_obc' : game + '_wiki';
  for (const id of Object.keys(ids)) {
    const list =
      reuse && fs.existsSync(dir + '/' + file)
        ? JSON.parse(fs.readFileSync(dir + '/' + file))[id]
        : (
            await request(
              'https://api-takumi-static.mihoyo.com/common/blackboard/' +
                (game === 'bh3' ? sn : 'ys_obc') +
                '/v1/home/content/list?app_sn=' +
                sn +
                '&channel_id=' +
                id
            )
          )
            .find(x => String(x.id) === id)
            .list.map(x => [x.content_id, x.title, x.icon]);
    if (!list.length) throw Error(game + id);
    data[id] = list;
    for (const row of list) urls.add(row[2]);
  }
  save(file, data);
  console.log(game, Object.values(data).flat().length);
}
for (const [id, game] of news) {
  const file = 'news' + id;
  const list = [];
  if (reuse && fs.existsSync(dir + '/' + file)) list.push(...JSON.parse(fs.readFileSync(dir + '/' + file)));
  else
    for (const type of [1, 2, 3]) {
      for (const { post: p, cover: c, image_list: l } of await request(
        'https://bbs-api-static.miyoushe.com/painter/wapi/getNewsList?gids=' + id + '&page_size=20&type=' + type
      ))
        list.push([p.post_id, p.subject, c?.url || p.cover || l?.[0]?.url || p.images?.[0]]);
    }
  if (!list.length) throw Error(game);
  for (const row of list) if (row[2]) urls.add(cover(row[2]));
  save(file, list);
  console.log(game, list.length);
}
const queue = [...urls];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const url = queue.pop();
      const file = dir + '/icons/' + createHash('sha256').update(url).digest('hex');
      if (!fs.existsSync(file)) fs.writeFileSync(file, await request(url, true));
    }
  })
);
console.log('来源图片', urls.size);
