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
