import test from 'node:test';
import assert from 'node:assert/strict';
import { gsRouteRules } from '../lib/constants/mihoyo.js';
import { abyssFloor, battlePeriod } from '../lib/model/mihoyo/battle.js';
import { calendar, challenge } from '../lib/model/mihoyo/companion.js';
import { highFloors } from '../lib/img/views/SpiralAbyssCard.js';

test('9-12 层保留整层各间，概览仅显示最后挑战，缺层不回退', () => {
  for (const [i, name] of ['九', '十', '十一', '十二'].entries()) {
    for (const n of [name, i + 9]) {
      const text = '/原神上期深渊第' + n + '层';
      assert.ok(gsRouteRules.spiralAbyss.test(text));
      assert.equal(abyssFloor(text), i + 9);
    }
  }
  assert.ok(!gsRouteRules.spiralAbyss.test('/原神深渊13层'));
  const data = { floors: [{ index: 10, levels: [1, 2, 3].map(index => ({ index, battles: [{ index: 1 }, { index: 2 }] })) }] };
  assert.equal(highFloors(data)[0].rooms.length, 1);
  assert.equal(highFloors({ ...data, selectedFloor: 10 })[0].rooms.flatMap(r => r.battles).length, 6);
  assert.deepEqual(highFloors({ ...data, selectedFloor: 11 }), []);
});
test('剧诗、幽境按期隔离，最佳优先难度再比较用时', () => {
  assert.ok(gsRouteRules.roleCombat.test('/原神上期剧诗'));
  assert.ok(gsRouteRules.hardChallenge.test('/原神上期幽境危战合作'));
  assert.equal(battlePeriod([1, 2], true), 2);
  assert.equal(battlePeriod([1], true), undefined);
  const run = (difficulty, second) => ({ has_data: true, best: { difficulty, second }, challenge: [{ name: String(second) }] });
  const data = {
    data: [
      { single: run(5, 80), mp: run(5, 60) },
      { single: run(6, 180), mp: run(5, 90) }
    ]
  };
  assert.equal(challenge(data).source, '合作');
  assert.equal(challenge(data, '单挑').seconds, 80);
  assert.equal(challenge(data, '上期最佳').seconds, 180);
  assert.equal(challenge(data, '上期合作').fights[0].name, '90');
  data.data[1].mp.has_data = false;
  assert.deepEqual(challenge(data, '上期合作').fights, []);
  data.data.pop();
  assert.deepEqual(challenge(data, '上期单人').fights, []);
});
test('三游戏日历区分多阶段、截止时间和公告展示期', () => {
  const now = Date.parse('2026-12-29T00:00:00+08:00');
  for (const label of ['祈愿', '跃迁', '调频']) {
    const event = { title: '活动', ann_id: 1, start_time: '2026-12-01 00:00', end_time: '2027-01-20 00:00' };
    const entries = content => calendar({ list: [{ list: [{ ...event, content }] }] }, now);
    const stages = entries(label + '时间 2026/12/28 12:00 ~ 2026/12/30 03:59 第二阶段：2026/12/31 10:00至2027/01/10 12:00');
    assert.deepEqual(
      stages.map(x => [x.actual, x.active]),
      [
        [true, true],
        [true, false]
      ]
    );
    const [r] = entries('活动截止时间：2027/01/01 04:00');
    assert.equal(r.until, Date.parse('2027-01-01T04:00+08:00'));
    assert.equal(r.afterUpdate, false);
    assert.equal(r.actual, false);
    assert.deepEqual(entries('活动截止至2026/12/28 04:00'), []);
  }
});
