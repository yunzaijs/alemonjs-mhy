import { uidEval } from './uid-store.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createTestApp, createTestEvents } from 'alemonjs/testing';
import React from 'react';
import { RecordFrame, Portrait } from '../lib/img/views/RecordFrame.js';
import { picture, renderComponentIsHtmlToBuffer } from 'jsxp';
import { createResult, ResultCode } from 'alemonjs';
import QRCode from 'qrcode';
import plugin from '../lib/index.js';
import { mihoyoKeys as keys } from '../lib/model/keys.js';
import { bh3RouteRules, accountRouteRules, gsRouteRules, srRouteRules, mihoyoRouteRules } from '../lib/constants/mihoyo.js';
import { weaponPage } from '../lib/img/views/WeaponCard.js';

const rules = [bh3RouteRules, accountRouteRules, gsRouteRules, srRouteRules, mihoyoRouteRules].flatMap(r => Object.values(r));
const avatars = Array.from({ length: 80 }, (_, id) => ({
  id,
  name: '旅行者',
  level: 90,
  weapon: { name: '天空之刃', level: 90, affix_level: 1, rarity: id % 2 ? 5 : 4 }
}));

test('武器稀有度和分页共用同一排序', () => {
  const page = filterText => weaponPage({ avatars, filterText });

  assert.equal(page('/原神武器').pages, 7);
  assert.equal(page('/原神武器999').items.length, 8);
  assert.ok(page('/原神五星武器2').items.every(a => a.weapon.rarity === 5));
  assert.equal(page('/原神四星武器2').page, 2);
});
test('动态卡片经真实路由返回图片和可用的按钮', async t => {
  const previous = { redis: globalThis.ioRedis, fetch: globalThis.fetch };
  const store = new Map([
    [keys.cookieByUser('test-user'), JSON.stringify({ ck: 'fixture' })],
    [keys.deviceFp('100000001'), 'fixture']
  ]);

  for (const game of ['gs', 'sr', 'zzz']) store.set(keys.uidByUserAndGame('test-user', game), '["100000001"]');
  globalThis.ioRedis = {
    eval: uidEval(store),
    get: k => Promise.resolve(store.get(k) ?? null),
    setex: (k, _, v) => Promise.resolve(store.set(k, v)),
    del: k => Promise.resolve(Number(store.delete(k)))
  };
  const urls = [];
  const data = {
    current_resin: 123,
    max_resin: 200,
    resin_recovery_time: '600',
    finished_task_num: 1,
    total_task_num: 4,
    current_home_coin: 80,
    max_home_coin: 120,
    current_stamina: 60,
    max_stamina: 240,
    current_reserve_stamina: 124,
    stamina_recover_time: 1400,
    current_train_score: 100,
    max_train_score: 500,
    expeditions: [],
    energy: { progress: { current: 90, max: 240 }, restore: 240 },
    vitality: { current: 200, max: 400 },
    stats: { active_days: 123, active_day_number: 123, avatar_num: 3, avatar_number: 3 },
    avatars,
    avatar_list: [],
    homes: [],
    world_explorations: [],
    card_list: Array.from({ length: 36 }, (_, i) => ({ name: '角色' + i, num: 1 })),
    deck_list: [{ id: 12, action_cards: Array.from({ length: 20 }, (_, i) => ({ name: '行动' + i, num: 1 })) }],
    all_floor_detail: Array.from({ length: 12 }, (_, i) => ({
      name: '第' + (i + 1) + '关',
      star_num: 3,
      round_num: 3,
      node_1: { score: '30000', avatars: [] },
      node_2: { score: '30500', avatars: [] }
    })),
    total_stars: 3,
    total_battles: 1,
    has_data: true,
    data: [],
    floors: [],
    total_star: 36,
    month_data: { current_primogems: 100, last_primogems: 25, current_mora: 30, last_mora: 15, group_by: [] },
    data_month: 12
  };

  globalThis.fetch = input => {
    const url = new URL(String(input));

    urls.push(url);
    const list = Array.from({ length: url.pathname.endsWith('getNewsList') ? 10 : 15 }, (_, id) => ({
      id,
      name: '邦布',
      level: 60,
      rarity: 'S',
      star: 3,
      post: { subject: '活动', content: '内容', created_at: 1 }
    }));

    return Promise.resolve(Response.json({ retcode: 0, data: { ...data, list } }));
  };
  const app = createTestApp({ timeoutMs: 20000 });
  const events = createTestEvents();

  try {
    await app.mount(plugin, {}, 'alemonjs-mhy');
    const dispatch = async (text, privateChat = false) => {
      await app.clock.advance(1200);
      const r = await app.dispatch((privateChat ? events.privateMessage : events.groupMessage)({ text }));

      assert.deepEqual(r.errors, []);
      assert.equal(r.messages.length, 1, text);

      return r.messages[0];
    };

    await t.test('别名、UID 隔离与切换、错误月份', async () => {
      const key = game => keys.uidByUserAndGame('test-user', game);
      const ids = game => JSON.parse(store.get(key(game)));

      await dispatch('/ZZZ绑定uid 12345678');
      await dispatch('/zzz绑定uid 123456789');
      assert.deepEqual(ids('zzz'), ['100000001', '12345678', '123456789']);
      await dispatch('/zzz删除uid');
      assert.equal(ids('zzz').length, 3);
      await dispatch('/ZZZ切换uid 2');
      assert.equal(ids('zzz')[0], '12345678');
      await dispatch('/绝区零切换uid 123456789');
      assert.equal(ids('zzz')[0], '123456789');
      await dispatch('/zzz切换uid 9');
      await dispatch('/zzz删除uid1');
      await dispatch('/绝区零删除uid1');
      assert.deepEqual(ids('zzz'), ['100000001']);
      await dispatch('/崩铁绑定uid 1234567890');
      assert.deepEqual(ids('sr'), ['100000001', '1234567890']);
      await dispatch('/崩坏：星穹铁道删除uid2');
      assert.deepEqual(ids('sr'), ['100000001']);
      await dispatch('/原神绑定uid 12345678');
      assert.deepEqual(ids('gs'), ['100000001']);
      for (const cmd of ['/星铁开拓月历13月', '/原神旅行者札记0', '/星铁星琼十三月', '/米游社充值记录']) {
        assert.deepEqual(
          (await dispatch(cmd)).nodes.map(n => n.type),
          ['Text', 'BT.group']
        );
      }
      assert.equal(urls.length, 0);
    });
    const denied = await dispatch('/米游社扫码登录');

    assert.deepEqual(
      denied.nodes.map(n => n.type),
      ['Text', 'BT.group']
    );
    assert.equal(urls.length, 0);
    store.set(keys.qrLoginLock('test-user'), JSON.stringify({ qrDataUrl: await QRCode.toDataURL('offline-example') }));
    const qr = await dispatch('/米游社扫码登录', true);

    assert.deepEqual(
      qr.nodes.map(n => n.type),
      ['Image', 'BT.group']
    );
    assert.equal(urls.length, 0);
    for (const [cmd, button] of [
      ['/zzz我的uid', '/绝区零角色'],
      ['/星穹铁道探索', '/星铁角色'],
      ['/崩铁混沌回忆', '/星铁深渊上期'],
      ['/崩坏星穹铁道实时便笺', '/星铁角色'],
      ['/原神世界探索', '/原神角色'],
      ['/原神七圣查询角色牌2', '/原神七圣查询角色牌3'],
      ['/原神七圣查询行动牌99', '/原神七圣查询行动牌2'],
      ['/原神七圣查询牌组12', '/原神七圣查询牌组12页2'],
      ['/原神七圣查询牌组12页2', '/原神七圣查询牌组12页1'],
      ['/星铁上期混沌回忆2', '/星铁深渊上期3'],
      ['/星铁虚构叙事本期3', '/星铁虚构叙事本期2'],
      ['/原神七圣查询牌组列表', '/原神七圣查询行动牌'],
      ['/ZZZ代理人', '/邦布'],
      ['/绝区零邦布图鉴', '/绝区零角色'],
      ['/崩三公告', '/崩三公告1'],
      ['/原神体力', '/原神角色'],
      ['/星铁体力', '/星铁星琼'],
      ['/绝区零电量', '/绝区零角色'],
      ['/原神角色', '/原神武器'],
      ['/星铁角色', '/星铁虚构叙事'],
      ['/绝区零角色', '/邦布'],
      ['/原神探索', '/原神角色'],
      ['/绝区零探索', '/绝区零角色'],
      ['/原神五星武器2', '/原神五星武器3'],
      ['/邦布2', '/邦布1'],
      ['/原神深渊', '/原神深渊上期'],
      ['/星铁虚构叙事', '/星铁虚构叙事上期'],
      ['/星铁虚构叙事上期', '/星铁虚构叙事本期'],
      ['/星铁深渊', '/星铁深渊上期'],
      ['/原神日历', '/原神活动'],
      ['/星铁活动日历', '/星铁公告'],
      ['/绝区零日历', '/绝区零活动'],
      ['/原神卡片', '/原神武器'],
      ['/星铁角色卡片', '/星铁练度'],
      ['/绝区零面板', '/邦布'],
      ['/原神角色列表2', '/原神角色列表3'],
      ['/星铁五星角色', '/星铁四星角色'],
      ['/绝区零S级代理人', '/绝区零A级代理人'],
      ['/原神练度', '/原神角色列表'],
      ['/星铁练度', '/星铁角色列表'],
      ['/绝区零练度', '/绝区零代理人列表'],
      ['/原神幽境危战', '/原神剧诗'],
      ['/原神今日素材', '/原神明日素材'],
      ['/原神周日素材', '/原神周三素材'],
      ['/原神剧诗', '/原神深渊'],
      ['/原神札记', '/原神体力'],
      ['/星铁资讯', '/星铁资讯10'],
      ['/星铁资讯1', '/星铁资讯2']
    ]) {
      await t.test(cmd, async () => {
        const message = await dispatch(cmd);

        assert.deepEqual(
          message.nodes.map(n => n.type),
          ['Image', 'BT.group'],
          cmd
        );
        const buttons = message.nodes[1].value.flatMap(row => row.value.map(b => b.options.data));

        assert.ok(buttons.includes(button), cmd);
        for (const value of buttons)
          assert.ok(
            rules.some(rule => rule.test(value)),
            value
          );
        if (cmd === '/原神幽境危战') {
          assert.ok(urls.at(-1).pathname.endsWith('/hard_challenge'));
          assert.equal(urls.at(-1).searchParams.get('need_detail'), 'true');
        }
        if (cmd === '/崩三公告') assert.equal(urls.at(-1).searchParams.get('gids'), '1');
        if (cmd.includes('虚构叙事')) {
          assert.ok(urls.at(-1).pathname.endsWith('/challenge_story'));
          assert.equal(urls.at(-1).searchParams.get('schedule_type'), cmd.includes('上期') ? '2' : '1');
        }
      });
    }
    await t.test('兑换码只按指令前缀分游戏，参数原样传递', async () => {
      for (const [cmd, biz, code] of [
        ['/原神兑换码使用 ZZZ123', 'hk4e_cn', 'ZZZ123'],
        ['/ZZZcdk-u Foo123', 'nap_cn', 'Foo123'],
        ['/崩铁兑换码使用 AbcZzz', 'hkrpg_cn', 'AbcZzz']
      ]) {
        await dispatch(cmd);
        assert.equal(urls.at(-1).searchParams.get('game_biz'), biz);
        assert.equal(urls.at(-1).searchParams.get('cdkey'), code);
      }
    });
    await t.test('公告越界时提供可用的列表入口', async () => {
      const m = await dispatch('/崩三公告11');

      assert.deepEqual(
        m.nodes.map(n => n.type),
        ['Text', 'BT.group']
      );
      assert.equal(m.nodes[1].value[0].value[0].options.data, '/崩三公告');
    });
    await t.test('凭据管理仅私聊可用，状态回复不包含账号标识和凭据', async () => {
      const ck = keys.cookieByUser('test-user'),
        st = keys.stokenByUser('test-user');
      const saved = store.get(ck);
      const raw = JSON.stringify({ ltuid: 'fixture-account', ck: 'fake-secret-value', uids: { gs: ['100000001'], sr: [], zzz: [] } });
      const token = JSON.stringify({ stoken: 'fixture-token', stuid: 'fixture-account' });

      store.set(ck, raw);
      store.set(st, token);
      const before = urls.length;

      for (const cmd of [
        '/米游社我的ck',
        '/米游社检查ck',
        '/米游社删除cookie',
        '/米游社解绑CK',
        '/米游社我的stoken',
        '/米游社删除stoken',
        '/米游社绑定ck',
        '/米游社绑定stoken'
      ]) {
        const m = await dispatch(cmd);

        assert.deepEqual(
          m.nodes.map(n => n.type),
          ['Text', 'BT.group']
        );
        assert.doesNotMatch(JSON.stringify(m.nodes), /fixture-account|fake-secret|fixture-token|100000001/);
        assert.equal(store.get(ck), raw);
        assert.equal(store.get(st), token);
      }
      assert.equal(urls.length, before);
      for (const cmd of ['/米游社我的cookie', '/米游社我的stoken']) {
        const m = await dispatch(cmd, true);

        assert.doesNotMatch(JSON.stringify(m.nodes), /fixture-account|fake-secret|fixture-token|100000001/);
      }
      for (const cmd of ['/米游社解绑ck', '/米游社删除Cookie']) {
        store.set(ck, raw);
        await dispatch(cmd, true);
        assert.equal(store.has(ck), false);
        await dispatch(cmd, true);
        assert.equal(store.has(ck), false);
        assert.equal(store.get(st), token);
      }
      await dispatch('/米游社删除stoken', true);
      assert.equal(store.has(st), false);
      store.set(ck, saved);
    });
    await t.test('检查登录使用当前角色，未验证角色不发请求', async () => {
      const ck = keys.cookieByUser('test-user'),
        key = keys.uidByUserAndGame('test-user', 'gs');
      const saved = store.get(ck);

      store.set(ck, JSON.stringify({ ck: 'fake', uids: { gs: ['100000001', '100000002'], sr: [], zzz: [] } }));
      store.set(keys.deviceFp('100000002'), 'fixture');
      await dispatch('/原神绑定uid 100000002');
      await dispatch('/原神切换uid 2');
      const start = urls.length;

      await dispatch('/米游社检查ck', true);
      assert.equal(urls.length, start + 1);
      assert.equal(urls.at(-1).searchParams.get('role_id'), '100000002');
      await dispatch('/原神绑定uid 100000003');
      await dispatch('/原神切换uid 3');
      const m = await dispatch('/米游社验证cookie', true);

      assert.match(JSON.stringify(m.nodes), /不在本次登录/);
      assert.equal(urls.length, start + 1);
      store.set(key, '["100000001"]');
      store.set(ck, saved);
    });
    await t.test('JSXP 头像解码失败时与缺图渲染一致，有效图片仍展示', async () => {
      const fallback = await QRCode.toDataURL('fallback');
      const render = src =>
        renderComponentIsHtmlToBuffer(RecordFrame, {
          game: 'sr',
          title: '头像回退',
          portrait: src,
          children: React.createElement(Portrait, { src, fallback })
        });
      const empty = await render(undefined);

      assert.ok(empty.length > 1000);
      assert.ok(empty.equals(await render('data:image/png;base64,AAAA')));
      assert.ok(!empty.equals(await render(await QRCode.toDataURL('valid'))));
    });
    const { handleFrameworkAction } = await import(new URL('./framework-actions.js', import.meta.resolve('@alemonjs/qq-bot')));
    let fail = false;

    app.actions.on('media.resource.upload', ({ payload }) => {
      assert.equal(payload.params.usage, 'message');

      return [fail ? createResult(ResultCode.Fail, 'fixture', null) : createResult(ResultCode.Ok, 'fixture', { reference: 'fixture-file' })];
    });
    const lock = keys.qrLoginLock('test-user');

    store.set(lock, JSON.stringify({ device: 'fixture', ticket: 'fixture', phase: 'scanned', qrDataUrl: '' }));
    for (const [mode, command, failed, type, button] of [
      ['groupMessage', '/原神日历', false, 7, '/原神活动'],
      ['privateMessage', '/星铁练度', true, 0, '/星铁角色列表'],
      ...['groupMessage', 'privateMessage'].flatMap(mode => [false, true].map(f => [mode, '/原神体力', f, f ? 0 : 7, '/原神体力'])),
      ['groupMessage', '/米游社取消扫码', false, 0, '/米游社ck帮助'],
      ['privateMessage', '/米游社扫码状态', false, 7, '/米游社扫码状态'],
      ['privateMessage', '/米游社取消扫码', false, 0, '/米游社扫码登录'],
      ['privateMessage', '/米游社扫码状态', false, 7, '/米游社扫码登录'],
      ['privateMessage', 'https://user.mihoyo.com/?authkey=%XX', false, 0, '/米游社充值记录帮助']
    ]) {
      fail = failed;
      await app.clock.advance(1200);
      const result = await app.dispatch(events[mode]({ text: command, platform: 'qq-bot' }));
      const sends = result.actions.filter(a => a.name === 'message.send');

      assert.equal(sends.length, 1);
      const sent = [];
      const record = (_, body) => {
        sent.push(body);

        return Promise.resolve({ id: 'fixture-reply' });
      };

      await handleFrameworkAction({ groupOpenMessages: record, usersOpenMessages: record }, sends[0].request, 'test-bot');
      assert.equal(sent.length, 1);
      assert.equal(sent[0].msg_type, type, command);
      assert.equal(sent[0].markdown, undefined);
      assert.equal(sent[0].keyboard.content.rows[0].buttons[0].action.data, button, command);
      assert.ok(!JSON.stringify(sent).includes('authkey='));
    }
    assert.equal(store.has(lock), false);
  } finally {
    await app.dispose();
    globalThis.fetch = previous.fetch;
    globalThis.ioRedis = previous.redis;
    await (await picture())?.puppeteer.browser?.close();
  }
});
