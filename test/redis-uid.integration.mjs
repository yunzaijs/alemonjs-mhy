import { updatePayLog, readPayLog } from '../lib/model/mihoyo/payLog.js';
import { pollLogin, cancelLogin } from '../lib/model/mihoyo/exposeLogin.js';
import { replaceQrSession, getQrSession } from '../lib/model/mihoyo/stoken.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import { existsSync } from 'node:fs';
import Redis from 'ioredis';
import { addUserUid, removeUserUid, switchUserUid, getUserUids, removeSelectedUid } from '../lib/model/mihoyo/account.js';
import { renewSession } from '../lib/model/mihoyo/sessionMaintenance.js';
import { queryMihoyoApi } from '../lib/model/mihoyo/query.js';
import { mihoyoKeys } from '../lib/model/keys.js';

test('两个独立 Redis 连接竞争写入同一账号', async t => {
  const dir = await mkdtemp('/tmp/mhy-uid-');
  const socket = dir + '/redis.sock';
  const child = spawn(
    process.env.REDIS_SERVER || 'redis-server',
    ['--port', '0', '--unixsocket', socket, '--unixsocketperm', '700', '--save', '', '--appendonly', 'no', '--dir', dir],
    { stdio: 'ignore' }
  );
  const previous = globalThis.ioRedis;
  const clients = [];
  t.after(async () => {
    globalThis.ioRedis = previous;
    for (const c of clients) c.disconnect();
    if (child.pid && child.exitCode === null && child.signalCode === null) {
      const exit = once(child, 'exit');
      child.kill('SIGTERM');
      await exit;
    }
    await rm(dir, { recursive: true, force: true });
  });
  await once(child, 'spawn');
  for (let i = 0; !existsSync(socket) && i < 100; i++) await wait(25);
  assert.ok(existsSync(socket));
  for (let i = 0; i < 2; i++) {
    const c = new Redis({ path: socket, retryStrategy: () => null });
    clients.push(c);
    await c.ping();
  }
  await t.test('实际 Redis 验证删除确认的时效、凭据变化、取消和重放', async () => {
    const { createTestApp } = await import('./card-app.mjs');
    const { createTestEvents } = await import('alemonjs/testing');
    const { default: plugin } = await import('../lib/index.js');
    const app = createTestApp({ timeoutMs: 15000 });
    const events = createTestEvents();
    const db = clients[0],
      key = mihoyoKeys.cookieByUser('test-user');
    globalThis.ioRedis = db;
    async function send(text, group = false) {
      await app.clock.advance(1200);
      const result = await app.dispatch(events[group ? 'groupMessage' : 'privateMessage']({ text }));
      assert.deepEqual(result.errors, []);
      return result.messages[0].nodes;
    }
    async function ask() {
      const nodes = await send('/米游社删除cookie');
      const [cmd, cancel] = nodes[1].value[0].value.map(b => b.options.data);
      assert.match(cmd, /米游社确认/);
      const [ticket] = await db.keys('data:alemonjs-mhy:confirm:*');
      assert.ok((await db.ttl(ticket)) > 0 && (await db.ttl(ticket)) <= 60);
      return { cmd, cancel, ticket };
    }
    try {
      await app.mount(plugin, {}, 'alemonjs-mhy');
      await db.set(key, '{"ck":"old"}');
      const first = await ask();
      await db.set(key, '{"ck":"new"}');
      await send(first.cmd);
      assert.equal(await db.get(key), '{"ck":"new"}');
      const second = await ask();
      await send(second.cancel);
      await send(second.cmd);
      assert.ok(await db.exists(key));
      const third = await ask();
      await send(third.cmd, true);
      assert.ok(await db.exists(key));
      await send(third.cmd);
      assert.equal(await db.exists(key), 0);
      await db.set(key, '{"ck":"new"}');
      await send(third.cmd);
      assert.ok(await db.exists(key));
      await db.del(key);
      await addUserUid('test-user', 'sr', '100000001');
      const prompt = await send('/星铁解绑uid');
      assert.match(prompt[0].value, /确认解绑星穹铁道角色/);
      const [confirmUid, cancelUid] = prompt[1].value[0].value.map(b => b.options.data);
      await send(cancelUid);
      const expired = await send(confirmUid);
      assert.equal(expired[1].value[0].value[0].options.data, '/星铁uid');
      for (let i = 2; i <= 6; i++) await addUserUid('test-user', 'sr', '10000000' + i);
      const { accountPage } = await import('../lib/response/mihoyo/cardReply.js');
      const ids = await getUserUids('test-user', 'sr');
      const page = accountPage('/星铁', ids, 2);
      assert.equal(page.summary, '当前 UID 尾号 ' + ids[0].slice(-4));
      assert.equal(page.rows[0].index, 6);
      assert.ok(ids.includes('100000001'));
    } finally {
      await app.dispose();
    }
  });
  const run = (i, op) => {
    globalThis.ioRedis = clients[i % 2];
    return op();
  };
  const key = mihoyoKeys.uidByUserAndGame('user', 'gs');
  const ids = Array.from({ length: 20 }, (_, i) => String(100000001 + i));
  await Promise.all(ids.map((uid, i) => run(i, () => addUserUid('user', 'gs', uid))));
  const list = await getUserUids('user', 'gs');
  assert.deepEqual([...list].sort(), ids);
  assert.ok((await clients[0].ttl(key)) > 89 * 86400);
  await switchUserUid('user', 'gs', list[1]);
  assert.equal(await removeSelectedUid('user', 'gs', list, 1), false);
  for (const id of list.slice(2)) {
    await Promise.all([run(0, () => removeUserUid('user', 'gs', id)), run(1, () => switchUserUid('user', 'gs', id))]);
    assert.ok(!(await getUserUids('user', 'gs')).includes(id));
  }
  await Promise.all(list.slice(0, 2).map((id, i) => run(i, () => removeUserUid('user', 'gs', id))));
  assert.equal(await clients[0].exists(key), 0);

  const qrKey = mihoyoKeys.qrLoginLock('user');
  const session = { device: 'first', cancelId: '1122334455667788', ticket: 'fixture', qrDataUrl: 'offline' };
  const scanned = { ...session, phase: 'scanned', qrDataUrl: '' };
  assert.equal(await replaceQrSession('user', null, session), true);
  await clients[0].pexpire(qrKey, 30000);
  assert.equal(await replaceQrSession('user', session, scanned), true);
  const ttl = await clients[1].pttl(qrKey);
  assert.ok(ttl > 0 && ttl <= 30000);
  const confirming = { ...scanned, phase: 'confirming' };
  const claims = await Promise.all([0, 1].map(i => run(i, () => replaceQrSession('user', scanned, confirming))));
  assert.equal(claims.filter(Boolean).length, 1);
  assert.equal(await replaceQrSession('user', confirming, null), true);
  const fresh = { ...session, device: 'second', cancelId: '8877665544332211' };
  assert.equal(await replaceQrSession('user', null, fresh), true);
  assert.equal(await replaceQrSession('user', confirming, null), false);
  assert.equal((await cancelLogin('user', session.cancelId)).status, 'stale');
  assert.deepEqual(await getQrSession('user'), fresh);
  assert.equal((await pollLogin('user', session)).status, 'cancelled');
  await clients[0].del(qrKey);
  assert.equal((await pollLogin('user', { ...fresh, expiresAt: Date.now() + 30000 })).status, 'cancelled');
  assert.equal((await pollLogin('user', { ...fresh, expiresAt: Date.now() - 1 })).status, 'expired');

  const auth = mihoyoKeys.authKeyByUser('payer');
  const gate = Promise.withResolvers();
  const started = Promise.withResolvers();
  let delay = false;
  t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    const old = url.searchParams.get('authkey') === 'first';
    if (delay && old) {
      started.resolve();
      await gate.promise;
    }
    return Response.json({ retcode: 0, data: url.pathname.endsWith('/GetUserInfo') ? { uid: old ? '100000001' : '200000002' } : { list: [] } });
  });
  assert.ok((await run(0, () => updatePayLog('payer', 'first'))).data);
  await clients[0].pexpire(auth, 30000);
  assert.ok((await run(1, () => updatePayLog('payer'))).data);
  const authTtl = await clients[0].pttl(auth);
  assert.ok(authTtl > 0 && authTtl <= 30000);
  delay = true;
  const late = run(0, () => updatePayLog('payer'));
  await started.promise;
  try {
    assert.ok((await run(1, () => updatePayLog('payer', 'second'))).data);
  } finally {
    gate.resolve();
  }
  assert.match((await late).message, /变化/);
  assert.equal(await clients[0].get(auth), 'second');
  assert.equal((await readPayLog('payer')).uid, '200000002');

  await t.test('清理本人缓存不会影响其他人、绑定或其他游戏，体力拒绝任意 UID', async child => {
    const { recordFailure, overview, resetCache, preferenceKey, pokeChoice } = await import('../lib/model/mihoyo/preferences.js');
    const db = (globalThis.ioRedis = clients[0]);
    const uid = '100000045';
    for (const id of ['a', 'b']) {
      await db.set(mihoyoKeys.cookieByUser(id), JSON.stringify({ ck: 'fixture', ltuid: '1', uids: { gs: [uid] } }));
      await db.set(mihoyoKeys.uidByUserAndGame(id, 'gs'), JSON.stringify([uid]));
    }
    await db.set(mihoyoKeys.deviceFp(uid), 'fake');
    const req = child.mock.method(globalThis, 'fetch', async () => Response.json({ retcode: 0, data: { list: [] } }));
    const get = userId => queryMihoyoApi({ userId, game: 'gs', api: 'character', body: {} });
    assert.equal((await queryMihoyoApi({ userId: 'a', game: 'gs', api: 'dailyNote', noteUid: '100000099' })).success, false);
    for (const id of ['a', 'b', 'a']) assert.ok((await get(id)).success);
    assert.equal(req.mock.callCount(), 2);
    await resetCache('a', 'gs');
    assert.equal(await db.get(preferenceKey('a', 'cache:sr')), null);
    for (const id of ['a', 'b']) assert.ok((await get(id)).success);
    assert.equal(req.mock.callCount(), 3);
    assert.equal(await pokeChoice('a'), '随机角色');
    await db.set(preferenceKey('a', 'poke'), '原神体力');
    assert.equal(await pokeChoice('a'), '原神体力');
    await recordFailure(true);
    await recordFailure(false);
    const stats = await overview();
    assert.ok(stats.bound >= 2 && stats.expired >= 1 && stats.failed >= 1);
    assert.deepEqual(Object.keys(stats), ['bound', 'expired', 'failed']);
  });
  await t.test('本人主动开启归档，双实例只拉取一次，关闭后不再读', async child => {
    const { archiveDue, archivePreference, archiveSlot } = await import('../lib/model/mihoyo/monthlyArchive.js');
    const db = clients[0],
      user = 'archive',
      uid = '100000005';
    globalThis.ioRedis = db;
    const now = Date.parse('2027-01-02T06:10:00+08:00');
    const member = JSON.stringify([user, 'gs']);
    await db.set(mihoyoKeys.cookieByUser(user), JSON.stringify({ ck: 'test', uids: { gs: [uid] } }));
    await db.set(mihoyoKeys.uidByUserAndGame(user, 'gs'), JSON.stringify([uid]));
    await db.set(mihoyoKeys.deviceFp(uid), 'fixture');
    let reads = 0;
    child.mock.method(globalThis, 'fetch', async input => {
      reads++;
      assert.equal(new URL(input).searchParams.get('month'), '12');
      return Response.json({ retcode: 0, data: { data_month: '202612', month_data: { current_primogems: 0, current_mora: 23 } } });
    });
    await archiveDue(now);
    assert.equal(reads, 0);
    assert.match(await archivePreference(user, 'gs', '开启'), /已开启/);
    await db.zadd(mihoyoKeys.archiveQueue, now, member);
    await Promise.all([archiveDue(now), archiveDue(now)]);
    assert.equal(reads, 1);
    assert.equal(Number(await db.zscore(mihoyoKeys.archiveQueue, member)), archiveSlot(now).next);
    assert.equal(JSON.parse(await db.get(mihoyoKeys.ledgerMonth(user, 'gs', uid, 2026, 12))).amount, 0);
    await archivePreference(user, 'gs', '关闭');
    await archiveDue(archiveSlot(now).next);
    assert.equal(reads, 1);
  });
  await t.test('阈值跨越、失败重试、切号停止、公告基线和并发去重', async child => {
    const { changeSubscription, remindersDue } = await import('../lib/model/mihoyo/subscriptions.js');
    const db = clients[0],
      userId = 'energy',
      uid = '100000007';
    globalThis.ioRedis = db;
    const now = Date.parse('2027-01-02T10:00:00+08:00');
    const target = { scope: 'c2c', BotId: 'test-only', targetId: userId };
    const job = { platform: 'qq-bot', game: 'gs', topic: '体力', threshold: 180, userId, uid, seen: [], target };
    await db.set(mihoyoKeys.cookieByUser(userId), JSON.stringify({ ck: 'test', uids: { gs: [uid] } }));
    await db.set(mihoyoKeys.uidByUserAndGame(userId, 'gs'), JSON.stringify([uid]));
    await db.set(mihoyoKeys.deviceFp(uid), 'fixture');
    const ids = ['11'];
    let energy = 180;
    child.mock.method(globalThis, 'fetch', async input => {
      if (String(input).includes('getNewsList'))
        return Response.json({ retcode: 0, data: { list: ids.map(post_id => ({ post: { post_id, subject: '公告' + post_id } })) } });
      return Response.json({ retcode: 0, data: { current_resin: energy, max_resin: 200 } });
    });
    const logs = [];
    const poll = (n, ok = true) =>
      remindersDue(now + n * 60000, async (dest, text) => {
        assert.deepEqual(dest, target);
        logs.push(text);
        return ok;
      });
    assert.match(await changeSubscription(job, '开启', now), /已开启/);
    await Promise.all([poll(1), poll(1)]);
    assert.equal(logs.length, 1);
    await poll(12);
    assert.equal(logs.length, 1);
    energy = 10;
    await poll(23);
    energy = 199;
    await poll(34, false);
    await poll(50);
    assert.equal(logs.length, 3);
    await db.del(mihoyoKeys.uidByUserAndGame(userId, 'gs'));
    await poll(62);
    assert.equal(await db.zcard(mihoyoKeys.reminders), 0);
    const news = { platform: 'qq-bot', topic: '公告', game: 'gs', target, seen: [] };
    await changeSubscription(news, '开启', now);
    ids.unshift('12');
    assert.match(await changeSubscription(news, '预览', now), /公告12/);
    await poll(1);
    await poll(32);
    assert.equal(logs.length, 4);
    assert.doesNotMatch(logs[3], /公告11/);
    assert.match(logs[3], /公告12/);
    await changeSubscription(news, '关闭', now);
    assert.equal(await db.zcard(mihoyoKeys.reminders), 0);
  });
  await t.test('过期只换票一次，保留主 UID 和 Stoken 有效期，并阻止失效请求覆盖新会话', async child => {
    const db = clients[0];
    globalThis.ioRedis = db;
    const userId = 'renew',
      uid = '100000001',
      ck = mihoyoKeys.cookieByUser(userId),
      st = mihoyoKeys.stokenByUser(userId);
    const old = { ck: 'old', ltuid: '123', sessionId: 'session1', qrDevice: 'device', uids: { gs: [uid] } };
    const token = { userId, stuid: '123', stoken: 'ST', mid: 'fixture', device: 'device', ltoken: 'old' };
    await db.set(ck, JSON.stringify(old), 'EX', 100);
    await db.set(st, JSON.stringify(token), 'EX', 500);
    await db.set(mihoyoKeys.uidByUserAndGame(userId, 'gs'), JSON.stringify([uid, '100000002']));
    await db.set(mihoyoKeys.deviceFp(uid), 'fixture');
    let exchanges = 0,
      requests = 0,
      replace = false,
      code = -100;
    child.mock.method(globalThis, 'fetch', async (input, opts) => {
      const path = new URL(input).pathname;
      if (path.endsWith('/exchange')) {
        exchanges++;
        const type = JSON.parse(opts.body).dst_token_type;
        return Response.json({ retcode: 0, data: { token: { token: type === 2 ? 'v2_NEW_LT' : 'v2_NEW_CT' } } });
      }
      if (path.includes('getUserGameRolesByCookie')) {
        if (replace) await db.set(ck, 'new login');
        return Response.json({ retcode: 0, data: { list: [{ game_uid: uid, game_biz: 'hk4e_cn', region: 'cn_gf01' }] } });
      }
      if (path.endsWith('/getFp')) return Response.json({ retcode: 0, data: { device_fp: 'fixture' } });
      requests++;
      return Response.json({ retcode: opts.headers.Cookie === 'old' ? code : 0, data: { ok: true } });
    });
    const runQuery = () => queryMihoyoApi({ userId, game: 'gs', api: 'index', cached: false });
    code = 1034;
    assert.equal((await runQuery()).success, false);
    assert.equal(exchanges, 0);
    requests = 0;
    code = -100;
    const result = await runQuery();
    assert.equal(result.success, true, result.message);
    assert.equal(exchanges, 2);
    assert.equal(requests, 2);
    assert.deepEqual(await getUserUids(userId, 'gs'), [uid, '100000002']);
    assert.ok((await db.ttl(st)) > 0 && (await db.ttl(st)) <= 500);
    assert.equal(JSON.parse(await db.get(st)).ltoken, 'v2_NEW_LT');
    assert.notEqual(JSON.parse(await db.get(ck)).sessionId, old.sessionId);
    const changed = { ...old, sessionId: 'session2' };
    await db.set(ck, JSON.stringify(changed));
    await db.set(st, JSON.stringify({ ...token, stuid: '456' }));
    assert.equal(await renewSession(userId, changed), undefined);
    assert.equal(exchanges, 2);
    await db.set(st, JSON.stringify(token));
    replace = true;
    const jobs = await Promise.all([renewSession(userId, changed), renewSession(userId, changed)]);
    assert.deepEqual(jobs, [undefined, undefined]);
    assert.equal(exchanges, 4);
    assert.equal(await db.get(ck), 'new login');
    assert.equal(JSON.parse(await db.get(st)).ltoken, 'old');
  });
});
