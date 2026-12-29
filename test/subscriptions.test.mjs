import test from 'node:test';
import assert from 'node:assert/strict';
import { quietUntil, expiring, energyLevel } from '../lib/model/mihoyo/subscriptions.js';
import { assertCardRoute } from './card-routes.mjs';
test('三游戏订阅独立路由，夜间静默，体力字段与真实截止时间分离', () => {
  for (const game of ['原神', '星铁', '绝区零'])
    for (const tail of ['开启体力提醒 120', '查看体力提醒', '关闭体力提醒', '预览公告订阅', '开启公告订阅', '开启活动提醒', '关闭活动提醒'])
      assertCardRoute('/' + game + tail, game);
  const now = Date.parse('2027-02-01T23:10:00+08:00');
  const next = Date.parse('2027-02-02T08:00:00+08:00');
  assert.equal(quietUntil(now), next);
  assert.equal(quietUntil(next), 0);
  assert.equal(quietUntil(next - 100), next);
  assert.deepEqual(energyLevel('gs', { current_resin: 0, max_resin: 200 }), { value: 0, max: 200 });
  assert.equal(energyLevel('sr', { current_stamina: 120, max_stamina: 300 }).value, 120);
  assert.equal(energyLevel('zzz', { energy: { progress: { current: 22, max: 240 } } }).value, 22);
  const item = { title: '公告', end: next, active: true };
  assert.equal(expiring([item], now).length, 0);
  assert.equal(
    expiring(
      [
        { ...item, actual: true },
        { ...item, until: next + 1 }
      ],
      now
    ).length,
    2
  );
  assert.equal(expiring([{ ...item, actual: true }], next).length, 0);
});
