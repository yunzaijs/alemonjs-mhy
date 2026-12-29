import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resourceRows, parseNapLedger } from '../lib/model/mihoyo/resourceReport.js';
test('资源字段缺失、负值和上限不能当成余额，真实零值保留', () => {
  assert.deepEqual(resourceRows({ stats: { max_ap: 120 }, house_score: 456, energy: -1 }), []);
  assert.deepEqual(resourceRows({ resources: { stamina: { current: 0, max: 120 } } }), [{ name: '体力', count: 0, max: 120 }]);
});
test('绳网月报校验角色和月份，保留收入零值', () => {
  const input = { data_month: '202612', month_data: { list: [{ data_type: 'PolychromesData', count: 0 }] } };
  assert.deepEqual(parseNapLedger(input, '123', '').items, [{ name: '菲林', count: 0 }]);
  assert.ok(parseNapLedger(input, '123', '202611').error);
  assert.ok(parseNapLedger({ ...input, role_info: { game_role_id: '124' } }, '123', '').error);
});

test('直播取码时间不能推算有效期，重复码仅展示一次', async t => {
  const { fetchCodesFromMiyolive } = await import('../lib/model/mihoyo/exchange.js');
  t.mock.method(globalThis, 'fetch', async url =>
    Response.json({
      retcode: 0,
      data: String(url).includes('refreshCode')
        ? { code_list: [{ code: 'DEMO', to_get_time: 12345 }, { code: 'DEMO' }] }
        : { live: { title: '示例', code_ver: '1', remain: 0 } }
    })
  );
  const result = await fetchCodesFromMiyolive('fixture');
  assert.deepEqual(result.codes, ['DEMO']);
  assert.equal(result.deadline, '');
});

test('绳网月报 10041 提示查询受限，不误报登录失效或重复请求', async t => {
  const { requestRecord } = await import('../lib/model/mihoyo/recordRequest.js');
  const calls = t.mock.method(globalThis, 'fetch', async () => Response.json({ retcode: 10041, data: null }));
  const result = await requestRecord('https://api-takumi.mihoyo.com/event/nap_ledger/month_info', 'fixture', 'fixture');
  assert.match(result.error, /限制查询.*10041/);
  assert.doesNotMatch(result.error, /登录失效|重新登录/);
  assert.equal(calls.mock.callCount(), 1);
});
