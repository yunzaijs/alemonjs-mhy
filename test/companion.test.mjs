import test from 'node:test';
import assert from 'node:assert/strict';
import { calendar, materials, roster, training, challenge } from '../lib/model/mihoyo/companion.js';

test('国服 04:00 换日、周日全开、每个地区包含适用示例', () => {
  const reset = Date.parse('2026-12-28T04:00:00+08:00');
  assert.equal(materials('今日', reset - 1).label, '周日');
  assert.equal(materials('今日', reset).label, '周一');
  assert.equal(materials('明日', reset).label, '周二');
  assert.equal(materials('周7').domains[0].talent, '自由 · 抗争 · 诗文');
  for (let i = 1; i <= 3; i++) {
    const list = materials('周' + i).domains;
    assert.equal(list.length, 8);
    assert.ok(list.every(x => x.student && x.equipment));
    assert.deepEqual(list, materials('周' + (i + 3)).domains);
  }
});
test('日历按北京时间过滤、去重、清理富文本并划分公告阶段', () => {
  const now = Date.parse('2026-12-28T12:00:00+08:00');
  const event = { title: '<p>限时活动</p>', start_time: '2026-12-28 12:00:00', end_time: '2026-12-29 12:00:00' };
  const data = {
    list: [
      {
        list: [
          event,
          event,
          { ...event, title: '活动祈愿', start_time: '2026-12-28 13:00:00' },
          { ...event, title: '结束活动', end_time: event.start_time },
          { ...event, title: '异常活动', start_time: 'invalid' }
        ]
      }
    ]
  };
  assert.deepEqual(
    calendar(data, now).map(a => [a.title, a.active, a.pool, a.remaining]),
    [
      ['限时活动', true, false, 86400000],
      ['活动祈愿', false, true, 3600000]
    ]
  );
});
test('角色字段兼容与缺省值，练度分段无重叠', () => {
  const team = roster(
    {
      avatar_basic_list: [
        { name_mi18n: '代理人', rarity: 'S', level: 60, rank: 6, camp_name_mi18n: '对空六课' },
        { level: 50, rarity: 'A' },
        { level: 40 },
        { level: 1 },
        {}
      ]
    },
    'zzz'
  );
  const stats = training(team, 'zzz');
  assert.equal(stats.average, 37.8);
  assert.equal(stats.fullRank, 1);
  assert.equal(stats.high, 1);
  assert.equal(stats.standard, 1);
  assert.deepEqual(stats.groups, [['对空六课', 1]]);
  assert.deepEqual(
    stats.bands.map(b => b.count),
    [1, 1, 1, 1]
  );
  assert.equal(training(roster({ list: [{}] }), 'sr').fullRank, null);
});
test('幽境危战兼容空战绩及缺失头像', () => {
  assert.deepEqual(challenge().fights, []);
  const data = challenge({ best: { best: { has_data: true, second: 130 }, challenge: [{ name: '第一战', teams: [{ avatar_id: 1, name: '琴', rank: 0 }] }] } });
  assert.equal(data.fights[0].team[0].id, 1);
  assert.equal(data.fights[0].team[0].rank, 0);
  assert.equal(data.seconds, 130);
});

test('危战排期秒数转毫秒并保留原始阵容次序', () => {
  const record = challenge({
    schedule: { start_time: 1797811200, end_time: 1800892800000 },
    best: {
      challenge: [
        {
          teams: [
            { name: '先', level: 60 },
            { name: '后', level: 90 }
          ]
        }
      ]
    }
  });
  assert.equal(record.start, 1797811200000);
  assert.equal(record.end, 1800892800000);
  assert.deepEqual(
    record.fights[0].team.map(a => a.name),
    ['先', '后']
  );
});
