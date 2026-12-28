// 在两个仓库均构建后执行。将同一进程内的插件和宿主绑定到当前工作区。
import { closeRenderer } from './close-renderer.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createTestApp, createTestEvents } from 'alemonjs/testing';
import { picture } from 'jsxp';
import { createResult, ResultCode } from 'alemonjs';
import mhy, { prepareMihoyoIcons, sendMihoyoCard } from '../lib/index.js';
import official from '../lib/response/router.js';

const root = pathToFileURL(resolve(process.env.MIAO_DIR ?? '../alemonjs-miao', 'lib') + '/');
const dependencies = new Map([
  ['alemonjs-mhy', new URL('../lib/index.js', import.meta.url).href],
  ...['alemonjs', 'react', 'jsxp', '@alemonjs/db'].map(name => [name, import.meta.resolve(name)])
]);
const hooks = registerHooks({
  resolve(name, context, next) {
    const url = dependencies.get(name);
    return url && context.parentURL?.startsWith(root.href) ? { url, shortCircuit: true } : next(name, context);
  }
});
const { default: miao } = await import(new URL('index.js', root));
const { default: community } = await import(new URL('router.js', root));
const owners = [
  [
    '星布名片',
    '星布居邻',
    '星布谷地绑定uid 123456',
    '星布图鉴进度',
    '星布公告1',
    '因缘精灵活动',
    '星布帮助',
    '原神卡片',
    '原神角色',
    '原神角色卡片',
    '原神角色列表2',
    '原神明日天赋',
    '星铁日历',
    '绝区零活动日历',
    '原神幽境危战',
    '原神今日素材',
    '原神成就',
    '原神生日',
    '原神周日素材',
    '原神练度',
    '星铁角色统计',
    '原神深渊',
    '原神剧诗',
    '原神圣牌',
    '星铁上期混沌回忆',
    '原神五星武器2',
    '绝区零面板',
    '绝区零代理人列表',
    '星铁角色列表',
    '星铁练度',
    '绝区零练度'
  ],
  [
    '星布喵喵帮助',
    '星布成长记录',
    '星布保存快照',
    '星布房屋排名',
    '星布谷地周报',
    '喵喵帮助',
    '喵喵面板帮助',
    '喵喵社区帮助',
    '喵喵资料帮助',
    '喵喵管理帮助',
    '喵喵完整帮助',
    '喵喵面板',
    '原神面板',
    '星铁面板',
    '原神更新面板',
    '胡桃面板',
    '原神胡桃圣遗物',
    '希儿遗器',
    '喵喵老婆',
    '希儿行迹',
    '胡桃素材',
    '原神胡桃天赋',
    '原神深渊使用率',
    '喵喵深渊使用率 第2页',
    '原神角色持有率 第2页',
    '喵喵四星武器复刻统计',
    '胡桃复刻统计',
    '原神幽境危战使用率',
    '胡桃排名',
    '星铁遗器列表',
    '喵喵安装素材',
    '原神胡桃素材',
    '原神胡桃天赋',
    '万叶天赋',
    '星铁希儿行迹',
    '星铁希儿素材',
    '原神刷圣遗物',
    '原神材料反查 摩拉',
    '原神生日查询 胡桃',
    '原神成就缺项',
    '星铁敌人图鉴',
    '原神抽卡记录',
    '原神抽卡统计',
    '星铁抽卡记录',
    '喵喵天空之翼武器图鉴'
  ]
];
test('个人查询与社区指令分别只有一个处理器', () => {
  assert.equal(typeof prepareMihoyoIcons, 'function');
  assert.equal(typeof sendMihoyoCard, 'function');
  const routes = [official, community].flatMap((router, owner) => router.current[0].children.map(r => ({ owner, rule: r.regular })));
  const matched = text => routes.filter(r => r.rule.test(text)).map(r => r.owner);
  for (const command of ['/米游社充值记录', '/米游社充值记录帮助', '/米游社更新充值记录']) assert.deepEqual(matched(command), [0], command);
  assert.deepEqual(matched('https://user.mihoyo.com/?authkey=test'), [0]);
  assert.deepEqual(matched('https://webstatic.mihoyo.com/hk4e/event/e20190909gacha/index.html?authkey=test'), [1]);
  for (const [owner, commands] of owners.entries())
    for (const command of commands)
      for (const prefix of '/#＃!！') {
        const text = prefix + command;
        assert.deepEqual(matched(text), [owner], text);
      }
});
test('星布个人记录、快照、群排行与撤回', async t => {
  const redis = globalThis.ioRedis,
    fetch = globalThis.fetch;
  const app = createTestApp(),
    events = createTestEvents();
  const history = [],
    board = {};
  globalThis.ioRedis = {
    get: async key => (key.includes(':cookie:') ? JSON.stringify({ ck: 'demo', uids: { hyg: ['123456'] } }) : key.endsWith(':hyg') ? '["123456"]' : null),
    multi() {
      return this;
    },
    lpush(key, v) {
      history.unshift(v);
      return this;
    },
    ltrim() {
      return this;
    },
    expire() {
      return this;
    },
    exec: async () => [[null, 1]],
    lrange: async () => history,
    hset(key, id, v) {
      board[id] = v;
      return this;
    },
    hgetall: async () => board,
    hdel: async (key, id) => delete board[id]
  };
  globalThis.fetch = async url =>
    Response.json({
      retcode: 0,
      data: url.includes('basicInfo')
        ? { nickname: '云朵', planet_tree_level: 8 }
        : url.includes('npc/basic')
          ? { nap_list: [{ name: '绵朵莉', favor: 6 }] }
          : { house_score: 120, codex: { total_progress: { cur: 3, total: 6 }, list: { 1: { cur: 3, total: 6 } } } }
    });
  t.after(async () => {
    globalThis.ioRedis = redis;
    globalThis.fetch = fetch;
    await app.dispose();
    await closeRenderer(await picture());
  });
  await app.mount(mhy, {}, 'alemonjs-mhy');
  await app.mount(miao, {}, 'alemonjs-miao');
  for (const cmd of ['名片', '居邻', '图鉴进度', '保存快照', '成长记录', '成长对比', '提交排名', '房屋排名', '退出排名']) {
    await app.clock.advance(1500);
    const result = await app.dispatch(events.groupMessage({ text: '/星布' + cmd }));
    assert.deepEqual(result.errors, [], cmd);
    assert.equal(result.messages.length, 1, cmd);
    assert.ok(
      result.messages[0].nodes.some(n => n.type === 'Image'),
      cmd
    );
    if (cmd === '保存快照') {
      assert.equal(history.length, 1);
      assert.deepEqual(board, {});
    }
    if (cmd === '房屋排名') assert.equal(JSON.parse(Object.values(board)[0]).房屋, 120);
  }
  assert.deepEqual(board, {});
});
test('私聊祈愿导入归 Miao，群聊不请求或保存授权，按钮可切到记录', async t => {
  const old = globalThis.ioRedis,
    store = new Map();
  const app = createTestApp({ timeoutMs: 20000 }),
    events = createTestEvents();
  const get = k => (k.endsWith(':gs') ? '["100000001"]' : (store.get(k) ?? null));
  globalThis.ioRedis = {
    get,
    mget: async (...keys) => keys.map(get),
    eval: async (_, n, bill, auth, _raw, _saved, data, key) => {
      assert.equal(n, 2);
      store.set(bill, data);
      if (key) store.set(auth, key);
      return 1;
    }
  };
  t.after(async () => {
    globalThis.ioRedis = old;
    await app.dispose();
  });
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    if (url.hostname === 'api-takumi-static.mihoyo.com') return Response.json({ retcode: 0, data: { list: [] } });
    calls++;
    assert.equal(url.hostname, 'public-operation-hk4e.mihoyo.com');
    const type = url.searchParams.get('gacha_type');
    return Response.json({
      retcode: 0,
      data: { list: [{ uid: '100000001', gacha_type: type, id: '111', rank_type: '5', item_type: '角色', name: '胡桃', time: '2026-01-01' }] }
    });
  });
  await app.mount(mhy, {}, 'alemonjs-mhy');
  await app.mount(miao, {}, 'alemonjs-miao');
  const text = 'https://webstatic.mihoyo.com/hk4e/event/e20190909gacha/index.html?game_biz=hk4e_cn&authkey=PRIVATE_EXAMPLE';
  for (const [event, count] of [
    [events.groupMessage({ text }), 0],
    [events.privateMessage({ text }), 4],
    [events.privateMessage({ text: '/原神抽卡记录' }), 5]
  ]) {
    await app.clock.advance(1500);
    const result = await app.dispatch(event);
    assert.deepEqual(result.errors, []);
    assert.equal(result.messages.length, 1);
    assert.doesNotMatch(event.MessageText, /PRIVATE_EXAMPLE/);
    const nodes = result.messages[0].nodes;
    assert.deepEqual(
      nodes.map(n => n.type),
      [count ? 'Image' : 'Text', 'BT.group']
    );
    assert.equal(calls, count);
    if (!count) assert.equal(store.size, 0);
    if (count === 4) assert.ok(nodes[1].value.flatMap(row => row.value).some(b => b.options.data === '/原神抽卡记录'));
  }
  const { handleFrameworkAction } = await import(new URL('./framework-actions.js', import.meta.resolve('@alemonjs/qq-bot')));
  app.actions.on('media.resource.upload', () => [createResult(ResultCode.Ok, 'fixture', { reference: 'gacha-image' })]);
  await app.clock.advance(1500);
  const qq = await app.dispatch(events.privateMessage({ text: '/原神抽卡统计', platform: 'qq-bot' }));
  assert.deepEqual(qq.errors, []);
  const sends = qq.actions.filter(a => a.name === 'message.send');
  assert.equal(sends.length, 1);
  const bodies = [];
  await handleFrameworkAction(
    {
      usersOpenMessages: async (_, body) => {
        bodies.push(body);
        return { id: 'fixture' };
      }
    },
    sends[0].request,
    'test-bot'
  );
  assert.equal(bodies.length, 1);
  assert.equal(bodies[0].msg_type, 7);
  assert.equal(bodies[0].media.file_info, 'gacha-image');
  assert.equal(bodies[0].markdown, undefined);
  assert.deepEqual(
    bodies[0].keyboard.content.rows[0].buttons.map(b => b.action.data),
    ['/原神抽卡记录', '/喵喵帮助']
  );
});
test('喵喵手册的正文、说明和跨插件按钮均只有一个归属', async () => {
  const { guideContent } = await import(new URL('img/views/MiaoHelp.js', root));
  const { settingsGroups } = await import(new URL('img/views/AdminSettingsCard.js', root));
  const commands = new Set(['/喵喵排名设置', '/喵喵设置', '/喵喵系统设置', '/喵喵面板设置']);
  for (const topic of ['', '面板', '资料', '社区', '管理', '完整']) {
    const { groups, buttons } = guideContent(topic);
    for (const entry of groups.flatMap(g => g.list)) {
      if (entry.title.startsWith('/')) commands.add(entry.title);
      for (const match of entry.desc.matchAll(/\/[^，。 、]+/gu)) commands.add(match[0]);
    }
    for (const [, command] of buttons.flat()) commands.add(command);
  }
  for (const group of settingsGroups({ type: '' })) for (const [, , value] of group.items) if (value.startsWith('/')) commands.add(value);
  for (const command of commands) {
    const hits = [official, community].flatMap((router, i) => router.current[0].children.filter(r => r.regular.test(command)).map(() => i));
    assert.deepEqual(hits, [command === '/米哈游帮助' || command === '/米游社帮助' ? 0 : 1], command);
  }
});
test('QQ 私聊的喵喵分类、设置与星布帮助提供原生查询按钮', async t => {
  const { handleFrameworkAction } = await import(new URL('./framework-actions.js', import.meta.resolve('@alemonjs/qq-bot')));
  const app = createTestApp({ timeoutMs: 20000 }),
    events = createTestEvents();
  t.after(() => app.dispose());
  await app.mount(mhy, {}, 'alemonjs-mhy');
  await app.mount(miao, {}, 'alemonjs-miao');
  app.actions.on('media.resource.upload', () => [createResult(ResultCode.Ok, 'fixture', { reference: 'guide-image' })]);
  for (const text of ['/喵喵帮助', '/喵喵社区帮助', '/星布喵喵帮助', '/喵喵设置', '/喵喵排名设置', '/喵喵系统设置', '/喵喵版本']) {
    await app.clock.advance(1500);
    const result = await app.dispatch(events.privateMessage({ text, platform: 'qq-bot' }));
    assert.deepEqual(result.errors, []);
    const sends = result.actions.filter(a => a.name === 'message.send');
    assert.equal(sends.length, 1);
    const bodies = [];
    await handleFrameworkAction(
      {
        usersOpenMessages: async (_, body) => {
          bodies.push(body);
          return { id: 'fixture' };
        }
      },
      sends[0].request,
      'test-bot'
    );
    assert.equal(bodies.length, 1);
    const [body] = bodies;
    assert.equal(body.msg_type, 7);
    assert.equal(body.media.file_info, 'guide-image');
    assert.equal(body.markdown, undefined);
    const groups = body.keyboard.content.rows.map(row => row.buttons.map(b => b.action.data));
    if (text === '/喵喵帮助')
      assert.deepEqual(groups, [
        ['/喵喵面板帮助', '/喵喵资料帮助', '/喵喵社区帮助', '/喵喵管理帮助'],
        ['/星布喵喵帮助', '/喵喵完整帮助', '/米哈游帮助']
      ]);
    for (const command of groups.flat()) {
      assert.doesNotMatch(command, /排名重置|排名开启|排名关闭|安装素材|提交排名/);
      assert.equal([official, community].flatMap(router => router.current[0].children).filter(r => r.regular.test(command)).length, 1, command);
    }
    if (text === '/喵喵系统设置') assert.deepEqual(groups[0].slice(0, 2), ['/米游社帮助', '/米哈游帮助']);
    if (text === '/喵喵排名设置') assert.deepEqual(groups[0], ['/喵喵社区帮助', '/喵喵设置', '/喵喵管理帮助']);
    if (text === '/喵喵社区帮助') assert.ok(groups.flat().includes('/星布喵喵帮助'));
    if (text === '/星布喵喵帮助') assert.deepEqual(groups, [['/星布成长记录', '/星布成长对比', '/星布周报', '/星布名片']]);
  }
});
test('社区数据原生按钮翻页不触发个人战绩', async t => {
  const redis = globalThis.ioRedis;
  const cache = new Map();
  globalThis.ioRedis = { get: async key => cache.get(key) ?? null, setex: async (key, ttl, data) => cache.set(key, data) };
  t.after(() => {
    globalThis.ioRedis = redis;
  });
  let hits = 0;
  const hosts = new Set();
  t.mock.method(globalThis, 'fetch', async input => {
    const host = new URL(input.url ?? input).hostname;
    hosts.add(host);
    if (host === 'api.lelaer.com') {
      hits++;
      return Response.json({ tips: '有效样本100份', has_list: Array.from({ length: 31 }, (_, i) => ({ name: '样例' + i, star: 4, use_rate: i, use: i })) });
    }
    return Response.json({ retcode: 0, data: { list: [] } });
  });
  const app = createTestApp({ timeoutMs: 15000 }),
    events = createTestEvents();
  try {
    await app.mount(mhy, {}, 'alemonjs-mhy');
    await app.mount(miao, {}, 'alemonjs-miao');
    const buttons = async text => {
      await app.clock.advance(1500);
      const result = await app.dispatch(events.groupMessage({ text }));
      assert.deepEqual(result.errors, []);
      assert.equal(result.messages.length, 1);
      const nodes = result.messages[0].nodes;
      assert.deepEqual(
        nodes.map(n => n.type),
        ['Image', 'BT.group']
      );
      return nodes[1].value.flatMap(row => row.value.map(b => b.options.data));
    };
    const first = await buttons('/喵喵深渊使用率');
    const next = first.find(cmd => cmd.endsWith('第2页'));
    assert.equal(next, '/喵喵深渊使用率 第2页');
    assert.ok((await buttons(next)).includes('/喵喵深渊使用率 第1页'));
    assert.equal(hits, 1);
    assert.ok(![...hosts].some(h => h.includes('record')));
  } finally {
    await app.dispose();
  }
});
test('展示柜与装备按钮保留指定 UID，群榜查询不提交、不取查询者展示柜', async t => {
  const redis = globalThis.ioRedis;
  const reads = [],
    writes = [],
    profiles = [];
  globalThis.ioRedis = {
    get: async key => {
      reads.push(key);
      return null;
    },
    eval: async (...args) => {
      writes.push(args);
      return 'saved';
    },
    zadd: async (...args) => writes.push(args),
    zrevrange: async key => {
      reads.push(key);
      return ['100000005', '12'];
    }
  };
  t.after(() => {
    globalThis.ioRedis = redis;
  });
  t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input.url ?? input);
    if (url.hostname === 'api.mihomo.me') {
      profiles.push(url.pathname);
      return Response.json({ player: { nickname: '开拓者' }, characters: [{ name: '希儿', id: '1102', level: 80 }] });
    }
    if (url.pathname.includes('/uid/')) {
      profiles.push(url.pathname);
      return Response.json({ playerInfo: { nickname: '旅行者' }, avatarInfoList: [{ avatarId: 10000046, propMap: { 4001: { val: 90 } } }] });
    }
    return Response.json({ retcode: 0, data: { list: [] } });
  });
  const app = createTestApp({ timeoutMs: 20000 }),
    events = createTestEvents();
  t.after(() => app.dispose());
  await app.mount(mhy, {}, 'alemonjs-mhy');
  await app.mount(miao, {}, 'alemonjs-miao');
  async function check(text) {
    await app.clock.advance(1500);
    const result = await app.dispatch(events.groupMessage({ text }));
    assert.deepEqual(result.errors, []);
    assert.equal(result.messages.length, 1);
    const nodes = result.messages[0].nodes;
    assert.deepEqual(
      nodes.map(x => x.type),
      ['Image', 'BT.group'],
      text
    );
    const buttons = nodes[1].value.flatMap(row => row.value.map(b => b.options.data));
    for (const cmd of buttons) {
      assert.doesNotMatch(cmd, /提交排名|退出排名|排名重置/);
      assert.equal([official, community].flatMap(router => router.current[0].children).filter(r => r.regular.test(cmd)).length, 1, cmd);
    }
    return buttons;
  }
  assert.ok((await check('/胡桃排名')).includes('/原神群最强胡桃'));
  await check('/希儿双暴排名');
  assert.equal(profiles.length, 0);
  assert.ok(reads.some(k => k.endsWith(':mark:10000046')));
  assert.ok(reads.some(k => k.endsWith(':crit:1102')));
  await check('/群最强胡桃');
  assert.equal(profiles.length, 1);
  assert.match(profiles[0], /100000005$/);
  for (const [game, role, gear] of [
    ['原神', '胡桃', '圣遗物'],
    ['星铁', '希儿', '遗器']
  ]) {
    const list = '/' + game + '面板 100000009',
      detail = '/' + game + role + '面板 100000009',
      art = '/' + game + gear + '列表 100000009';
    assert.ok((await check(list)).includes(detail));
    assert.ok((await check(detail)).includes(art));
    assert.ok((await check(art)).includes(list));
  }
  assert.equal(profiles.length, 7);
  for (const path of profiles.slice(1)) assert.match(path, /100000009$/);
  assert.deepEqual(writes, []);
  assert.ok(!reads.some(k => k.includes(':uid:user:')));
});
test('双插件按任意顺序挂载均只回复一次', async t => {
  const redis = globalThis.ioRedis;
  const fetch = globalThis.fetch;
  globalThis.ioRedis = { get: async () => null };
  globalThis.fetch = async () => {
    throw Error('unexpected HTTP');
  };
  t.after(async () => {
    globalThis.ioRedis = redis;
    globalThis.fetch = fetch;
    hooks.deregister();
    await closeRenderer(await picture());
  });
  const games = [
    ['alemonjs-mhy', mhy],
    ['alemonjs-miao', miao]
  ];
  for (const order of [games, [...games].reverse()]) {
    const app = createTestApp();
    const events = createTestEvents();
    try {
      for (const [name, plugin] of order) await app.mount(plugin, {}, name);
      for (const text of [
        '/星布帮助',
        '/星布喵喵帮助',
        '/米哈游帮助',
        '/喵喵帮助',
        '/喵喵面板帮助',
        '/喵喵社区帮助',
        '/喵喵资料帮助',
        '/喵喵管理帮助',
        '/喵喵完整帮助',
        '/胡桃素材',
        '/希儿素材',
        '/万叶天赋',
        '/希儿星魂',
        '/喵喵老婆',
        '/喵喵设置',
        '/喵喵更新日志',
        '/胡桃圣遗物',
        '/原神今日素材',
        '/原神练度',
        '/原神角色列表',
        '/原神面板',
        '/星铁面板',
        '/星铁混沌回忆',
        '/原神幽境危战',
        '/原神武器'
      ]) {
        await app.clock.advance(1500);
        const result = await app.dispatch(events.groupMessage({ text }));
        assert.deepEqual(result.errors, [], text);
        assert.equal(result.messages.length, 1, text);
        if ((text.includes('喵喵') && text.endsWith('帮助')) || ['/胡桃素材', '/希儿素材', '/万叶天赋', '/希儿星魂'].includes(text)) {
          const nodes = result.messages[0].nodes;
          assert.deepEqual(
            nodes.map(n => n.type),
            ['Image', 'BT.group'],
            text
          );
          const commands = nodes[1].value.flatMap(row => row.value.map(button => button.options.data));
          for (const cmd of commands)
            assert.equal([official, community].flatMap(router => router.current[0].children).filter(r => r.regular.test(cmd)).length, 1, cmd);
          if (text === '/喵喵帮助') assert.ok(commands.includes('/米哈游帮助'));
        }
      }
    } finally {
      await app.dispose();
    }
  }
});
