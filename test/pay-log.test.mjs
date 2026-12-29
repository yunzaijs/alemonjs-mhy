import assert from 'node:assert/strict';
import test from 'node:test';
import { payStore } from './pay-store.mjs';
import { updatePayLog, readPayLog, formatPayData } from '../lib/model/mihoyo/payLog.js';
import { mihoyoKeys } from '../lib/model/keys.js';

test('客服查询只保存完整结果，跨页去重并区分未匹配金额', async t => {
  const store = new Map();
  const original = globalThis.ioRedis;
  globalThis.ioRedis = payStore(store);
  t.after(() => {
    globalThis.ioRedis = original;
  });
  let uid = '100000001';
  const page = Array.from({ length: 20 }, (_, i) => ({ id: String(9007199254740993n + BigInt(i)), add_num: '60' }));
  let more = () => ({ list: [page.at(-1), { id: '42', add_num: 71 }] });
  let first = page;
  t.mock.method(globalThis, 'fetch', async input => {
    const url = new URL(input);
    const data = url.pathname.endsWith('/GetUserInfo') ? { uid } : url.searchParams.get('end_id') ? more(url) : { list: first };
    return data instanceof Response ? data : Response.json({ retcode: 0, data });
  });
  const saved = (await updatePayLog('a', 'one')).data;
  assert.deepEqual(saved, { uid, records: 21, crystal: 1271, totalRmb: 120, unmatchedRecords: 1 });
  assert.match(formatPayData(saved), /1 条未匹配/);
  const snapshot = [...store];
  for (const failure of [
    () => Response.json({ retcode: -101 }),
    () => Response.json({ retcode: 99, data: { list: [] } }),
    () => new Response('', { status: 500 }),
    () => {
      throw Error('private-key');
    },
    () => ({}),
    () => ({ list: page }),
    () => ({ list: [{ ...page[0], add_num: 99 }] }),
    () => ({ list: [{ id: 22, add_num: null }] }),
    () => ({ list: [{ add_num: 5 }] }),
    url => ({ list: page.map((r, i) => ({ ...r, id: String((Number(url.searchParams.get('end_id')) % 100000) + 100 + i) })) })
  ]) {
    more = failure;
    const result = await updatePayLog('a', 'private-key');
    assert.ok(result.message);
    assert.doesNotMatch(result.message, /private-key/);
    assert.deepEqual([...store], snapshot);
  }
  first = [];
  uid = '200000002';
  assert.match((await updatePayLog('a')).message, /角色/);
  assert.deepEqual(await readPayLog('a'), saved);
  assert.equal((await updatePayLog('a', 'two')).data.records, 0);
  first = [{ id: '1', add_num: 71 }];
  assert.match(formatPayData((await updatePayLog('a')).data), /估算金额 —/);
  store.set(mihoyoKeys.payLogByUser('a'), '{bad');
  assert.equal(await readPayLog('a'), null);
});
test('私聊导出金额按月份筛选并去标识，失效或中途换号不返回文件', async t => {
  const { exportPayLog } = await import('../lib/model/mihoyo/payLog.js');
  const old = globalThis.ioRedis,
    store = new Map();
  globalThis.ioRedis = payStore(store);
  t.after(() => {
    globalThis.ioRedis = old;
  });
  let change = false;
  t.mock.method(globalThis, 'fetch', async input => {
    if (change) store.set(mihoyoKeys.authKeyByUser('user'), 'changed');
    return Response.json({
      retcode: 0,
      data: String(input).includes('GetUserInfo')
        ? { uid: '123456789' }
        : {
            list: [
              { id: '999999', add_num: '60', datetime: '2026-12-01 18:45:23', order: 'private' },
              { id: '222222', add_num: '8080', time: '2026-11-01 10:22:00' },
              { id: '333333', add_num: '61', datetime: '=unsafe' }
            ]
          }
    });
  });
  await updatePayLog('user', 'secret');
  const bill = await exportPayLog('user', '2026-12');
  assert.match(bill.csv, /2026-12-01,60,6/);
  assert.doesNotMatch(bill.csv, /123456789|999999|secret|private|8080|unsafe|18:45/);
  assert.equal(bill.omitted, 1);
  assert.match((await exportPayLog('user')).csv, /日期未知,61,未匹配/);
  change = true;
  assert.equal((await exportPayLog('user')).csv, undefined);
});
