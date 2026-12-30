import { Playwright } from 'jsxp';
import './close-renderer.mjs';
import { uidEval } from './uid-store.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createTestEvents } from 'alemonjs/testing';
import { createTestApp, connectQQ } from './card-app.mjs';
import React from 'react';
import { RecordFrame, Portrait } from '../lib/img/views/RecordFrame.js';
import { renderComponentIsHtmlToBuffer } from 'jsxp';
import { createResult, ResultCode } from 'alemonjs';
import QRCode from 'qrcode';
import plugin from '../lib/index.js';
import { mihoyoKeys as keys } from '../lib/model/keys.js';
import { assertCardRoute } from './card-routes.mjs';
import { weaponPage } from '../lib/img/views/WeaponCard.js';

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
    const article = {
      post: { post_id: '58957682', game_id: url.searchParams.get('gids') === '4' ? 4 : 2, subject: '测试攻略', content: '测试文章', created_at: 1770000000 },
      user: { nickname: '测试作者' }
    };
    if (url.pathname.endsWith('/searchPosts')) return Promise.resolve(Response.json({ retcode: 0, data: { posts: [article] } }));
    if (url.pathname.endsWith('/getPostFull')) return Promise.resolve(Response.json({ retcode: 0, data: { post: article } }));
    if (url.pathname.endsWith('/hard_challenge')) {
      const mode = second => ({
        has_data: true,
        best: { second, difficulty: 5 },
        challenge: [{ name: '测试首领', second, teams: [{ name: '琴', level: 80 }] }]
      });
      return Promise.resolve(Response.json({ retcode: 0, data: { data: [{ single: mode(60) }, { mp: mode(75) }] } }));
    }
    if (url.pathname.endsWith('/role_combat')) {
      const run = max_round_id => ({
        has_data: true,
        has_detail_data: true,
        stat: { max_round_id, coin_num: 100, rent_cnt: 1 },
        detail: { rounds_data: [{ round_id: 1, avatars: [] }] }
      });
      return Promise.resolve(Response.json({ retcode: 0, data: { data: [run(8), run(6)] } }));
    }
    if (url.pathname.endsWith('/spiralAbyss')) {
      const levels = [1, 2, 3].map(index => ({ index, star: 3, battles: [1, 2].map(index => ({ index, avatars: [{ level: 90 }] })) }));
      return Promise.resolve(Response.json({ retcode: 0, data: { ...data, floors: [{ index: 12, star: 9, max_star: 9, levels }] } }));
    }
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
    const renders = t.mock.method(Playwright.prototype, 'render');
    const statusText = message => {
      assert.deepEqual(
        message.nodes.map(n => n.type),
        ['Image', 'BT.group']
      );
      assert.ok(message.nodes[1].value.some(row => row.value.some(btn => btn.options.data === '/米哈游状态')));
      return renders.mock.calls
        .at(-1)
        .arguments[0].replace(/<style[^>]*>[\s\S]*?<\/style>/g, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\s+/g, ' ');
    };
    const dispatch = async (text, privateChat = false) => {
      await app.clock.advance(1200);
      const r = await app.dispatch((privateChat ? events.privateMessage : events.groupMessage)({ text }));

      assert.deepEqual(r.errors, []);
      assert.equal(r.messages.length, 1, text);

      return r.messages[0];
    };

    const confirm = async (text, privateChat = false) => {
      const first = await dispatch(text, privateChat);
      const buttons = first.nodes[1].value[0].value.map(b => b.options.data);
      assert.match(buttons[0], /^\/米游社确认 /);
      assert.match(buttons[1], /^\/米游社取消 /);
      await dispatch(buttons[0], privateChat);
      const replay = await dispatch(buttons[0], privateChat);
      assert.match(JSON.stringify(replay.nodes), /已失效/);
    };

    await t.test('资源快照与绳网月报经真实路由返回图片及按钮，资源刷新不命中旧缓存', async () => {
      const saved = new Map(store),
        before = globalThis.fetch,
        requests = [];
      try {
        const uid = '100000001';
        store.set(keys.cookieByUser('test-user'), JSON.stringify({ ck: 'fixture', ltuid: '900001', uids: { zzz: [uid], hyg: [uid], bh2: [uid] } }));
        for (const game of ['hyg', 'bh2']) store.set(keys.uidByUserAndGame('test-user', game), JSON.stringify([uid]));
        globalThis.fetch = async input => {
          const u = new URL(input);
          requests.push(u);
          const name = u.pathname;
          const data = name.endsWith('getUserGameRolesByCookie')
            ? { list: [{ game_biz: 'bh2_cn', game_uid: uid, nickname: '学园生', level: 22, region: 'gf01' }] }
            : name.endsWith('month_info')
              ? { data_month: '202612', month_data: { list: [{ data_name: '菲林', count: 0 }] } }
              : { nickname: '星球', stats: { current_ap: 9, max_ap: 120 }, stamina: 0 };
          return Response.json({ retcode: 0, data });
        };
        for (const cmd of ['/星布资源', '/星布谷地体力', '/崩坏2资源', '/绝区零绳网月报']) {
          const reply = await dispatch(cmd);
          assert.deepEqual(
            reply.nodes.map(x => x.type),
            ['Image', 'BT.group'],
            cmd
          );
        }
        assert.equal(requests.filter(r => r.pathname.endsWith('hyg/index')).length, 2);
        assert.equal(requests.at(-1).pathname, '/event/nap_ledger/month_info');
        assert.equal(requests.at(-1).searchParams.get('uid'), uid);
      } finally {
        globalThis.fetch = before;
        store.clear();
        for (const [k, v] of saved) store.set(k, v);
      }
    });
    await t.test('未定律师角色绑定、切换、战绩与解绑只访问本人角色', async () => {
      const key = keys.uidByUserAndGame('test-user', 'nxx'),
        ck = keys.cookieByUser('test-user');
      const old = store.get(ck),
        before = globalThis.fetch,
        requests = [];
      try {
        store.set(ck, JSON.stringify({ ck: 'fixture', ltuid: '1234567', uids: { nxx: ['100000001', '100000002'] } }));
        globalThis.fetch = async (input, opt) => {
          const url = new URL(input);
          requests.push(url);
          if (url.searchParams.get('game_biz') === 'nxx_cn')
            return Response.json({
              retcode: 0,
              data: { list: ['100000001', '100000002'].map(game_uid => ({ game_uid, game_biz: 'nxx_cn', nickname: '律师', level: 72, region: 'nxx_cn' })) }
            });
          return Response.json({ retcode: 0, data: { list: [{ game_id: 4, game_role_id: '100000001', data: [{ name: '活跃天数', value: 30 }] }] } });
        };
        await dispatch('/未定绑定 999999999');
        assert.equal(store.has(key), false);
        for (const cmd of ['/未定绑定 100000001', '/未定绑定 100000002', '/未定账号', '/未定切换 2', '/未定事件簿战绩']) {
          const message = await dispatch(cmd);
          assert.deepEqual(
            message.nodes.map(n => n.type),
            [/绑定|切换/.test(cmd) ? 'Text' : 'Image', 'BT.group'],
            cmd
          );
        }
        assert.equal(requests.at(-1).pathname, '/game_record/card/wapi/getGameRecordCard');
        assert.equal(requests.at(-1).searchParams.get('uid'), '1234567');
        assert.deepEqual(JSON.parse(store.get(key)), ['100000001', '100000002']);
        await confirm('/未定解绑 2');
        assert.deepEqual(JSON.parse(store.get(key)), ['100000001']);
      } finally {
        globalThis.fetch = before;
        store.set(ck, old);
        store.delete(key);
      }
    });
    await t.test('米游币只读指令不触发签到，近三月写入汇总后返回原生图片和按钮', async () => {
      const ck = keys.cookieByUser('test-user'),
        st = keys.stokenByUser('test-user');
      const saved = store.get(ck),
        before = globalThis.fetch;
      const calls = [];
      try {
        store.set(ck, JSON.stringify({ ck: 'fixture', uids: { gs: ['100000001'], sr: ['100000001'] } }));
        store.set(st, JSON.stringify({ stuid: '100', stoken: 'fake' }));
        globalThis.fetch = async (input, opts) => {
          const url = new URL(String(input));
          calls.push([url.pathname, opts?.method]);
          const month = url.searchParams.get('month');
          if (url.pathname.endsWith('getUserMissionsState')) return Response.json({ retcode: 0, data: { total_points: 120, can_get_points: 15 } });
          return Response.json({
            retcode: 0,
            data: { data_month: month, month_data: { current_primogems: 111, current_mora: 100, current_hcoin: 99, current_rails_pass: 1 } }
          });
        };
        for (const cmd of ['/米游币查询', '/米游社任务', '/米游社积分', '/原神原石统计', '/星铁星琼统计']) {
          const reply = await dispatch(cmd, true);
          assert.deepEqual(
            reply.nodes.map(n => n.type),
            ['Image', 'BT.group'],
            cmd
          );
        }
        assert.equal(calls.length, 9);
        assert.ok(calls.slice(0, 3).every(([p, m]) => p.endsWith('getUserMissionsState') && m === 'GET'));
        assert.equal([...store.keys()].filter(k => k.includes(':ledger:')).length, 6);
      } finally {
        store.set(ck, saved);
        store.delete(st);
        globalThis.fetch = before;
      }
    });
    await t.test('跨游戏便签仅读取当前账号的角色，签到读取失败不重复提交', async () => {
      const key = keys.cookieByUser('test-user');
      const saved = store.get(key);
      const before = globalThis.fetch;
      const calls = [];
      try {
        store.set(key, JSON.stringify({ ck: 'fixture', uids: { gs: ['100000001'], sr: ['100000001'], zzz: ['999999999'] } }));
        globalThis.fetch = async (input, opts) => {
          const url = new URL(String(input));
          calls.push([url.pathname, opts?.method]);
          if (url.pathname.includes('getUserGameRolesByCookie')) return Response.json({ retcode: -1 });
          return Response.json({ retcode: 0, data });
        };
        const supported = store.get(key);
        store.set(key, JSON.stringify({ ck: 'fixture', uids: { nxx: ['12345678'], hyg: ['112233'], bh2: ['12345'] } }));
        const unsupported = await dispatch('/全部体力');
        assert.match(unsupported.nodes[0].value.replace(/\s/g, ''), /总便签支持原神、星穹铁道、绝区零和崩坏3/);
        assert.doesNotMatch(JSON.stringify(unsupported.nodes), /扫码登录/);
        assert.equal(calls.length, 0);
        store.set(key, supported);
        const note = await dispatch('/米哈游便签');
        assert.deepEqual(
          note.nodes.map(n => n.type),
          ['Image', 'BT.group']
        );
        assert.equal(calls.filter(([p]) => /dailyNote|note$/i.test(p)).length, 2, JSON.stringify(calls));
        calls.length = 0;
        const sign = await dispatch('/全部签到');
        assert.deepEqual(
          sign.nodes.map(n => n.type),
          ['Image', 'BT.group']
        );
        assert.equal(calls.length, 7);
        assert.ok(calls.every(([p, m]) => p.includes('getUserGameRolesByCookie') && m === 'GET'));
      } finally {
        store.set(key, saved);
        globalThis.fetch = before;
      }
    });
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
      await confirm('/zzz删除uid1');
      await confirm('/绝区零删除uid1');
      assert.deepEqual(ids('zzz'), ['100000001']);
      await dispatch('/崩铁绑定uid 1234567890');
      assert.deepEqual(ids('sr'), ['100000001', '1234567890']);
      await confirm('/崩坏：星穹铁道删除uid2');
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
      ['/星布日历', '/星布活动1'],
      ['/崩坏2日历', '/崩坏2活动1'],
      ['/未定日历', '/未定活动1'],
      ['/崩三日历', '/崩三活动1'],
      ['/因缘精灵日历', '/因缘精灵活动1'],
      ['/崩坏学园2公告', '/崩坏2公告1'],
      ['/崩二资讯', '/崩坏2资讯1'],
      ['/崩坏2活动', '/崩坏2活动10'],
      ['/未定事件簿公告', '/未定公告1'],
      ['/未定资讯', '/未定帮助'],
      ['/未定活动', '/未定活动10'],
      ['/未定搜索文章 夏彦', '/未定文章58957682'],
      ['/未定文章58957682', '/未定公告'],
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
      ['/原神上期深渊12层', '/原神深渊本期12层'],
      ['/原神上期剧诗', '/原神剧诗'],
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
      ['/原神搜索文章 胡桃', '/原神文章58957682'],
      ['/原神文章58957682', '/原神公告'],
      ['/原神五星练度', '/原神四星练度'],
      ['/绝区零S级练度', '/绝区零A级练度'],
      ['/原神练度', '/原神角色列表'],
      ['/星铁练度', '/星铁角色列表'],
      ['/绝区零练度', '/绝区零代理人列表'],
      ['/原神幽境危战', '/原神剧诗'],
      ['/原神上期幽境合作', '/原神上期幽境单人'],
      ['/原神今日素材', '/原神明日素材'],
      ['/原神周日素材', '/原神周三素材'],
      ['/原神剧诗', '/原神深渊'],
      ['/原神札记', '/原神体力'],
      ['/星铁资讯', '/星铁资讯10'],
      ['/星铁资讯1', '/星铁资讯2']
    ]) {
      await t.test(cmd, async () => {
        const beforeRequest = urls.length;
        const message = await dispatch(cmd);

        assert.deepEqual(
          message.nodes.map(n => n.type),
          ['Image', 'BT.group'],
          cmd
        );
        const buttons = message.nodes[1].value.flatMap(row => row.value.map(b => b.options.data));

        assert.ok(buttons.includes(button), cmd);
        if (/^\/崩(?:坏(?:学园)?2|二)(公告|资讯|活动)$/.test(cmd)) assert.equal(urls[beforeRequest].searchParams.get('gids'), '3');
        if (cmd.startsWith('/未定')) {
          assert.equal(urls[beforeRequest].searchParams.get('gids'), '4');
          if (cmd === '/未定文章58957682') assert.ok(buttons.includes('https://www.miyoushe.com/wd/article/58957682'));
        }
        if (cmd === '/原神文章58957682') assert.ok(buttons.includes('https://www.miyoushe.com/ys/article/58957682'));
        for (const value of buttons) {
          if (cmd === '/未定文章58957682' && value === 'https://www.miyoushe.com/wd/article/58957682') continue;
          if (cmd === '/原神文章58957682' && value === 'https://www.miyoushe.com/ys/article/58957682') continue;
          assertCardRoute(value, cmd);
        }
        if (cmd === '/原神幽境危战') {
          const requests = urls.slice(beforeRequest).filter(u => u.pathname.endsWith('/hard_challenge'));
          assert.equal(requests.length, 1);
          assert.equal(requests[0].searchParams.get('need_detail'), 'true');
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
        const ask = await dispatch(cmd, true);
        assert.equal(store.get(ck), raw);
        const buttons = ask.nodes[1].value[0].value.map(b => b.options.data);
        await dispatch(buttons[1], true);
        await dispatch(buttons[0], true);
        assert.equal(store.get(ck), raw);
        await confirm(cmd, true);
        assert.equal(store.has(ck), false);
        await dispatch(cmd, true);
        assert.equal(store.has(ck), false);
        assert.equal(store.get(st), token);
      }
      await confirm('/米游社删除stoken', true);
      assert.equal(store.has(st), false);
      store.set(ck, saved);
    });
    await t.test('六款游戏的旧切换按钮按原 UID 生效，目标解绑后不会误切或重新绑定', async () => {
      for (const [game, prefix] of [
        ['gs', '原神'],
        ['sr', '星铁'],
        ['zzz', '绝区零'],
        ['bh3', '崩三'],
        ['bh2', '崩坏2'],
        ['hyg', '星布']
      ]) {
        const key = keys.uidByUserAndGame('test-user', game);
        const saved = store.get(key);
        const ids = ['100000011', '100000022', '100000033'];
        try {
          store.set(key, JSON.stringify(ids));
          const message = await dispatch('/' + prefix + 'uid', true);
          const targets = message.nodes[1].value.flatMap(row => row.value.map(button => button.options.data)).filter(cmd => cmd.includes('切换uid'));
          assert.deepEqual(
            targets,
            ids.slice(1).map(uid => '/' + prefix + '切换uid ' + uid)
          );
          for (const cmd of targets) assertCardRoute(cmd, prefix);
          const switched = await dispatch(targets[1], true);
          assert.deepEqual(
            switched.nodes.map(n => n.type),
            ['Text', 'BT.group'],
            prefix
          );
          assert.match(switched.nodes[0].value, /100000033/);
          await dispatch(targets[0], true);
          assert.deepEqual(JSON.parse(store.get(key)), [ids[1], ids[2], ids[0]]);
          await confirm('/' + prefix + '解绑uid 1', true);
          const after = JSON.parse(store.get(key));
          assert.deepEqual(after, [ids[2], ids[0]]);
          await dispatch(targets[0], true);
          assert.deepEqual(JSON.parse(store.get(key)), after);
        } finally {
          if (saved === undefined) store.delete(key);
          else store.set(key, saved);
        }
      }
    });
    await t.test('拒绝群聊凭据时不写入、不外发，原始参数不留在消费事件', async () => {
      const start = urls.length;
      const stored = new Map(store);
      for (const text of [
        'ltuid=123;ltoken=REDACTME',
        'ltoken_v2=REDACTME;ltuid_v2=123',
        '/崩三cookie REDACTME',
        'stoken=REDACTME',
        'https://user.mihoyo.com/?authkey=REDACTME',
        '/原神兑换码使用 REDACTME!'
      ]) {
        await app.clock.advance(1200);
        const incoming = events.groupMessage({ text });
        const result = await app.dispatch(incoming);
        assert.deepEqual(result.errors, []);
        assert.equal(result.messages.length, 1);
        assert.doesNotMatch(JSON.stringify(result.messages[0].nodes), /REDACTME/);
        assert.doesNotMatch(incoming.MessageText, /REDACTME/);
      }
      assert.equal(urls.length, start);
      assert.deepEqual(store, stored);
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

      assert.match(statusText(m), /不在本次登录/);
      assert.equal(urls.length, start + 1);
      store.set(key, '["100000001"]');
      store.set(ck, saved);
    });
    await t.test('六款游戏登录检查保持目录顺序，星布只读基础资料，旧会话先核对角色归属', async () => {
      const cookieKey = keys.cookieByUser('test-user');
      const hygKey = keys.uidByUserAndGame('test-user', 'hyg');
      const old = store.get(cookieKey);
      try {
        store.set(cookieKey, JSON.stringify({ ck: 'fixture', uids: { hyg: ['112233'] } }));
        store.set(hygKey, '["112233"]');
        const start = urls.length;
        await dispatch('/米哈游状态');
        assert.equal(urls.length, start);
        const message = await dispatch('/米哈游状态', true);
        const text = statusText(message);
        assert.match(text, /米哈游账号状态.*Cookie.*Stoken/);
        assert.doesNotMatch(text, /sessionId|qrDevice|fixture/);
        assert.match(text, /原神.*星穹铁道.*绝区零.*崩坏3.*崩坏学园2 未选择角色.*星布谷地 UID 112233 正常/);
        assert.equal(urls.length, start + 1);
        assert.ok(urls.at(-1).pathname.endsWith('/hyg/role/basicInfo'));
        assert.equal(urls.at(-1).searchParams.get('uid'), '112233');
        store.set(cookieKey, JSON.stringify({ ck: 'fixture' }));
        assert.equal((await dispatch('/星布状态')).nodes[0].type, 'Image');
        const legacy = await dispatch('/米游社检查ck', true);
        assert.match(statusText(legacy), /请切换到当前登录账号的星布角色/);
        assert.equal(urls.length, start + 2);
        assert.equal(urls.at(-1).searchParams.get('game_biz'), 'hyg_cn');
      } finally {
        store.delete(hygKey);
        store.set(cookieKey, old);
      }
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
    const sent = [];
    let fail = false;
    let duringUpload;
    await connectQQ(
      app,
      async () => (fail ? {} : { file_info: 'fixture-file' }),
      async (_, body) => {
        sent.push(body);
        return { id: 'fixture-reply' };
      }
    );
    app.actions.on('media.resource.upload', ({ payload }) => {
      assert.equal(payload.params.usage, 'message');
      duringUpload?.();
      const resource = {
        kind: 'media-resource',
        type: 'image',
        id: 'fixture-file',
        reference: 'fixture-file',
        owner: { platform: 'qq-bot', botId: payload.target.BotId ?? payload.BotId ?? 'test-bot' },
        usage: 'message',
        target: payload.target
      };
      return [createResult(ResultCode.Ok, 'fixture', resource)];
    });
    app.actions.on('media.resource.resolve', ({ payload }) => {
      assert.equal(payload.params.usage, 'message');
      return [createResult(ResultCode.Ok, 'fixture', payload.params.image)];
    });
    const lock = keys.qrLoginLock('test-user');

    store.set(lock, JSON.stringify({ device: 'fixture', ticket: 'fixture', phase: 'scanned', qrDataUrl: '' }));
    for (const [mode, command, failed, type, button] of [
      ['groupMessage', '/原神日历', false, 7, '/原神活动'],
      ['privateMessage', '/星铁练度', true, 0, '/星铁角色列表'],
      ...['groupMessage', 'privateMessage'].flatMap(mode => [false, true].map(f => [mode, '/原神体力', f, f ? 0 : 7, '/原神体力'])),
      ['groupMessage', '/米游社取消扫码', false, 0, '/米游社ck帮助'],
      ['privateMessage', '/米游社扫码状态', false, 0, '/米游社扫码状态'],
      ['privateMessage', '/米游社取消扫码', false, 0, '/米游社扫码登录'],
      ['privateMessage', '/米游社扫码状态', false, 0, '/米游社扫码登录'],
      ['privateMessage', 'https://user.mihoyo.com/?authkey=%XX', false, 0, '/米游社充值记录帮助']
    ]) {
      fail = failed;
      await app.clock.advance(1200);
      const result = await app.dispatch(events[mode]({ text: command, platform: 'qq-bot' }));
      assert.deepEqual(result.errors, []);
      assert.equal(sent.length, 1, command);
      assert.equal(sent[0].msg_type, type, command);
      assert.equal(sent[0].markdown, undefined);
      assert.equal(sent[0].keyboard.content.rows[0].buttons[0].action.data, button, command);
      assert.ok(!JSON.stringify(sent).includes('authkey='));
      sent.length = 0;
    }
    assert.equal(store.has(lock), false);
    await t.test('旧扫码按钮不能取消新会话，上传途中切换会话不发送旧二维码', async () => {
      const previous = { device: 'PRIVATE_DEVICE', ticket: 'PRIVATE_TICKET', cancelId: '1122334455667788', qrDataUrl: await QRCode.toDataURL('local-test') };
      const fresh = { ...previous, device: 'NEW_DEVICE', cancelId: '8877665544332211' };
      store.set(lock, JSON.stringify(previous));
      const message = await dispatch('/米游社扫码状态', true);
      const commands = message.nodes[1].value.flatMap(row => row.value.map(b => b.options.data));
      const cancel = commands.find(c => c.startsWith('/米游社取消扫码'));
      assert.equal(cancel, '/米游社取消扫码 ' + previous.cancelId);
      assertCardRoute(cancel, '扫码卡片');
      assert.doesNotMatch(JSON.stringify(commands), /PRIVATE_DEVICE|PRIVATE_TICKET/);
      duringUpload = () => store.set(lock, JSON.stringify(fresh));
      await app.clock.advance(1200);
      const stale = await app.dispatch(events.privateMessage({ text: '/米游社扫码状态', platform: 'qq-bot' }));
      duringUpload = undefined;
      assert.deepEqual(stale.errors, []);
      assert.equal(stale.actions.filter(a => a.name === 'message.send').length, 0);
      const rejected = await dispatch(cancel, true);
      assert.match(JSON.stringify(rejected.nodes), /未取消其他会话/);
      assert.equal(store.get(lock), JSON.stringify(fresh));
      await dispatch('/米游社取消扫码 ' + fresh.cancelId, true);
      assert.equal(store.has(lock), false);
      // 过期提示改为文字后，仍须在发送前复核会话。
      const originalGet = globalThis.ioRedis.get;
      globalThis.ioRedis.get = async key => {
        const value = await originalGet(key);
        if (key === lock && !value) store.set(lock, JSON.stringify(fresh));
        return value;
      };
      await app.clock.advance(1200);
      const late = await app.dispatch(events.privateMessage({ text: '/米游社扫码状态', platform: 'qq-bot' }));
      globalThis.ioRedis.get = originalGet;
      assert.deepEqual(late.errors, []);
      assert.equal(late.actions.filter(a => a.name === 'message.send').length, 0);
      assert.equal(store.get(lock), JSON.stringify(fresh));
      await dispatch('/米游社取消扫码', true);
      assert.equal(store.has(lock), false);
    });
    await t.test('QQ 仅支持 Markdown 键盘时，私聊二维码只上传普通附件，按钮另发', async () => {
      duringUpload = undefined;
      fail = false;
      sent.length = 0;
      store.set(lock, JSON.stringify({ device: 'fixture', cancelId: '1122334455667788', qrDataUrl: await QRCode.toDataURL('offline') }));
      app.actions.on('media.resource.capabilities', () => [
        createResult(ResultCode.Ok, 'fixture', {
          combinations: { image: { buttonGroup: false }, text: { buttonGroup: false }, markdown: { buttonGroup: true } },
          usages: { message: { available: true, upload: true }, markdown: { available: true, upload: true, compatibleWith: ['message'] } }
        })
      ]);
      await app.clock.advance(1200);
      const result = await app.dispatch(events.privateMessage({ text: '/米游社扫码状态', platform: 'qq-bot' }));
      assert.deepEqual(result.errors, []);
      assert.deepEqual(
        sent.map(body => body.msg_type),
        [7, 2]
      );
      assert.equal(sent[0].media.file_info, 'fixture-file');
      assert.equal(sent[0].keyboard, undefined);
      assert.equal(sent[1].markdown.content.trim(), '米游社登录操作');
      assert.equal(sent[1].keyboard.content.rows[0].buttons[0].action.data, '/米游社扫码状态');
      assert.ok(!JSON.stringify(sent[1]).includes('fixture-file'));
    });
  } finally {
    await app.dispose();
    globalThis.fetch = previous.fetch;
    globalThis.ioRedis = previous.redis;
  }
});
