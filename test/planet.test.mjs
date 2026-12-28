import test from 'node:test';
import assert from 'node:assert/strict';
import { extractGameUids } from '../lib/model/mihoyo/cookie.js';
import { queryPlanet, normalizePlanet } from '../lib/model/mihoyo/planet.js';
test('星布谷地角色识别、分类进度和居邻降级', () => {
  assert.deepEqual(extractGameUids([{ game_biz: 'hyg_cn', game_uid: 123456 }]).hyg, ['123456']);
  const p = normalizePlanet(
    '123456',
    { basic_info: { planet_tree_level: '8' } },
    {
      achievement: { most_recent_score: 123 },
      npc_list: [{ name: '伙伴' }],
      codex: { total_progress: { cur: 1, total: 4 }, list: { 3: { cur: 0, total: 2 } } }
    }
  );
  assert.equal(p.percent, 25);
  assert.equal(p.tree, 8);
  assert.equal(p.house, 123);
  assert.deepEqual(p.items, [{ name: '菜肴', current: 0, total: 2 }]);
  assert.equal(p.neighbors[0].name, '伙伴');
  assert.equal(normalizePlanet('1', {}, { codex: { total_progress: { percent: '12.3' } } }).percent, 12.3);
});
test('星布会话隔离、角色归属、并发合并、刷新与登录失效', async t => {
  const old = globalThis.ioRedis,
    fetch = globalThis.fetch;
  t.after(() => {
    globalThis.ioRedis = old;
    globalThis.fetch = fetch;
  });
  let calls = 0,
    sessionId = 'a',
    code = 0;
  globalThis.ioRedis = {
    get: async key => (key.includes(':cookie:') ? JSON.stringify({ ck: 'demo', sessionId, uids: { hyg: sessionId === 'c' ? [] : ['123456'] } }) : '["123456"]')
  };
  globalThis.fetch = async url => {
    calls++;
    if (url.includes('getUserGameRoles')) return Response.json({ retcode: 0, data: { list: [{ game_uid: '88888' }] } });
    if (url.includes('npc/basic')) throw new Error();
    return Response.json({ retcode: code, data: { nickname: '玩家', npc_list: [{ name: '伙伴' }] } });
  };
  const [first] = await Promise.all([queryPlanet('one'), queryPlanet('one')]);
  assert.equal(first.data.neighbors[0].name, '伙伴');
  await queryPlanet('one');
  assert.equal(calls, 3);
  await queryPlanet('one', true);
  assert.equal(calls, 6);
  sessionId = 'b';
  code = -100;
  assert.match((await queryPlanet('one')).error, /登录/);
  assert.equal(calls, 9);
  sessionId = 'c';
  assert.match((await queryPlanet('one')).error, /切换/);
  assert.equal(calls, 10);
});

test('手动、扫码与 Stoken 同步使用同一份六游戏目录，不改变用户首选 UID', async t => {
  const { games, accountRoleLines } = await import('../lib/constants/gameDirectory.js');
  const { syncAccountUids, getUserUids } = await import('../lib/model/mihoyo/account.js');
  const { uidEval } = await import('./uid-store.mjs');
  const old = globalThis.ioRedis,
    store = new Map();
  t.after(() => {
    globalThis.ioRedis = old;
  });
  globalThis.ioRedis = { eval: uidEval(store), get: key => Promise.resolve(store.get(key) ?? null) };
  assert.deepEqual(
    games.map(g => g.id),
    ['gs', 'sr', 'zzz', 'bh3', 'bh2', 'hyg']
  );
  const snapshot = Object.fromEntries(games.map(({ id }, i) => [id, [String(100000001 + i)]]));
  await syncAccountUids('user', snapshot);
  await syncAccountUids('user', { ...snapshot, hyg: ['100000007', '100000006'] });
  for (const { id } of games) assert.deepEqual(await getUserUids('user', id), id === 'hyg' ? ['100000006', '100000007'] : snapshot[id]);
  assert.deepEqual(
    accountRoleLines(snapshot),
    games.map(({ name }, i) => name + ' · ' + (100000001 + i))
  );
  assert.deepEqual(accountRoleLines({ gs: [], sr: [], zzz: [], hyg: ['123456'] }), ['星布谷地 · 123456']);
});
