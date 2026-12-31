import router from '../lib/response/router.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { recordSection } from '../lib/model/mihoyo/nxxMetrics.js';
import { lawyerRecord } from '../lib/model/mihoyo/nxx.js';
import { assertCardRoute } from './card-routes.mjs';

test('未定面板、体力和思绪支持完整游戏名和斜杠前缀', () => {
  for (const prefix of '/')
    for (const game of ['未定', '未定事件簿'])
      for (const op of ['面板', '体力', '思绪', '战绩']) {
        assertCardRoute(prefix + game + op, '律师档案');
      }
});

test('仅展示当前区服律师的公开指标，保留零值，不把消耗量当作当前体力', async t => {
  const role = { game_id: 4, game_role_id: '100000001', region: 'prod_gf_cn', is_public: true };
  const fields = [
    { name: '当前体力', value: 0 },
    { name: '累计消耗体力', value: 500 },
    { name: '收集思绪数', value: 102 }
  ];
  const selected = { ...role, data: fields };
  const other = { ...role, data: [{ name: '体力', value: 999 }] };
  const list = [{ ...other, game_id: 2 }, { ...other, region: 'other' }, { ...other, game_role_id: '100000002' }, selected];
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(new URL(url).searchParams.get('uid'), '12345');
    return Response.json({ retcode: 0, data: { list } });
  });
  const read = () => lawyerRecord('mock', '12345', role.game_role_id, role.region);
  const result = await read();
  assert.equal(recordSection('面板', result).items.length, 3);
  assert.deepEqual(recordSection('体力', result).items, [['当前体力', '0']]);
  assert.deepEqual(recordSection('思绪', result).items, [['收集思绪数', '102']]);
  selected.data = [fields[1]];
  assert.match(recordSection('体力', await read()).notice, /未提供/);
  selected.is_public = '0';
  assert.match(recordSection('思绪', await read()).notice, /未公开/);
  list.pop();
  assert.deepEqual((await read()).items, []);
});

test('只接受半角斜杠开头的崩坏3角色指令', () => {
  const matches = text => router.current[0].children.some(route => route.regular?.test(text));
  assert.ok(matches('/崩坏3角色'));
  for (const prefix of ['#', '＃', '!', '！', '／', '+', '*', '¥', '￥', '']) assert.equal(matches(prefix + '崩坏3角色'), false, prefix);
});
