import test from 'node:test';
import assert from 'node:assert/strict';
import { calendar, eventWindow } from '../lib/model/mihoyo/companion.js';
import { ledgerPeriods, ledgerTotals } from '../lib/model/mihoyo/ledgerHistory.js';
import { mihoyoKeys } from '../lib/model/keys.js';
import { coinBalance } from '../lib/model/mihoyo/sign.js';
test('公告正文优先，分阶段和无明确开始时间时回退，过期活动不计入', () => {
  const valid = '〓活动时间〓 整体活动时间：&lt;t&gt;2026/12/28 12:00&lt;/t&gt; ~ 2027/01/15 03:59';
  const range = eventWindow(valid);
  assert.equal(range.start, Date.parse('2026-12-28T12:00+08:00'));
  assert.equal(eventWindow('【调频时间】 2026/12/28 12:00（服务器时间）~2027/01/15 03:59').end, range.end);
  for (const v of [
    '活动时间：版本更新后~2027/01/15 03:59',
    '活动时间 2026/02/31 10:00至2026/03/15 12:00',
    valid + ' 活动时间 2026/12/29 10:00至2027/01/10 12:00'
  ])
    assert.equal(eventWindow(v), undefined);
  const list = {
    list: [{ list: [1, 2].map(ann_id => ({ ann_id, title: '限时活动' + ann_id, start_time: '2026-12-01 10:00', end_time: '2027-01-30 10:00' })) }]
  };
  const body = { list: [{ ann_id: 1, content: valid }] };
  assert.deepEqual(
    calendar(list, range.start, body).map(r => r.actual),
    [true, false]
  );
  assert.equal(calendar(list, range.end, body).length, 1);
});
test('跨年近三月、空缺和真实零收入按账号游戏及年月隔离', () => {
  const d = new Date(2026, 0, 20);
  assert.deepEqual(
    ledgerPeriods('统计', d).periods.map(m => m.month),
    [11, 12, 1]
  );
  assert.equal(ledgerPeriods('去年', d).periods.length, 12);
  const p = { year: 2026, month: 1 };
  assert.equal(ledgerTotals('gs', p, { month_data: {} }), undefined);
  const data = { data_month: '202601', month_data: { current_hcoin: 0, current_rails_pass: 0 } };
  assert.equal(ledgerTotals('sr', p, data).amount, 0);
  assert.equal(ledgerTotals('sr', { ...p, year: 2025 }, data), undefined);
  assert.notEqual(mihoyoKeys.ledgerMonth('a', 'gs', '1', 2026, 1), mihoyoKeys.ledgerMonth('b', 'gs', '1', 2026, 1));
});
test('米游币查询只执行一次任务状态 GET，余额为零可用，无凭据泄露', async t => {
  const old = globalThis.ioRedis;
  t.after(() => {
    globalThis.ioRedis = old;
  });
  globalThis.ioRedis = { get: async () => JSON.stringify({ stuid: '100', stoken: 'fixture-secret' }) };
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    calls.push([new URL(url).pathname, opts.method]);
    return Response.json({ retcode: 0, data: { total_points: 0, can_get_points: 10, states: [{ mission_name: '签到', progress: 1, threshold: 1 }] } });
  });
  const data = await coinBalance('a');
  assert.deepEqual(calls, [['/apihub/sapi/getUserMissionsState', 'GET']]);
  assert.equal(data.balance, 0);
  assert.equal(data.tasks[0].done, true);
  assert.doesNotMatch(JSON.stringify(data), /fixture-secret/);
});
test('只有版本结束时间时不虚构开服时间，公告与实际截止分别保留', () => {
  const data = { list: [{ list: [{ ann_id: 1, title: '无名勋礼', start_time: '2026-12-23 10:00', end_time: '2027-02-02 10:00' }] }] };
  const now = Date.parse('2026-12-25T00:00:00+08:00');
  const [entry] = calendar(data, now, { list: [{ ann_id: 1, content: '开启时间 4.8版本更新后 - 2027/02/01 03:59:00' }] });
  assert.equal(entry.actual, false);
  assert.equal(entry.until, Date.parse('2027-02-01T03:59:00+08:00'));
  assert.notEqual(entry.end, entry.until);
});
test('已保存年度汇总仅对当前登录角色可见，损坏月份不影响其他数据，无需查询过期月份', async t => {
  const old = globalThis.ioRedis;
  t.after(() => {
    globalThis.ioRedis = old;
  });
  const { ledgerHistory } = await import('../lib/model/mihoyo/ledgerHistory.js');
  const uid = '100000001',
    id = 'example',
    game = 'gs';
  const store = new Map([
    [mihoyoKeys.cookieByUser(id), JSON.stringify({ ck: 'test', uids: { gs: [uid] } })],
    [mihoyoKeys.uidByUserAndGame(id, game), JSON.stringify([uid])],
    [mihoyoKeys.ledgerMonth(id, game, uid, 2020, 2), JSON.stringify({ amount: 0, extra: 999, at: 1 })],
    [mihoyoKeys.ledgerMonth(id, game, uid, 2020, 4), '{']
  ]);
  globalThis.ioRedis = { get: async k => store.get(k) ?? null };
  const calls = t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 500 }));
  const d = await ledgerHistory(id, game, '2020年原石统计');
  assert.equal(d.months[1].amount, 0);
  assert.equal(d.months[3].amount, undefined);
  assert.equal(d.months.filter(x => x.stored).length, 1);
  assert.equal(calls.mock.callCount(), 0);
  store.delete(mihoyoKeys.cookieByUser(id));
  assert.equal(typeof (await ledgerHistory(id, game, '2020年原石统计')), 'string');
});
test('归档按北京时间跨年，月中快照与已结月、缺失分开', async () => {
  const { ledgerState } = await import('../lib/model/mihoyo/ledgerHistory.js');
  const { archiveSlot } = await import('../lib/model/mihoyo/monthlyArchive.js');
  const jan = Date.parse('2027-01-01T00:00:00+08:00');
  const { period, ready, next } = archiveSlot(jan);
  assert.deepEqual(period, { year: 2026, month: 12 });
  assert.equal(ready, Date.parse('2027-01-02T06:00:00+08:00'));
  assert.equal(next, Date.parse('2027-02-02T06:00:00+08:00'));
  assert.equal(ledgerState(period, jan - 1, jan), '月中快照');
  assert.equal(ledgerState(period, jan, jan), '已结月');
  assert.equal(ledgerState(period, undefined, jan), '未收录');
});
test('米游社文章搜索按游戏去重，拒绝跨区链接与任意地址', async t => {
  const { searchArticles, publicArticle, articleId } = await import('../lib/model/mihoyo/mysNews.js');
  const post = { post_id: '58957682', game_id: 2, subject: '<em>胡桃</em>攻略', content: '测试正文' };
  const article = { post, user: { nickname: '作者' } };
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    calls++;
    const target = new URL(url);
    assert.equal(target.hostname, 'bbs-api.miyoushe.com');
    if (target.pathname.endsWith('searchPosts')) {
      assert.equal(target.searchParams.get('keyword'), '胡桃');
      return Response.json({ retcode: 0, data: { posts: [article, article, { post: { ...post, game_id: 6, post_id: '12' } }] } });
    }
    return Response.json({ retcode: 0, data: { post: article } });
  });
  assert.equal(articleId(2, 'https://www.miyoushe.com/ys/article/58957682'), '58957682');
  assert.equal(articleId(4, 'https://www.miyoushe.com/wd/article/58957682'), '58957682');
  assert.equal(articleId(4, 'https://www.miyoushe.com/ys/article/58957682'), undefined);
  assert.equal(await publicArticle(2, 'https://example.com/58957682'), undefined);
  assert.equal(await publicArticle(6, 'https://www.miyoushe.com/ys/article/58957682'), undefined);
  assert.equal(calls, 0);
  const results = await searchArticles(2, '胡桃');
  assert.equal(results.length, 1);
  assert.equal(results[0].post.subject, '胡桃攻略');
  assert.equal((await publicArticle(2, '58957682')).user.nickname, '作者');
  assert.equal(await publicArticle(6, '58957682'), undefined);
});
