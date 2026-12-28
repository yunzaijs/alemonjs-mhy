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
});
