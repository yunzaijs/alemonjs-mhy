// 在两个仓库均构建后执行。将同一进程内的插件和宿主绑定到当前工作区。
import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createTestApp, createTestEvents } from 'alemonjs/testing';
import { picture } from 'jsxp';
import mhy from '../lib/index.js';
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
    '原神幽境危战使用率',
    '胡桃排名',
    '星铁遗器列表',
    '喵喵安装素材',
    '星铁抽卡记录',
    '喵喵天空之翼武器图鉴'
  ]
];
test('个人查询与社区指令分别只有一个处理器', () => {
  const routes = [official, community].flatMap((router, owner) => router.current[0].children.map(r => ({ owner, rule: r.regular })));
  for (const [owner, commands] of owners.entries())
    for (const command of commands)
      for (const prefix of '/#＃!！') {
        const text = prefix + command;
        assert.deepEqual(
          routes.filter(r => r.rule.test(text)).map(r => r.owner),
          [owner],
          text
        );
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
    await (await picture())?.puppeteer.browser?.close();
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
    await (await picture())?.puppeteer.browser?.close();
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
      }
    } finally {
      await app.dispose();
    }
  }
});
