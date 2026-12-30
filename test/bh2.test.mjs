import './close-renderer.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createTestEvents } from 'alemonjs/testing';
import { createTestApp } from './card-app.mjs';
import plugin from '../lib/index.js';
import { bh2Command } from '../lib/constants/mihoyo.js';
import { bh2Lines, queryBh2 } from '../lib/model/mihoyo/bh2.js';
import { searchBh2 } from '../lib/model/mihoyo/bh2Catalog.js';
import { bindUserCookie, getUserUids } from '../lib/model/mihoyo/account.js';
import { assertCardRoute } from './card-routes.mjs';
import { uidEval } from './uid-store.mjs';

const role = { game_biz: 'bh2_cn', game_uid: '123456', nickname: '测试', region: 'prod_gf_cn', level: 80 };
const stats = { active_day_number: 300, post_rate: 0.235, handbook_count: 0, achievement: { gold: 1, silver: 0 }, play_time: 90000 };
test('崩坏2别名、角色图鉴和跨游戏边界', () => {
  for (const prefix of ['/崩坏学园2', '#崩坏2', '＃崩二', '！BH2', 'bh2', '¥', '￥', '#bb', '#b2']) {
    assert.equal(bh2Command.exec(prefix + '角色图鉴 琪亚娜')[1], '角色图鉴');
    assert.equal(bh2Command.exec(prefix + '账号 123456')[2], '123456');
  }
  for (const text of ['/崩坏3账号', '/崩坏星穹铁道角色', '/崩坏2签到', '/原神角色']) assert.equal(bh2Command.test(text), false);
});
test('图鉴搜索保持全局编号、别名与分页', () => {
  const list = Array.from({ length: 11 }, (_, i) => ({ name: '装备' + i, type: i ? 'weapon' : 'character', aliases: ['别名' + i] }));
  assert.deepEqual(
    searchBh2(list, '武器图鉴', '装备 第2页').rows.map(r => r.no),
    [10, 11]
  );
  assert.equal(searchBh2(list, '角色图鉴', '').rows.length, 1);
  assert.equal(searchBh2(list, '图鉴详情', '别名6').item.no, 7);
  assert.equal(searchBh2(list, '图鉴详情', '7').item.name, '装备6');
  assert.equal(searchBh2(list, '武器图鉴', '第0页').rows.length, 0);
  assert.equal(searchBh2([list[1], list[1]], '图鉴详情', '装备1').item, undefined);
});
test('仅崩坏2的账号可登录，按当前 Cookie 核验 UID 和区服，群聊私聊均渲染图片', async t => {
  const store = new Map();
  const calls = [];
  const roles = [role];
  const pets = [];
  const saved = globalThis.ioRedis;
  globalThis.ioRedis = { get: async k => store.get(k) ?? null, setex: async (k, _, v) => store.set(k, v), eval: uidEval(store) };
  t.after(() => {
    globalThis.ioRedis = saved;
  });
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url: new URL(url), options });
    return Response.json({ retcode: 0, data: String(url).includes('getUserGameRolesByCookie') ? { list: roles } : { stats, pets } });
  });
  const bound = await bindUserCookie('test-user', 'ltuid=123;ltoken=fixture;cookie_token=fixture;account_id=123;');
  assert.equal(bound.success, true, bound.message);
  assert.deepEqual(bound.uids.bh2, ['123456']);
  assert.deepEqual(await getUserUids('test-user', 'gs'), []);
  assert.ok((await queryBh2('fixture', '888888')).error);
  assert.equal(calls.length, 2);
  const result = await queryBh2('fixture', '123456');
  assert.equal(calls.at(-1).url.pathname, '/game_record/app/bh2/api/index');
  assert.equal(calls.at(-1).url.search, '?role_id=123456&server=prod_gf_cn');
  assert.equal(calls.at(-2).url.search, '?game_biz=bh2_cn');
  assert.ok(calls.at(-1).options.headers.DS);
  const lines = bh2Lines(result.role, result.data, '展柜').join('\n');
  for (const expected of ['300 天', '23.5%', '装备图鉴　0', '1 / 0 / —', '1 天 1 小时']) assert.ok(lines.includes(expected), expected);
  const app = createTestApp({ timeoutMs: 20000 });
  const events = createTestEvents();
  try {
    await app.mount(plugin, {}, 'alemonjs-mhy');
    for (const [mode, text] of [
      ['privateMessage', '/崩坏2帮助'],
      ['privateMessage', '/崩坏2版本'],
      ['groupMessage', '#BH2账户'],
      ['groupMessage', '#BH2图鉴更新'],
      ['privateMessage', '/崩坏2强制更新'],
      ['privateMessage', '/崩坏2cookie 123456 invalid'],
      ['groupMessage', '/崩坏2菜单'],
      ['groupMessage', '#BH2展柜'],
      ['groupMessage', '¥登录天数'],
      ['privateMessage', '/崩坏2绑定 234567'],
      ['privateMessage', '/崩坏2切换 234567'],
      ['privateMessage', '/崩坏2解绑 2']
    ]) {
      await app.clock.advance(1100);
      const reply = await app.dispatch(events[mode]({ text }));
      assert.deepEqual(reply.errors, []);
      assert.equal(reply.messages.length, 1, text);
      assert.deepEqual(
        reply.messages[0].nodes.map(n => n.type),
        [/解绑|绑定|切换|更新|cookie|版本/.test(text) ? 'Text' : 'Image', 'BT.group'],
        text
      );
      if (text.includes('解绑')) {
        const cmd = reply.messages[0].nodes[1].value[0].value[0].options.data;
        assert.equal((await getUserUids('test-user', 'bh2')).length, 2);
        await app.clock.advance(1100);
        await app.dispatch(events[mode]({ text: cmd }));
      }
    }
    assert.equal(calls.filter(c => c.url.pathname.endsWith('/index')).length, 3);
    assert.ok(calls.every(c => c.url.hostname.endsWith('.mihoyo.com')));
    assert.deepEqual(await getUserUids('test-user', 'bh2'), ['234567']);
    // 点击旧展柜的翻页按钮，查询仍须绑定到原角色，不能跟随新切换的默认角色。
    roles.push(...Array.from({ length: 5 }, (_, i) => ({ ...role, game_uid: String(234567 + i) })));
    pets.push(...Array.from({ length: 16 }, (_, i) => ({ pet_id: i + 1, name: '使魔' + (i + 1) })));
    const press = async text => {
      await app.clock.advance(1200);
      const reply = await app.dispatch(events.privateMessage({ text }));
      assert.deepEqual(reply.errors, []);
      const buttons = reply.messages[0].nodes[1].value.flatMap(row => row.value.map(b => b.options.data));
      for (const command of buttons) assertCardRoute(command, text);
      return buttons;
    };
    const accounts = await press('/崩坏2账号');
    const next = accounts.find(cmd => cmd.includes('第2页'));
    assert.equal(next, '/崩坏2账号 第2页');
    const remaining = await press(next);
    assert.ok(remaining.includes('/崩坏2展柜 234571'));
    const showcase = await press('/崩坏2展柜');
    const more = showcase.find(cmd => cmd.includes('第2页'));
    assert.equal(more, '/崩坏2展柜 234567 第2页');
    await press('/崩坏2绑定 123456');
    const second = await press(more);
    assert.ok(second.includes('/崩坏2展柜 234567 第1页'));
    assert.equal(calls.at(-1).url.searchParams.get('role_id'), '234567');
    assert.deepEqual(await getUserUids('test-user', 'bh2'), ['123456', '234567']);
  } finally {
    await app.dispose();
  }
});

test('兼容菜单、账户、登陆、图鉴更新等别名，不受角色前缀冲突影响', () => {
  for (const cmd of [
    '菜单',
    '使用',
    '账户',
    '登陆天数',
    '版本',
    '状态',
    '图鉴更新',
    '强制图鉴更新',
    '图鉴强制更新',
    '更新日志',
    '更新',
    '强制更新',
    'cookie',
    '删除cookie'
  ]) {
    assert.equal(bh2Command.exec('# BH2 ' + cmd)?.[1], cmd);
  }
});

test('展柜物品按类型和编号去重，兼容嵌套装备、千分比及社团', async () => {
  const { bh2Showcase } = await import('../lib/model/mihoyo/bh2.js');
  const items = bh2Showcase({
    showcase: { weapons: [{ weapon: { gameId: 42, name: '光', level: 9 } }, { id: 42, name: '光' }], pets: [{ pet_id: 42, name: '铃' }] }
  });
  assert.equal(items.length, 2);
  assert.equal(items[0].level, '9');
  assert.equal(items[1].category, '使魔');
  const lines = bh2Lines(role, { profile: { guild_name: '学园社' }, stats: { post_rate: 357, game_time: 1.5 } }, '展柜').join('\n');
  assert.match(lines, /35.7%/);
  assert.match(lines, /学园社/);
  assert.match(lines, /1.5 小时/);
});
test('图鉴命中名称和编号直接展示，未命中给出建议，详情包含成长和满级技能', async () => {
  const { bh2Detail } = await import('../lib/model/mihoyo/bh2Catalog.js');
  const entry = {
    name: '雷·光',
    type: 'weapon',
    id: 'hsod2-cn-91',
    aliases: ['极光'],
    stats: { damageBase: 1, damageMaxLv: 5, criticalRate: 0.05, hpBase: 3 },
    skills: [{ title: '光', description: '初级', maxLevelDescription: '进阶' }]
  };
  for (const arg of ['雷光', '极光', 'HSOD2-CN-91', '1']) assert.equal(searchBh2([entry], '武器图鉴', arg).item.no, 1);
  assert.equal(searchBh2([entry], '武器图鉴', '雷广').suggestions[0].no, 1);
  const lines = bh2Detail({ ...entry, no: 1 });
  for (const value of ['攻击 1 → 5', '暴击率 5%', '初级', '满级', '进阶']) assert.ok(lines.includes(value));
});

test('主人专用 Cookie 仅限主人私聊，核验 UID 后保存，删除不影响通用登录', async t => {
  const { bh2Cookie } = await import('../lib/model/mihoyo/bh2Login.js');
  const prior = globalThis.ioRedis;
  const store = new Map(),
    hashes = new Map();
  const multi = {
    hset(k, f, v) {
      hashes.set(k, new Map([[f, v]]));
      return this;
    },
    expire() {
      return this;
    },
    exec: async () => [
      [null, 1],
      [null, 1]
    ]
  };
  globalThis.ioRedis = {
    get: async k => store.get(k),
    eval: uidEval(store, hashes),
    setex: async (k, _, v) => store.set(k, v),
    multi: () => multi,
    hget: async (k, f) => hashes.get(k)?.get(f),
    del: async k => hashes.delete(k)
  };
  t.after(() => {
    globalThis.ioRedis = prior;
  });
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    requests++;
    return Response.json({ retcode: 0, data: { list: [role] } });
  });
  const app = createTestApp({ timeoutMs: 20000 });
  const events = createTestEvents();
  const send = async (mode, master, body) => {
    await app.clock.advance(1100);
    const event = events[mode]({ text: body.startsWith('/') ? body : '#BH2' + body });
    event.IsMaster = master;
    const reply = await app.dispatch(event);
    assert.deepEqual(reply.errors, []);
    assert.equal(reply.messages.length, 1);
    return reply.messages[0];
  };
  const input = ' ltuid=123;ltoken=fixture;cookie_token=fixture;account_id=123;';
  try {
    await app.mount(plugin, {}, 'alemonjs-mhy');
    await send('privateMessage', false, 'cookie 123456' + input);
    await send('groupMessage', true, 'cookie 123456' + input);
    assert.equal(requests, 0);
    await send('privateMessage', true, 'cookie 999999' + input);
    assert.equal(hashes.size, 0);
    await send('privateMessage', true, 'cookie 123456' + input);
    assert.equal(requests, 2);
    assert.ok(await bh2Cookie('test-user', '123456', true));
    assert.equal(await bh2Cookie('test-user', '123456', false), undefined);
    assert.equal(await bh2Cookie('another', '123456', true), undefined);
    assert.equal(await bh2Cookie('test-user', '999999', true), undefined);
    const ask = await send('privateMessage', true, '删除cookie');
    assert.ok(hashes.size);
    await send('privateMessage', true, ask.nodes[1].value[0].value[0].options.data);
    assert.equal(hashes.size, 0);
  } finally {
    await app.dispose();
  }
});

test.after(() => globalThis.__config?.dispose?.());
