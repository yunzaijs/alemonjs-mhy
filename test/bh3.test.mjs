import { closeRenderer } from './close-renderer.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createTestEvents } from 'alemonjs/testing';
import { createTestApp } from './card-app.mjs';
import { picture } from 'jsxp';
import plugin, { resolveGame, bindUserCookie, resolveSignGameKey } from '../lib/index.js';
import { archive, wikiLines, matchArmors } from '../lib/model/mihoyo/bh3Archive.js';
import { bh3RouteRules } from '../lib/constants/mihoyo.js';
import { bh3Page } from '../lib/model/mihoyo/bh3.js';
import { mihoyoKeys as keys } from '../lib/model/keys.js';
import { uidEval } from './uid-store.mjs';

test('崩三别名、空记录、零体力与装甲翻页', () => {
  for (const name of ['崩坏3', '崩坏三', '崩3', '崩三', 'BH3', 'bbb']) {
    assert.equal(resolveGame('#' + name + '角色'), 'bh3');
    assert.equal(resolveSignGameKey('#' + name + '签到'), 'bh3');
  }
  assert.equal(resolveGame('/崩坏：星穹铁道面板'), 'sr');
  assert.equal(resolveGame('崩三当前'), 'bh3');
  assert.equal(bh3RouteRules.record.exec('崩坏3角色 12345678 人律')[3], '人律');
  assert.match(bh3Page('dailyNote', { current_stamina: 0, max_stamina: 168 }, 1).lines[0], /0 \/ 168/);
  const characters = Array.from({ length: 9 }, (_, i) => ({ character: { avatar: { name: '装甲' + i }, weapon: { name: '武器' } } }));
  assert.match(bh3Page('character', { characters }, 2).lines[0], /装甲8.*武器/);
  assert.match(bh3Page('godWar', {}, 1).lines[0], /暂无/);
});

test('装甲别名、伤害模型、角色筛选和百科字段', async () => {
  assert.equal(matchArmors('人律')[0].name, '真我·人之律者');
  assert.ok((await archive('图鉴卡', '火符')).choices.length > 1);
  assert.match((await archive('伤害', '人律 1200 300% 50 80 150')).lines.join(''), /11,880/);
  assert.match((await archive('伤害', '黑希 1000 100 0 0 0 500')).lines.join(''), /期望伤害 800/);
  assert.match((await archive('伤害', '黑希 1000 100 0 101')).lines[0], /用法/);
  const fields = encodeURIComponent(JSON.stringify([{ data: { skills: [{ name: '主动', value: '<b>伤害</b>' }] } }]));
  assert.deepEqual(wikiLines({ contents: [{ text: '<p data-data="%bad"></p><div data-data="' + fields + '"></div>' }] }), ['主动 · 伤害']);
  const characters = [
    { character: { avatar: { name: '真我·人之律者', star: 4 }, weapon: { name: '弓' }, elf: { name: '人偶' } } },
    { character: { avatar: { name: '其他' } } }
  ];
  const r = bh3Page('character', { characters }, 1, '人律');
  assert.equal(r.lines.length, 1);
  assert.match(r.lines[0], /★4.*弓.*人偶/);
  assert.match(
    bh3Page('dailyNote', { current_stamina: 0, battle_field: { is_open: true, cur_reward: 1, max_reward: 2 } }, 1).lines.join(''),
    /记忆战场.*1 \/ 2/
  );
  assert.equal(bh3RouteRules.archive.exec('/崩三图鉴详情 48 第2页')[3], '2');
});

test('崩三国服绑定、独立 UID、真实路由渲染与公开攻略', async () => {
  const previous = { redis: globalThis.ioRedis, fetch: globalThis.fetch };
  const store = new Map([
    [keys.deviceFp('12345678'), 'fake'],
    [keys.uidByUserAndGame('test-user', 'gs'), '["100000001"]']
  ]);
  globalThis.ioRedis = {
    eval: uidEval(store),
    get: async k => store.get(k) ?? null,
    setex: async (k, _, v) => store.set(k, v),
    del: async k => Number(store.delete(k))
  };
  const paths = [],
    artwork = [];
  globalThis.fetch = async (input, options) => {
    const url = new URL(String(input));
    const path = url.pathname.split('/').pop();
    if (['uploadstatic.mihoyo.com', 'act-upload.mihoyo.com'].includes(url.hostname)) artwork.push(url);
    else paths.push(path);
    if (url.hostname === 'api-takumi-static.mihoyo.com') {
      assert.ok(!options.headers?.Cookie);
      assert.equal(url.searchParams.get('app_sn'), 'bh3_wiki');
      if (path === 'content')
        return Response.json({
          retcode: 0,
          data: {
            list: [
              { id: 48, title: '薪炎之律者', channels: [{ name: '女武神' }] },
              { id: 99, title: '测试武器', channels: [{ name: '武器' }] }
            ]
          }
        });
      return Response.json({ retcode: 0, data: { content: { id: 48, title: '薪炎之律者', summary: '角色介绍' } } });
    }
    if (url.hostname === 'uploadstatic.mihoyo.com' || url.hostname === 'act-upload.mihoyo.com') {
      assert.ok(!options.headers?.Cookie);
      return path.endsWith('.gif') ? new Response('GIF89a', { headers: { 'content-type': 'image/gif' } }) : new Response('', { status: 404 });
    }
    if (url.hostname === 'raw.githubusercontent.com') {
      assert.ok(!options.headers?.Cookie);
      if (path.endsWith('.json'))
        return Response.json({
          schema_version: 1,
          keywords: { 人律星环流: ['first'], 人律乐土: ['first', 'bad', 'second'] },
          resources: { first: { image: 'data/one.jpg' }, bad: { image: '../secret.jpg' }, second: { image: 'data/two.jpg' } }
        });
      return new Response(Uint8Array.from([255, 216, 255, 217]), { headers: { 'content-type': 'image/jpeg' } });
    }
    if (path === 'getUserGameRolesByCookie')
      return Response.json({ retcode: 0, data: { list: [{ game_biz: 'bh3_cn', game_uid: '12345678', region: 'android01' }] } });
    assert.equal(url.searchParams.get('server'), 'android01');
    assert.equal(url.searchParams.get('role_id'), '12345678');
    assert.ok(url.pathname.startsWith('/game_record/app/honkai3rd/api/'));
    return Response.json({
      retcode: 0,
      data: {
        role: { nickname: '测试舰长' },
        current_stamina: 0,
        max_stamina: 168,
        reports: path === 'newAbyssReport' ? [] : [{ score: 123 }],
        characters: [{ character: { avatar: { name: '真我·人之律者' } } }],
        records: [{ score: 120 }]
      }
    });
  };
  const app = createTestApp({ timeoutMs: 20000 });
  const events = createTestEvents();
  try {
    await app.mount(plugin, {}, 'alemonjs-mhy');
    const dispatch = async text => {
      await app.clock.advance(1200);
      const result = await app.dispatch(events.groupMessage({ text }));
      assert.deepEqual(result.errors, []);
      assert.equal(result.messages.length, 1, text);
      return result.messages[0].nodes;
    };
    assert.equal((await dispatch('/崩三帮助'))[0].type, 'Image');
    assert.equal((await dispatch('/崩三面板'))[0].type, 'Text');
    assert.equal((await dispatch('#人律乐土攻略2'))[0].type, 'Image');
    assert.equal(paths.at(-1), 'two.jpg');
    assert.equal((await dispatch('#人律乐土星环流攻略'))[0].type, 'Image');
    assert.equal(paths.at(-1), 'one.jpg');
    assert.equal((await dispatch('#乐土攻略版本'))[0].type, 'Image');
    assert.equal((await dispatch('/崩三帮助文本'))[0].type, 'Text');
    assert.equal((await dispatch('#更新乐土攻略'))[0].type, 'Text');
    for (const text of ['/崩三伤害 人律', '/崩三图鉴卡 人律', '/崩三立绘 人律', '/崩三背景图 人律', '/崩三图鉴 炎律', '/崩三角色图鉴 炎律']) {
      assert.equal((await dispatch(text))[0].type, 'Image', text);
    }
    assert.equal(paths.at(-1), 'info');
    const bound = await bindUserCookie('test-user', 'ltuid=123456;ltoken=fake;cookie_token=fake;');
    assert.equal(bound.success, true, bound.message);
    assert.deepEqual(bound.uids.bh3, ['12345678']);
    await dispatch('/崩三绑定uid 23456789');
    await dispatch('/崩坏3切换uid 2');
    await dispatch('/崩三切换uid 12345678');
    artwork.length = 0;
    const previousCount = paths.length;
    assert.equal((await dispatch('/崩三面板 23456789'))[0].type, 'Text');
    assert.equal(paths.length, previousCount);
    for (const [command, api] of [
      ['/崩三角色', 'index'],
      ['#崩坏三体力', 'note'],
      ['/bbb女武神', 'characters'],
      ['/崩3深渊', 'latestOldAbyssReport'],
      ['/崩三记忆战场', 'battleFieldReport'],
      ['/BH3乐土', 'godWar']
    ]) {
      assert.equal((await dispatch(command))[0].type, 'Image', command);
      assert.equal(paths.at(-1), api);
    }
    assert.ok(
      artwork.some(url => url.pathname.endsWith('.png') && url.search.includes('w_240')),
      '按需请求装甲图标缩略图'
    );
    const beforePanel = paths.length;
    assert.equal((await dispatch('/崩三角色 12345678 人律'))[0].type, 'Image');
    assert.equal(paths.length, beforePanel, '单角色复用相同 UID 的女武神缓存');
    assert.ok(paths.includes('newAbyssReport'));
    assert.equal(store.get(keys.uidByUserAndGame('test-user', 'gs')), '["100000001"]');
  } finally {
    await app.dispose();
    globalThis.ioRedis = previous.redis;
    globalThis.fetch = previous.fetch;
    await closeRenderer(await picture());
  }
});
