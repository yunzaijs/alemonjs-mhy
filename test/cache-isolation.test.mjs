import assert from 'node:assert/strict';
import test from 'node:test';
import { queryMihoyoApi } from '../lib/model/mihoyo/query.js';
import { mihoyoKeys as keys } from '../lib/model/keys.js';
import { uidEval } from './uid-store.mjs';
import { addUserUid, removeUserUid, switchUserUid, getUserUids, removeSelectedUid } from '../lib/model/mihoyo/account.js';

test('UID 并发追加、删除与切换保持一致，旧编号不能误删', async t => {
  const old = globalThis.ioRedis;
  t.after(() => {
    globalThis.ioRedis = old;
  });
  const map = new Map();
  globalThis.ioRedis = { get: async k => map.get(k) ?? null, eval: uidEval(map) };
  const ids = Array.from({ length: 12 }, (_, i) => String(100000001 + i));
  await Promise.all(ids.map(uid => addUserUid('u', 'gs', uid)));
  const snapshot = await getUserUids('u', 'gs');
  assert.deepEqual(new Set(snapshot), new Set(ids));
  await switchUserUid('u', 'gs', snapshot[1]);
  assert.equal(await removeSelectedUid('u', 'gs', snapshot, 1), false);
  await Promise.all([removeUserUid('u', 'gs', snapshot[2]), switchUserUid('u', 'gs', snapshot[2])]);
  const current = await getUserUids('u', 'gs');
  assert.equal(current.includes(snapshot[2]), false);
  assert.equal(current.length, 11);
});

test('缓存区分七圣、深渊期数、请求体、调用者、登录会话及凭据', async t => {
  const previous = [globalThis.ioRedis, globalThis.fetch];
  t.after(() => {
    [globalThis.ioRedis, globalThis.fetch] = previous;
  });
  const uid = '100000001';
  const map = new Map([
    [keys.deviceFp(uid), 'fixture'],
    [keys.queryCache('gs', uid, 'gcgCardList'), JSON.stringify({ retcode: 0, data: { value: -1 } })]
  ]);
  for (const user of ['u', 'v']) {
    map.set(keys.cookieByUser(user), JSON.stringify({ ck: 'test-cookie', sessionId: 's1' }));
    map.set(keys.uidByUserAndGame(user, 'gs'), JSON.stringify([uid]));
  }
  globalThis.ioRedis = {
    get: async k => map.get(k) ?? null,
    setex: async (k, ttl, v) => {
      assert.equal(ttl, 300);
      map.set(k, v);
    }
  };
  let calls = 0;
  globalThis.fetch = async () => Response.json({ retcode: 0, data: { value: ++calls } });
  const query = async (params = {}) => (await queryMihoyoApi({ userId: 'u', game: 'gs', api: 'gcgCardList', ...params })).data.value;
  const cards = avatar => ({ query: { need_avatar: String(avatar), need_action: String(!avatar), need_map: 'false' } });
  assert.equal(await query(cards(true)), 1);
  assert.equal(await query(cards(false)), 2);
  assert.equal(await query(cards(false)), 2);
  assert.equal(await query(cards(true)), 1);
  assert.equal(await query({ ...cards(true), userId: 'v' }), 3);
  map.set(keys.cookieByUser('u'), JSON.stringify({ ck: 'test-cookie', sessionId: 's2' }));
  assert.equal(await query(cards(true)), 4);
  map.set(keys.cookieByUser('u'), JSON.stringify({ ck: 'rotated-cookie', sessionId: 's2' }));
  assert.equal(await query(cards(true)), 5);
  assert.equal(await query({ ...cards(true), cached: false }), 6);
  assert.equal(await query(cards(true)), 5);
  assert.equal(await query({ api: 'spiralAbyss', query: { schedule_type: 1 } }), 7);
  assert.equal(await query({ api: 'spiralAbyss', query: { schedule_type: 2 } }), 8);
  assert.equal(await query({ api: 'character', body: { character_ids: [1] } }), 9);
  assert.equal(await query({ api: 'character', body: { character_ids: [2] } }), 10);
  assert.doesNotMatch([...map.keys()].join(' '), /test-cookie|rotated-cookie/);
});
