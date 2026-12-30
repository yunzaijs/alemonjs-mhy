// 在两个仓库均构建后执行。将同一进程内的插件和宿主绑定到当前工作区。
import { documentedCommands, helpExamples, miaoReferences } from './help-examples.mjs';
import './close-renderer.mjs';
import assert from 'node:assert/strict';
import test, { after } from 'node:test';
// 非应用作用域内的配置读取会打开进程级文件监听，联合测试退出前释放。
after(() => globalThis.__config?.dispose?.());
import { registerHooks } from 'node:module';
import { basename, resolve } from 'node:path';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { createTestEvents } from 'alemonjs/testing';
import { createTestApp, connectQQ } from './card-app.mjs';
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
after(() => hooks.deregister());
const { default: miao } = await import(new URL('index.js', root));
const { default: community } = await import(new URL('router.js', root));
const owners = [
  [
    '米哈游便签',
    '米哈游日报',
    '全部体力',
    '全部签到',
    '原神原石统计',
    '星铁今年星琼统计',
    '原神2025年原石统计',
    '星布名片',
    '星布居邻',
    '星布谷地绑定uid 123456',
    '星布图鉴进度',
    '星布公告1',
    '未定帮助',
    '未定面板',
    '未定体力',
    '未定事件簿思绪',
    '未定事件簿公告1',
    '未定活动',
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
    '喵喵天赋分布',
    '喵喵今日天赋分布',
    '原神导出抽卡记录',
    '星铁导出抽卡记录',
    '喵喵我的今日素材',
    '喵喵我的明日素材',
    '原神出金分布',
    '原神四星分析',
    '星铁角色四星分析',
    '原神版本统计',
    '星铁4.7上半版本统计',
    '原神角色全部记录',
    '星铁光锥全部记录 第2页',
    '原神抽卡分析',
    '星铁跃迁分析',
    '绝区零调频分析',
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
  for (const command of ['/米游币查询', '/米游社任务', '/米游社积分', '/米游社充值记录', '/米游社充值记录帮助', '/米游社更新充值记录'])
    assert.deepEqual(matched(command), [0], command);
  for (const command of [
    '米哈游便签样式 精简',
    '米哈游用户概况',
    '星铁重建缓存',
    '米哈游戳一戳 原神体力',
    '米游社分区任务 原神 浏览',
    '原神多账号体力',
    '原神刷新天赋 胡桃',
    '星铁开启公告订阅',
    '原神开启月末归档',
    '原神查看活动提醒',
    '原神预览公告订阅',
    '原神查看月末归档',
    '米游社导出充值记录 2026-12'
  ])
    assert.deepEqual(matched('/' + command), [0], command);
  for (const command of [
    '喵喵原神审核投稿 胡桃',
    '喵喵原神角色图 胡桃',
    '喵喵原神查看原图 胡桃',
    '喵喵星铁模拟角色十连',
    '喵喵原神模拟武器定轨 银昼',
    '喵喵食物图鉴 甜甜花酿鸡 3',
    '喵喵家具预算 361122 2',
    '喵喵摹本预算 123456789012',
    '喵喵查看地图缓存 甜甜花',
    '喵喵养成帮助',
    '喵喵本人面板',
    '喵喵重载原神面板',
    '喵喵重载星铁面板 100000001 第2页',
    '星铁取消备份操作 0123456789ab',
    '原神取消删除胡桃面板图1 0123456789abcdef',
    '原神取消快照操作 0123456789ab',
    '原神胡桃刷新排名',
    '原神剧诗阵容分析',
    '原神抽卡导入帮助',
    '喵喵天赋分布',
    '原神全量同步抽卡记录',
    '喵喵面板诊断',
    '喵喵清除星铁面板缓存',
    '原神导出抽卡记录',
    '星铁校验抽卡记录'
  ])
    assert.deepEqual(matched('/' + command), [1], command);
  assert.deepEqual(matched('https://user.mihoyo.com/?authkey=test'), [0]);
  assert.deepEqual(matched('https://webstatic.mihoyo.com/hk4e/event/e20190909gacha/index.html?authkey=test'), [1]);
  for (const [owner, commands] of owners.entries())
    for (const command of commands)
      for (const prefix of '/#＃!！') {
        const text = prefix + command;
        assert.deepEqual(matched(text), [owner], text);
      }
});
test('两项目文档与 Mhy 帮助图在联合挂载时保持指令归属', () => {
  const routes = [official, community].flatMap((router, owner) => router.current[0].children.map(r => ({ owner, rule: r.regular })));
  const check = (cmd, owner) =>
    assert.deepEqual(
      routes.filter(r => r.rule.test(cmd)).map(r => r.owner),
      [owner],
      cmd
    );
  for (const { page, commands } of helpExamples()) {
    check(page, 0);
    for (const cmd of commands) check(cmd, 0);
  }
  for (const file of ['README.md', 'README_COMMAND.md']) {
    for (const cmd of documentedCommands(new URL('../' + file, import.meta.url))) check(cmd, miaoReferences.has(cmd) ? 1 : 0);
  }
  const references = new Set([
    '/原神绑定uid 100000001',
    '/星铁绑定uid 100000001',
    '/米哈游帮助',
    '/米游社帮助',
    '/原神角色',
    '/星铁角色列表',
    '/绝区零日历',
    '/原神深渊',
    '/原神今日素材',
    '/星布名片'
  ]);
  const commands = documentedCommands(new URL('../README.md', root));
  assert.ok(commands.has('/喵喵帮助'));
  for (const cmd of commands) check(cmd, references.has(cmd) ? 0 : 1);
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
  });
  await app.mount(mhy, {}, 'alemonjs-mhy');
  await app.mount(miao, {}, 'alemonjs-miao');
  for (const cmd of ['名片', '居邻', '图鉴进度', '保存快照', '成长记录', '成长对比', '提交排名', '房屋排名', '退出排名']) {
    await app.clock.advance(1500);
    const result = await app.dispatch(events.groupMessage({ text: '/星布' + cmd }));
    assert.deepEqual(result.errors, [], cmd);
    assert.equal(result.messages.length, 1, cmd);
    const receipt = ['保存快照', '提交排名', '退出排名'].includes(cmd);
    assert.deepEqual(
      result.messages[0].nodes.map(n => n.type),
      [receipt ? 'Text' : 'Image', 'BT.group'],
      cmd
    );
    if (receipt) assert.doesNotMatch(result.messages[0].nodes[0].value, /\/星布/);
    if (cmd === '保存快照') {
      assert.equal(history.length, 1);
      assert.deepEqual(board, {});
    }
    if (cmd === '房屋排名') assert.equal(JSON.parse(Object.values(board)[0]).房屋, 120);
  }
  assert.deepEqual(board, {});
});
test('个人素材复用当前 Mhy 日程和角色列表，分页不逐角色请求', async t => {
  const { mihoyoKeys: keys } = await import('../lib/model/keys.js');
  const old = globalThis.ioRedis,
    uid = '100000001';
  const store = new Map([
    [keys.cookieByUser('test-user'), JSON.stringify({ ck: 'fixture', ltuid: '999', uids: { gs: [uid] } })],
    [keys.uidByUserAndGame('test-user', 'gs'), JSON.stringify([uid])],
    [keys.deviceFp(uid), 'fixture']
  ]);
  const app = createTestApp({ timeoutMs: 20000 }),
    events = createTestEvents();
  globalThis.ioRedis = {
    set: async (k, v) => {
      if (store.has(k)) return null;
      store.set(k, v);
      return 'OK';
    },
    get: async k => store.get(k) ?? null,
    setex: async (k, _, v) => store.set(k, v)
  };
  t.after(async () => {
    globalThis.ioRedis = old;
    await app.dispose();
  });
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async input => {
    if (String(input).includes('/character/detail'))
      return Response.json({ retcode: 0, data: { list: [{ base: { id: 1 }, skills: [6, 8, 10].map(level => ({ level, skill_type: 1 })) }] } });
    if (!String(input).includes('/character/list')) return new Response('', { status: 404 });
    calls++;
    return Response.json({
      retcode: 0,
      data: {
        list: ['胡桃', '钟离', '甘雨', '夜兰', '行秋', '香菱'].map((name, i) => ({
          name,
          level: 80,
          rarity: 5,
          id: i + 1,
          weapon: { name: '护摩之杖', level: 70 }
        }))
      }
    });
  });
  await app.mount(mhy, {}, 'alemonjs-mhy');
  await app.mount(miao, {}, 'alemonjs-miao');
  const r = await app.dispatch(events.privateMessage({ text: '/喵喵我的今日素材' }));
  assert.deepEqual(r.errors, []);
  assert.equal(calls, 1);
  assert.equal(r.messages.length, 1);
  assert.deepEqual(
    r.messages[0].nodes.map(n => n.type),
    ['Image', 'BT.group']
  );
  assert.deepEqual(r.messages[0].nodes[1].value.flatMap(row => row.value.map(b => b.options.data)).slice(0, 3), [
    '/喵喵我的今日素材',
    '/喵喵我的明日素材',
    '/原神今日素材'
  ]);
  await app.clock.advance(1500);
  const report = await app.dispatch(events.privateMessage({ text: '/喵喵天赋分布' }));
  assert.deepEqual(report.errors, []);
  assert.deepEqual(
    report.messages[0].nodes.map(n => n.type),
    ['Image', 'BT.group']
  );
  assert.equal(calls, 1);
  await app.clock.advance(1500);
  const denied = await app.dispatch(events.groupMessage({ text: '/喵喵更新本人面板' }));
  assert.match(JSON.stringify(denied.messages[0].nodes), /私聊/);
  for (const text of ['/原神202612剧诗阵容分析', '/喵喵更新本人面板', '/喵喵本人面板']) {
    await app.clock.advance(1500);
    const result = await app.dispatch(events.privateMessage({ text }));
    assert.deepEqual(result.errors, []);
    assert.deepEqual(
      result.messages[0]?.nodes.map(n => n.type),
      ['Image', 'BT.group'],
      text
    );
  }
  assert.equal(calls, 2);
  await app.clock.advance(1500);
  const again = await app.dispatch(events.privateMessage({ text: '/原神刷新天赋 胡桃' }));
  assert.match(JSON.stringify(again.messages[0].nodes), /60 秒/);
  assert.equal(calls, 2);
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
      data: {
        list: [
          { uid: '100000001', gacha_type: type, id: '111', rank_type: '5', item_type: '角色', name: '胡桃', time: '2026-01-01 00:00:00', item_id: '10000046' }
        ]
      }
    });
  });
  await app.mount(mhy, {}, 'alemonjs-mhy');
  await app.mount(miao, {}, 'alemonjs-miao');
  const text = 'https://webstatic.mihoyo.com/hk4e/event/e20190909gacha/index.html?game_biz=hk4e_cn&authkey=PRIVATE_EXAMPLE';
  for (const [event, count] of [
    [events.groupMessage({ text }), 0],
    [events.privateMessage({ text }), 4],
    [events.privateMessage({ text: '/原神抽卡记录' }), 5],
    [events.privateMessage({ text: '/原神出金分布' }), 6],
    [events.privateMessage({ text: '/原神四星分析' }), 7],
    [events.privateMessage({ text: '/原神角色全部记录' }), 8],
    [events.privateMessage({ text: '/原神版本统计' }), 12]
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
  for (const group of [true, false]) {
    await app.clock.advance(1500);
    const text = '/原神导出抽卡记录';
    const result = await app.dispatch(group ? events.groupMessage({ text }) : events.privateMessage({ text }));
    assert.deepEqual(result.errors, []);
    const nodes = result.messages[0].nodes;
    assert.equal(calls, 12);
    if (group) {
      assert.ok(!nodes.some(n => n.type === 'Attachment'));
      continue;
    }
    assert.equal(nodes[0].type, 'Attachment');
    assert.deepEqual(
      result.messages.slice(1).map(m => m.nodes.map(n => n.type)),
      [['Text', 'BT.group']]
    );
    const file = Buffer.from(nodes[0].value.slice('base64://'.length), 'base64').toString();
    assert.doesNotMatch(file, /PRIVATE_EXAMPLE|authkey/);
    assert.equal(JSON.parse(file).hk4e[0].list.length, 4);
  }
  const bodies = [],
    uploads = [];
  await connectQQ(
    app,
    async (_, payload) => {
      uploads.push(payload);
      return { file_info: payload.file_type === 4 ? 'gacha-archive' : 'gacha-image' };
    },
    async (_, body) => {
      bodies.push(body);
      return { id: 'fixture' };
    }
  );
  await app.clock.advance(1500);
  const qq = await app.dispatch(events.privateMessage({ text: '/原神抽卡统计', platform: 'qq-bot' }));
  assert.deepEqual(qq.errors, []);
  const sends = qq.actions.filter(a => a.name === 'message.send');
  assert.equal(sends.length, 1);
  assert.equal(bodies.length, 1);
  assert.equal(bodies[0].msg_type, 7);
  assert.equal(bodies[0].media.file_info, 'gacha-image');
  assert.equal(bodies[0].markdown, undefined);
  assert.deepEqual(
    bodies[0].keyboard.content.rows.flatMap(row => row.buttons.map(b => b.action.data)),
    ['/原神抽卡记录', '/喵喵帮助', '/原神出金分布', '/原神版本统计']
  );
  await app.clock.advance(1500);
  const exported = await app.dispatch(events.privateMessage({ text: '/原神导出抽卡记录', platform: 'qq-bot' }));
  assert.deepEqual(exported.errors, []);
  assert.equal(uploads.at(-1)?.file_type, 4);
  assert.equal(bodies.at(-2)?.media?.file_info, 'gacha-archive');
  assert.match(bodies.at(-1).content, /已提交 1 份 JSON/);
  assert.ok(bodies.at(-1).keyboard.content.rows.length);
  assert.equal(JSON.parse(Buffer.from(uploads.at(-1).file_data, 'base64').toString()).hk4e[0].list.length, 4);
});
test('喵喵手册的正文、说明和跨插件按钮均只有一个归属', async () => {
  const { guideContent } = await import(new URL('img/views/MiaoHelp.js', root));
  const { settingsGroups } = await import(new URL('img/views/AdminSettingsCard.js', root));
  const commands = new Set(['/喵喵排名设置', '/喵喵设置', '/喵喵系统设置', '/喵喵面板设置']);
  for (const topic of ['', '面板', '资料', '社区', '管理', '完整']) {
    const { groups, buttons } = guideContent(topic);
    for (const entry of groups.flatMap(g => g.list)) {
      if (entry.title.startsWith('/')) commands.add(entry.title);
      for (const match of entry.desc.matchAll(/\/米哈游戳一戳 (?:关闭|随机角色)|\/[^，。 、]+/gu)) commands.add(match[0]);
    }
    for (const [, command] of buttons.flat()) commands.add(command);
  }
  for (const group of settingsGroups({ type: '' })) for (const [, , value] of group.items) if (value.startsWith('/')) commands.add(value);
  for (const command of commands) {
    const hits = [official, community].flatMap((router, i) => router.current[0].children.filter(r => r.regular.test(command)).map(() => i));
    assert.deepEqual(hits, [command === '/米哈游帮助' || command === '/米游社帮助' || command.startsWith('/米哈游戳一戳 ') ? 0 : 1], command);
  }
});
test('圣遗物副本由 Miao 分页，Mhy 只加载当页图标，断网仍可查看', async t => {
  const { domains } = await import(new URL('model/miao/domains.js', root));
  const app = createTestApp({ timeoutMs: 20000 });
  const events = createTestEvents();
  const previous = process.env.MIAO_WIKI_DIR;
  const path = await mkdtemp(resolve(tmpdir(), 'miao-drop-'));
  process.env.MIAO_WIKI_DIR = path;
  t.after(async () => {
    if (previous === undefined) delete process.env.MIAO_WIKI_DIR;
    else process.env.MIAO_WIKI_DIR = previous;
    await rm(path, { recursive: true, force: true });
    await app.dispose();
  });
  const image = await readFile(new URL('../src/assets/img/stickers/gs.webp', import.meta.url));
  const entries = domains
    .flatMap(d => d.sets)
    .map((name, i) => ({ name, icon: 'https://act-upload.mihoyo.com/wiki-user-upload/' + basename(path) + '/' + i + '.webp' }));
  await writeFile(resolve(path, 'sets-218.json'), JSON.stringify({ time: Date.now(), value: entries }));
  const seen = new Set();
  let offline = false;
  t.mock.method(globalThis, 'fetch', async input => {
    seen.add(String(input).split('?')[0]);
    if (offline) throw Error('offline');
    return new Response(image, { headers: { 'content-type': 'image/webp' } });
  });
  await app.mount(mhy, {}, 'alemonjs-mhy');
  await app.mount(miao, {}, 'alemonjs-miao');
  for (const [index, page] of [4, 4, 1].entries()) {
    offline = index === 2;
    await app.clock.advance(1500);
    seen.clear();
    const text = '/喵喵查看副本别名 第' + page + '页';
    const result = await app.dispatch(events.groupMessage({ text }));
    assert.deepEqual(result.errors, []);
    assert.equal(result.messages.length, 1);
    const nodes = result.messages[0].nodes;
    assert.deepEqual(
      nodes.map(n => n.type),
      ['Image', 'BT.group']
    );
    const buttons = nodes[1].value.flatMap(row => row.value.map(b => b.options.data));
    assert.deepEqual(
      buttons.slice(0, 6),
      domains.slice((page - 1) * 6, page * 6).map(d => '/喵喵刷副本 ' + d.name)
    );
    for (const cmd of buttons) {
      assert.equal(community.current[0].children.filter(x => x.regular.test(cmd)).length, 1, cmd);
      assert.equal(
        official.current[0].children.some(x => x.regular.test(cmd)),
        false,
        cmd
      );
    }
    if (page === 4) assert.ok(buttons.includes('/喵喵查看副本别名 第3页'));
    if (index === 0) {
      assert.deepEqual(seen, new Set(entries.slice(36, 48).map(x => x.icon)));
    } else if (index === 1) assert.equal(seen.size, 0);
    else assert.deepEqual(seen, new Set(entries.slice(0, 12).map(x => x.icon)));
  }
});

test('未绑定时面板、备份、抽卡与提交排名统一交给 Mhy 的对应游戏账号入口', async t => {
  const { handleFrameworkAction } = await import(new URL('./framework-actions.js', import.meta.resolve('@alemonjs/qq-bot')));
  const previous = globalThis.ioRedis;
  globalThis.ioRedis = { get: async () => null };
  const app = createTestApp({ timeoutMs: 20000 });
  const events = createTestEvents();
  t.after(async () => {
    globalThis.ioRedis = previous;
    await app.dispose();
  });
  await app.mount(mhy, {}, 'alemonjs-mhy');
  await app.mount(miao, {}, 'alemonjs-miao');
  for (const [base, name] of [
    ['/原神', '胡桃'],
    ['/星铁', '希儿']
  ]) {
    for (const suffix of ['面板', '备份面板', '抽卡记录', name + '提交排名', 'uid']) {
      const group = suffix.endsWith('提交排名');
      const text = base + suffix;
      await app.clock.advance(1500);
      const input = { text, platform: 'qq-bot' };
      const result = await app.dispatch(group ? events.groupMessage(input) : events.privateMessage(input));
      assert.deepEqual(result.errors, []);
      const sends = result.actions.filter(a => a.name === 'message.send');
      assert.equal(sends.length, 1, text);
      const bodies = [];
      const record = async (_, body) => {
        bodies.push(body);
        return { id: 'fixture' };
      };
      await handleFrameworkAction({ groupOpenMessages: record, usersOpenMessages: record }, sends[0].request, 'test-bot');
      assert.equal(bodies.length, 1, text);
      const [body] = bodies;
      assert.equal(body.msg_type, 0, text);
      assert.ok(body.content.includes(base + '绑定uid <UID>'), text + ' ' + body.content);
      const commands = body.keyboard.content.rows.flatMap(row => row.buttons.map(b => b.action.data));
      if (suffix !== 'uid') assert.deepEqual(commands, ['/米游社帮助', base + 'uid', group ? '/喵喵社区帮助' : '/喵喵面板帮助'], text);
      for (const cmd of commands.concat(base + '绑定uid 100000001')) {
        const hits = [official, community].flatMap((router, i) => router.current[0].children.filter(r => r.regular.test(cmd)).map(() => i));
        assert.deepEqual(hits, [cmd.startsWith('/喵喵') ? 1 : 0], cmd);
      }
    }
  }
});

test('QQ 私聊的喵喵分类、设置与星布帮助提供原生查询按钮', async t => {
  const app = createTestApp({ timeoutMs: 20000 }),
    events = createTestEvents();
  t.after(() => app.dispose());
  await app.mount(mhy, {}, 'alemonjs-mhy');
  await app.mount(miao, {}, 'alemonjs-miao');
  const bodies = [];
  await connectQQ(
    app,
    async () => ({ file_info: 'guide-image' }),
    async (_, body) => {
      bodies.push(body);
      return { id: 'fixture' };
    }
  );
  for (const text of ['/喵喵帮助', '/喵喵面板帮助', '/喵喵社区帮助', '/星布喵喵帮助', '/喵喵设置', '/喵喵排名设置', '/喵喵系统设置', '/喵喵版本']) {
    await app.clock.advance(1500);
    const result = await app.dispatch(events.privateMessage({ text, platform: 'qq-bot' }));
    assert.deepEqual(result.errors, []);
    const sends = result.actions.filter(a => a.name === 'message.send');
    assert.equal(sends.length, 1);
    assert.equal(bodies.length, 1);
    const body = bodies.shift();
    assert.equal(body.msg_type, 7);
    assert.equal(body.media.file_info, 'guide-image');
    assert.equal(body.markdown, undefined);
    const groups = body.keyboard.content.rows.map(row => row.buttons.map(b => b.action.data));
    if (text === '/喵喵帮助')
      assert.deepEqual(groups, [
        ['/喵喵面板帮助', '/喵喵资料帮助', '/喵喵社区帮助', '/喵喵管理帮助'],
        ['/星布喵喵帮助', '/喵喵完整帮助', '/米哈游帮助']
      ]);
    for (const { buttons } of body.keyboard.content.rows) {
      const widths = buttons.map(b => Array.from(b.render_data.label).length);
      assert.ok(
        widths.every(width => width >= 1 && width <= 4),
        text
      );
      assert.ok(widths.reduce((a, b) => a + b, 0) <= 8, text);
    }
    for (const command of groups.flat()) {
      assert.doesNotMatch(command, /排名重置|排名开启|排名关闭|安装素材|提交排名/);
      assert.equal([official, community].flatMap(router => router.current[0].children).filter(r => r.regular.test(command)).length, 1, command);
    }
    if (text === '/喵喵面板帮助') assert.deepEqual(groups.flat(), ['/原神面板', '/星铁面板', '/原神抽卡统计', '/米游社帮助', '/喵喵帮助']);
    if (text === '/喵喵系统设置') assert.deepEqual(groups[0].slice(0, 2), ['/米游社帮助', '/米哈游帮助']);
    if (text === '/喵喵排名设置') assert.deepEqual(groups.flat().slice(0, 3), ['/喵喵社区帮助', '/喵喵设置', '/喵喵管理帮助']);
    if (text === '/喵喵社区帮助') assert.ok(groups.flat().includes('/星布喵喵帮助'));
    if (text === '/星布喵喵帮助') assert.deepEqual(groups.flat(), ['/星布成长记录', '/星布成长对比', '/星布周报', '/星布名片']);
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
      if (args[0] === "local a=redis.call('hget',KEYS[1],'active'); if a then return redis.call('hget',KEYS[1],'pic'..a) end return false") {
        reads.push(args[2]);
        return null;
      }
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
    const detailButtons = await check(detail);
    assert.ok(detailButtons.includes(art));
    assert.ok(detailButtons.includes('/' + game + '更新面板 100000009'));
    assert.ok((await check(art)).includes(list));
  }
  // 每个游戏的名单、详情、装备在同一个刷新周期中复用一次展示柜查询。
  assert.equal(profiles.length, 3);
  await check('/喵喵更新面板 100000009');
  await check('/星铁更新面板 100000009');
  assert.equal(profiles.length, 5);
  assert.match(profiles[1], /\/uid\//);
  assert.match(profiles[2], /\/sr_info\//);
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

test('偏好控制戳一戳与双插件挂载顺序，单次回复且不访问未选来源', async t => {
  const { mihoyoKeys: k } = await import('../lib/model/keys.js');
  const { preferenceKey } = await import('../lib/model/mihoyo/preferences.js');
  const old = globalThis.ioRedis,
    uid = '100000002',
    user = 'test-user';
  t.after(() => {
    globalThis.ioRedis = old;
  });
  const store = new Map([
    [k.cookieByUser(user), JSON.stringify({ ck: 'fake', ltuid: '2', uids: { gs: [uid] } })],
    [k.uidByUserAndGame(user, 'gs'), JSON.stringify([uid])],
    [k.deviceFp(uid), 'fake']
  ]);
  globalThis.ioRedis = { get: async key => store.get(key) ?? null, set: async (key, v) => store.set(key, v), setex: async (key, _, v) => store.set(key, v) };
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    if (String(url).includes('/dailyNote')) {
      calls.push('体力');
      return Response.json({
        retcode: 0,
        data: { current_resin: 155, max_resin: 200, finished_task_num: 2, total_task_num: 4, resin_recovery_time: 1000, expeditions: [] }
      });
    }
    if (String(url).includes('/character/list')) {
      calls.push('角色');
      return Response.json({ retcode: 0, data: { list: [{ id: 10000046, name: '胡桃', level: 90, rarity: 5 }] } });
    }
    return new Response('', { status: 404 });
  });
  for (const reverse of [false, true]) {
    const app = createTestApp({ timeoutMs: 20000 }),
      events = createTestEvents();
    try {
      const plugins = [
        [mhy, 'alemonjs-mhy'],
        [miao, 'alemonjs-miao']
      ];
      for (const [plugin, name] of reverse ? plugins.reverse() : plugins) await app.mount(plugin, {}, name);
      for (const text of ['/米哈游便签样式 精简', '/原神多账号体力', '/米哈游戳一戳 原神体力']) {
        await app.clock.advance(1600);
        const r = await app.dispatch(events.privateMessage({ text }));
        assert.deepEqual(r.errors, []);
        assert.equal(r.messages.length, 1, text);
        if (text === '/原神多账号体力') assert.equal(r.messages[0].nodes[0].type, 'Image');
      }
      for (const value of ['原神体力', '随机角色', '关闭']) {
        await app.clock.advance(1600);
        store.set(preferenceKey(user, 'poke'), value);
        calls.length = 0;
        const msg = events.groupMessage({});
        const r = await app.dispatch({ ...msg, name: 'notice.create', value: { sub_type: 'poke', target_id: msg.BotId } });
        assert.deepEqual(r.errors, []);
        assert.equal(r.messages.length, value === '关闭' ? 0 : 1, value + reverse);
        if (value !== '关闭') assert.equal(r.messages[0].nodes[0].type, 'Image');
        if (value !== '随机角色' || !reverse) assert.deepEqual(calls, value === '关闭' ? [] : [value === '原神体力' ? '体力' : '角色']);
      }
    } finally {
      await app.dispose();
    }
  }
});

test('喵喵和米游使用同一素材服务和主人权限', async t => {
  const app = createTestApp(),
    events = createTestEvents();
  t.after(() => app.dispose());
  const miaoAssets = await import(new URL('model/miao/materials.js', root));
  const { mihoyoMaterials } = await import('../lib/index.js');
  assert.equal(miaoAssets.artwork, mihoyoMaterials.artwork);
  assert.equal(miaoAssets.installMaterials, mihoyoMaterials.installMaterials);
  await app.mount(mhy, {}, 'alemonjs-mhy');
  await app.mount(miao, {}, 'alemonjs-miao');
  for (const text of ['/米游素材', '/喵喵素材', '/米游检查素材 星布谷地友邻', '/喵喵检查素材 崩坏3角色']) {
    for (const master of [false, true]) {
      await app.clock.advance(1500);
      const event = events.privateMessage({ text });
      event.IsMaster = master;
      const reply = await app.dispatch(event);
      assert.deepEqual(reply.errors, [], text);
      assert.ok(reply.messages.length, text);
      if (master && !text.includes('检查')) {
        const nodes = reply.messages.flatMap(m => m.nodes);
        assert.ok(
          nodes.some(n => n.type === 'Image'),
          text
        );
        assert.ok(JSON.stringify(nodes.filter(n => n.type !== 'Image')).includes('/米游安装素材 原神'), text);
        continue;
      }
      for (const msg of reply.messages)
        assert.deepEqual(
          msg.nodes.map(n => n.type),
          master ? ['Text', 'BT.group'] : ['Text']
        );
      const body = JSON.stringify(reply.messages.map(m => m.nodes));
      assert.ok(body.includes(master ? (text.includes('检查') ? '包' : '米游素材') : '仅机器人主人'), text + ' ' + master + ' ' + body.slice(0, 120));
    }
  }
});

test('快捷操作与图文卡片覆盖群聊权限、私聊附件回执和导入平台', async t => {
  const { payStore } = await import('./pay-store.mjs');
  const { updatePayLog } = await import('../lib/model/mihoyo/payLog.js');
  const app = createTestApp({ timeoutMs: 20000 }),
    events = createTestEvents();
  const store = new Map(),
    old = globalThis.ioRedis;
  const db = payStore(store);
  globalThis.ioRedis = {
    ...db,
    del: async k => Number(store.delete(k)),
    set: async (k, v) => store.set(k, v),
    get: async key => (key.endsWith(':public') || key.endsWith(':pending') ? JSON.stringify({ id: 'abc123abc123', type: 'png', bytes: 'aW1n' }) : db.get(key))
  };
  t.after(async () => {
    await app.dispose();
    globalThis.ioRedis = old;
  });
  t.mock.method(globalThis, 'fetch', async input =>
    Response.json({
      retcode: 0,
      data: String(input).includes('GetUserInfo') ? { uid: '123456789' } : { list: [{ id: '999999', add_num: 60, datetime: '2026-12-01 18:45:23' }] }
    })
  );
  await updatePayLog('test-user', 'mock');
  await app.mount(mhy, {}, 'alemonjs-mhy');
  await app.mount(miao, {}, 'alemonjs-miao');
  async function run(text, group = false, master = false) {
    await app.clock.advance(1500);
    const event = events[group ? 'groupMessage' : 'privateMessage']({ text });
    event.IsMaster = master;
    const reply = await app.dispatch(event);
    assert.deepEqual(reply.errors, [], text);
    const nodes = reply.messages.map(m => m.nodes);
    for (const part of nodes.flat().filter(x => x.type === 'BT.group')) {
      for (const row of part.value) {
        assert.ok(row.value.map(x => x.value).join('').length <= 8, text);
        for (const btn of row.value) {
          assert.ok(Array.from(btn.value).length <= 4);
          assert.equal([official, community].flatMap(r => r.current[0].children).filter(r => r.regular.test(btn.options.data)).length, 1, btn.options.data);
        }
      }
    }
    return nodes;
  }
  for (const text of [
    '/米哈游状态',
    '/喵喵养成帮助',
    '/原神角色养成计算',
    '/星铁角色养成计算',
    '/喵喵面板诊断',
    '/喵喵更新日志',
    ...['原神', '星铁'].flatMap(g => ['', '苹果', '安卓', '电脑'].map(p => '/' + g + '抽卡导入帮助' + p))
  ]) {
    const nodes = await run(text);
    assert.deepEqual(
      nodes.flat().map(n => n.type),
      ['Image', 'BT.group'],
      text
    );
  }
  for (const [text, master] of [
    ['/喵喵排名开启', true],
    ['/喵喵排名关闭', true],
    ['/喵喵排名重置', false]
  ]) {
    const nodes = await run(text, true, master);
    assert.deepEqual(
      nodes.flat().map(n => n.type),
      ['Text', 'BT.group'],
      text
    );
    assert.ok(nodes[0][0].value.includes(master ? '已' : '主人'));
    assert.doesNotMatch(JSON.stringify(nodes), /\/喵喵排名重置/);
  }
  const prompt = await run('/喵喵排名重置', true, true);
  assert.match(prompt[0][0].value, /60 秒/);
  const [confirm, cancel] = prompt[0][1].value[0].value.map(x => x.options.data);
  assert.match((await run(confirm, true, false))[0][0].value, /主人/);
  assert.match((await run(cancel, true, true))[0][0].value, /已取消/);
  assert.match((await run(confirm, true, true))[0][0].value, /失效/);
  for (const text of ['/米游社导出充值记录 2026-12', '/喵喵原神查看原图 胡桃']) {
    const nodes = await run(text);
    assert.deepEqual(
      nodes.map(m => m.map(n => n.type)),
      [['Attachment'], ['Text', 'BT.group']],
      text
    );
    assert.match(nodes[1][0].value, /已提交/);
  }
  const moderation = await run('/喵喵原神审核投稿 胡桃', false, true);
  assert.match(JSON.stringify(moderation), /通过投稿 胡桃 abc123abc123/);
  assert.match(JSON.stringify(moderation), /拒绝投稿 胡桃 abc123abc123/);
  let explicitFailure = false;
  const responses = [];
  await connectQQ(
    app,
    async () => {
      if (explicitFailure) return {};
      throw new Error('fixture upload rejected');
    },
    async (_, body) => {
      responses.push(body);
      return { id: 'fixture' };
    }
  );
  for (const text of ['/米游社导出充值记录 2026-12', '/喵喵原神查看原图 胡桃']) {
    await app.clock.advance(1500);
    responses.length = 0;
    const result = await app.dispatch(events.privateMessage({ text, platform: 'qq-bot' }));
    assert.deepEqual(result.errors, []);
    assert.equal(responses.length, 1, text);
    assert.match(responses[0].content, /失败|无法发送/);
    assert.doesNotMatch(responses[0].content, /已提交/);
    assert.ok(responses[0].keyboard.content.rows.length);
  }
  await app.clock.advance(1500);
  responses.length = 0;
  const uncertain = events.privateMessage({ text: '/喵喵原神审核投稿 胡桃', platform: 'qq-bot' });
  uncertain.IsMaster = true;
  assert.deepEqual((await app.dispatch(uncertain)).errors, []);
  assert.equal(responses.length, 0, '未知回执不重复发送');
  explicitFailure = true;
  await app.clock.advance(1500);
  const review = events.privateMessage({ text: '/喵喵原神审核投稿 胡桃', platform: 'qq-bot' });
  review.IsMaster = true;
  assert.deepEqual((await app.dispatch(review)).errors, []);
  assert.equal(responses.length, 1);
  assert.match(responses[0].content, /预览未送达/);
  assert.match(JSON.stringify(responses[0].keyboard), /审核投稿/);
  assert.doesNotMatch(JSON.stringify(responses[0].keyboard), /通过投稿|拒绝投稿|下架投稿/);
});

test('私聊重载翻页不重新拉取，切换 UID 后旧按钮失效，失败重试保留页码', async t => {
  const redis = globalThis.ioRedis;
  let advance = 0;
  const now = Date.now;
  t.mock.method(Date, 'now', () => now() + advance);
  let uid = '100009813',
    hits = 0;
  globalThis.ioRedis = {
    get: async key => (key.includes(':uid:user:') ? JSON.stringify([uid]) : null),
    eval: async () => null
  };
  t.after(() => {
    globalThis.ioRedis = redis;
  });
  t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input.url ?? input);
    if (url.pathname.includes('/uid/')) {
      hits++;
      if (url.pathname.includes('100009814')) return Response.json({ playerInfo: {}, avatarInfoList: [] });
      if (advance) return new Response(null, { status: 503 });
      return Response.json({
        playerInfo: { nickname: '旅行者' },
        ttl: 120,
        avatarInfoList: [46, 3, 6, 14, 15, 16, 20, 21].map(id => ({ avatarId: 10000000 + id, propMap: { 4001: { val: 90 } } }))
      });
    }
    return Response.json({});
  });
  const app = createTestApp({ timeoutMs: 20000 }),
    events = createTestEvents();
  t.after(() => app.dispose());
  await app.mount(mhy, {}, 'alemonjs-mhy');
  await app.mount(miao, {}, 'alemonjs-miao');
  async function run(text) {
    await app.clock.advance(1500);
    const result = await app.dispatch(events.privateMessage({ text }));
    assert.deepEqual(result.errors, []);
    assert.equal(result.messages.length, 1, text);
    const nodes = result.messages[0].nodes;
    return { body: nodes[0], actions: nodes[1]?.value.flatMap(row => row.value.map(b => b.options.data)) ?? [] };
  }
  assert.equal((await run('/原神面板 ' + uid)).body.type, 'Image');
  assert.equal((await run('/原神面板')).body.type, 'Image');
  const cooldown = await run('/原神更新面板');
  assert.ok(cooldown.actions.includes('/喵喵重载原神面板'));
  assert.ok(!cooldown.actions.some(c => c.includes('更新面板')));
  assert.ok(cooldown.actions.includes('/原神面板'));
  const explicit = await run('/原神更新面板 ' + uid);
  assert.ok(explicit.actions.includes('/原神面板 ' + uid));
  assert.ok(!explicit.actions.includes('/喵喵重载原神面板'));
  const before = hits;
  const next = '/喵喵重载原神面板 ' + uid + ' 第2页';
  assert.ok((await run('/喵喵重载原神面板')).actions.includes(next));
  assert.ok((await run(next)).actions.includes(next.replace('第2页', '第1页')));
  assert.equal(hits, before);
  advance = 121000;
  const fallback = await run('/原神面板');
  assert.ok(fallback.actions.includes(next));
  const afterFailure = hits;
  assert.ok(afterFailure > before);
  assert.equal((await run(next)).body.type, 'Image');
  assert.equal(hits, afterFailure);
  advance = 1900000;
  const expired = await run('/喵喵重载原神面板');
  assert.match(expired.body.value, /已过期/);
  assert.ok(expired.actions.includes('/喵喵面板帮助'));
  uid = '100009814';
  assert.match((await run(next)).body.value, /已切换/);
  assert.equal(hits, afterFailure);
  const retry = '/原神圣遗物列表 ' + uid + ' 第2页';
  assert.ok((await run(retry)).actions.includes(retry));
});

test('配图确认取消后不可重放，素材替换后拒绝删除，预览失败只重试管理页', async t => {
  const previous = globalThis.ioRedis,
    sessions = new Map();
  let id = '0123456789abcdef',
    edits = 0;
  globalThis.ioRedis = {
    hgetall: async () => ({ pic1: 'data:image/png;base64,AA==', id1: id }),
    setex: async (key, ttl, value) => sessions.set(key, value),
    eval: async (_, n, key, op) => {
      if (op === 'delete') {
        edits++;
        return '已变更';
      }
      const value = sessions.get(key);
      sessions.delete(key);
      return value;
    }
  };
  t.after(() => {
    globalThis.ioRedis = previous;
  });
  const app = createTestApp({ timeoutMs: 20000 }),
    events = createTestEvents();
  t.after(() => app.dispose());
  await app.mount(mhy, {}, 'alemonjs-mhy');
  await app.mount(miao, {}, 'alemonjs-miao');
  async function run(text) {
    await app.clock.advance(1500);
    const event = events.privateMessage({ text, platform: 'qq-bot' });
    event.IsMaster = true;
    const result = await app.dispatch(event);
    assert.deepEqual(result.errors, []);
    return result.messages[0]?.nodes;
  }
  async function ask() {
    const nodes = await run('/原神删除胡桃面板图1 ' + id);
    assert.match(nodes[0].value, /60 秒/);
    return nodes[1].value.flatMap(row => row.value.map(b => b.options.data));
  }
  const [confirm, cancel] = await ask();
  assert.match((await run(cancel))[0].value, /已取消/);
  assert.match((await run(confirm))[0].value, /已失效/);
  const [old] = await ask();
  id = 'fedcba9876543210';
  assert.match((await run(old))[0].value, /已变更/);
  assert.equal(edits, 0);
  const [fresh] = await ask();
  await run(fresh);
  await run(fresh);
  assert.equal(edits, 1);
  const replies = [];
  await connectQQ(
    app,
    async () => ({}),
    async (_, body) => {
      replies.push(body);
      return { id: 'fixture' };
    }
  );
  await run('/原神管理胡桃面板图');
  const keyboard = JSON.stringify(replies[0].keyboard);
  assert.match(keyboard, /重试/);
  assert.match(keyboard, /原神管理胡桃面板图/);
  assert.doesNotMatch(keyboard, /删除|切换/);
});

test('轻量回执与数据卡互斥，快照按钮直达指定版本，兑换码只出现一次', async t => {
  const old = globalThis.ioRedis,
    db = new Map(),
    uid = '100009711';
  globalThis.ioRedis = {
    get: async key => (key.includes(':uid:user:') ? JSON.stringify([uid]) : key.includes(':cookie:user:') ? '{"ck":"fixture"}' : (db.get(key) ?? null)),
    setex: async (key, ttl, value) => db.set(key, value),
    hdel: async () => 1,
    eval: async (_, n, key, before, next) => {
      if (key.includes(':confirm:')) {
        const value = db.get(key);
        db.delete(key);
        return value;
      }
      if ((db.get(key) ?? '') !== before) return 0;
      if (next) db.set(key, next);
      else db.delete(key);
      return 1;
    }
  };
  t.after(() => {
    globalThis.ioRedis = old;
  });
  t.mock.method(globalThis, 'fetch', async input => {
    const path = new URL(input.url ?? input).pathname;
    const data = path.includes('/uid/')
      ? {
          playerInfo: { nickname: '旅行者' },
          ttl: 120,
          avatarInfoList: [
            {
              avatarId: 10000046,
              propMap: { 4001: { val: 90 } },
              equipList: [{ itemId: 11101, weapon: { level: 80 }, flat: { itemType: 'ITEM_WEAPON', rankLevel: 1 } }]
            }
          ]
        }
      : path.includes('getUserGameRolesByCookie')
        ? { list: [{ game_uid: uid, game_biz: 'hk4e_cn', region: 'cn_gf01', nickname: '旅行者' }] }
        : path.includes('miyolive/index')
          ? { live: { title: '直播福利', code_ver: '1', remain: 0 } }
          : path.includes('refreshCode')
            ? { code_list: [{ code: 'DEMO1234' }, { code: 'DEMO1234' }, { code: 'ALT12345' }] }
            : { list: [{ post: { post: { structured_content: 'act_id=DEMO' } } }], is_sign: true, total_sign_day: 13 };
    return Response.json(path.includes('/uid/') ? data : { retcode: 0, data });
  });
  const app = createTestApp({ timeoutMs: 20000 }),
    events = createTestEvents();
  t.after(() => app.dispose());
  await app.mount(mhy, {}, 'alemonjs-mhy');
  await app.mount(miao, {}, 'alemonjs-miao');
  async function run(text, type = 'Text', group = false) {
    await app.clock.advance(1500);
    const result = await app.dispatch(events[group ? 'groupMessage' : 'privateMessage']({ text }));
    assert.deepEqual(result.errors, []);
    assert.equal(result.messages.length, 1, text);
    const nodes = result.messages[0].nodes;
    assert.deepEqual(
      nodes.map(n => n.type),
      [type, 'BT.group'],
      text
    );
    const rows = nodes[1].value;
    assert.ok(rows.length);
    return { body: nodes[0].value, commands: rows.flatMap(row => row.value.map(b => b.options.data)) };
  }
  const codes = await run('/原神兑换码');
  assert.equal(codes.body.split('DEMO1234').length, 2);
  assert.match(codes.body, /DEMO1234\nALT12345/);
  assert.match((await run('/原神签到')).body, /今日已签到/);
  assert.match((await run('/星布退出排名', 'Text', true)).body, /撤回/);
  assert.match((await run('/原神备份面板')).body, /已备份/);
  await run('/原神面板备份', 'Image');
  const saved = await run('/原神保存快照 深渊');
  assert.match(saved.body, /已保存/);
  assert.match(saved.commands[0], /^\/原神快照面板 @/);
  await run('/原神装备快照', 'Image');
  const overwrite = await run('/原神保存快照 深渊');
  assert.match((await run(overwrite.commands[0])).body, /已覆盖/);
  const remove = await run('/原神删除快照 深渊');
  assert.match((await run(remove.commands[0])).body, /已删除/);
});
