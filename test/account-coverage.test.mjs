import test from 'node:test';
import assert from 'node:assert/strict';
import { checkCurrentRoles, sessionRoles } from '../lib/model/mihoyo/account.js';
import { accountRoleLines } from '../lib/constants/gameDirectory.js';
import { mihoyoConstants } from '../lib/constants/mihoyo.js';

test('未定登录快照只读核验，区分角色存在、缺失和接口失败', async t => {
  const old = globalThis.ioRedis;
  t.after(() => {
    globalThis.ioRedis = old;
  });
  const role = { game_uid: '12345678', region: 'prod_gf_cn', game_biz: 'nxx_cn', nickname: '律师' };
  const snapshot = sessionRoles([role]);
  assert.deepEqual(accountRoleLines(snapshot.uids), ['未定事件簿 · 12345678']);
  assert.equal(mihoyoConstants.games.nxx.name, '未定事件簿');
  globalThis.ioRedis = { get: async key => (key.includes(':cookie:') ? JSON.stringify({ ck: 'fixture', ...snapshot }) : null) };
  let list = [role];
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (input, opt) => {
    requests.push([new URL(input).searchParams.get('game_biz'), opt.method]);
    return Response.json({ retcode: 0, data: { list } });
  });
  const check = async () => (await checkCurrentRoles('fixture')).checks.find(x => x.game === 'nxx');
  assert.equal((await check()).bound, true);
  list = [];
  assert.equal((await check()).bound, false);
  list = null;
  const failure = await check();
  assert.equal(failure.bound, undefined);
  assert.match(failure.message, /查询失败/);
  assert.deepEqual(requests, Array(3).fill(['nxx_cn', 'GET']));
});

test('律师战绩按游戏、区服和 UID 匹配，保留零值，隐藏和无卡均不补数字', async t => {
  const { lawyerRecord } = await import('../lib/model/mihoyo/nxx.js');
  const card = { game_id: 4, game_role_id: '112233', region: 'cn', data: [{ name: '成就', value: 0 }] };
  const list = [
    { ...card, game_id: 3 },
    { ...card, region: 'os' },
    { ...card, game_role_id: '222222' }
  ];
  t.mock.method(globalThis, 'fetch', async () => Response.json({ retcode: 0, data: { list } }));
  const load = () => lawyerRecord('fixture', '12345', '112233', 'cn');
  assert.deepEqual((await load()).items, []);
  list.push(card);
  assert.deepEqual((await load()).items, [['成就', '0']]);
  card.is_public = false;
  assert.match((await load()).notice, /未公开/);
});
