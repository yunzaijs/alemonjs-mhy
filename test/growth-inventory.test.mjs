import test from 'node:test';
import assert from 'node:assert/strict';
import { logger } from 'alemonjs';
import { mihoyoKeys as keys } from '../lib/model/keys.js';
import { getGsGrowthInventory } from '../lib/model/mihoyo/growthInventory.js';
import { qrCodeFetch, qrCodeQuery } from '../lib/model/mihoyo/stoken.js';

test('私聊养成仅计算当前登录角色，并拒绝错误归属、国际服及会话切换', async t => {
  const uid = '180000001',
    userId = 'user';
  const account = { ck: 'session=fixture', uids: { gs: [uid] }, sessionId: 'old' };
  const original = globalThis.ioRedis;
  globalThis.logger = logger;
  globalThis.ioRedis = {
    get: async key =>
      key === keys.cookieByUser(userId) ? JSON.stringify(account) : key === keys.uidByUserAndGame(userId, 'gs') ? JSON.stringify([uid]) : 'fixture'
  };
  t.after(() => {
    globalThis.ioRedis = original;
  });
  const calls = [];
  let has = true,
    swap = false;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push([String(url), options.body]);
    if (String(url).includes('avatarSkill'))
      return Response.json({ retcode: 0, data: { list: [1, 2, 3, 4].map(id => ({ group_id: id, max_level: id === 1 ? 1 : 10 })) } });
    if (swap) account.sessionId = 'new';
    return Response.json({
      retcode: 0,
      data: {
        has_user_info: has,
        overall_consume: [
          { name: '摩拉', lack_num: 123 },
          { name: '智识之冕', lack_num: 0 }
        ]
      }
    });
  });
  const input = { userId, uid, avatarId: 10000046, from: [70, 5, 5, 5], to: [90, 5, 8, 5] };
  for (const other of ['1800000001', '200000001']) assert.equal(await getGsGrowthInventory({ ...input, uid: other }), undefined);
  assert.equal(calls.length, 0);
  assert.deepEqual(await getGsGrowthInventory(input), { status: 'ok', rows: [{ name: '摩拉', count: 123 }] });
  assert.match(calls[1][0], /batch_compute/);
  assert.deepEqual(JSON.parse(calls[1][1]), {
    uid,
    region: 'cn_gf01',
    items: [{ avatar_id: 10000046, avatar_level_current: 70, avatar_level_target: 90, skill_list: [{ id: 3, level_current: 5, level_target: 8 }] }]
  });
  has = false;
  assert.equal((await getGsGrowthInventory(input)).status, 'unavailable');
  has = true;
  swap = true;
  assert.equal(await getGsGrowthInventory(input), undefined);
});
test('扫码兼容 URL 票据、account_id 与多凭据，拒绝缺失 mid', async t => {
  let info = { account_id: 123, mid: 'fixture' };
  t.mock.method(globalThis, 'fetch', async url =>
    Response.json({
      retcode: 0,
      data: String(url).includes('createQRLogin')
        ? { url: 'https://example.invalid/?ticket=a%2Bb&x=y' }
        : {
            status: 'Confirmed',
            user_info: info,
            tokens: [
              { name: 'stoken', token: 'legacy' },
              { name: 'stoken_v2', token: 'current' }
            ]
          }
    })
  );
  assert.equal((await qrCodeFetch('demo')).ticket, 'a+b');
  assert.deepEqual((await qrCodeQuery('demo', 'ticket')).credentials, { mid: 'fixture', stuid: '123', stoken: 'current' });
  info = { uid: 123 };
  assert.equal((await qrCodeQuery('demo', 'ticket')).credentials, undefined);
});
