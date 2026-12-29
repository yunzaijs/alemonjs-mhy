import test from 'node:test';
import assert from 'node:assert/strict';
import { performBbsSign } from '../lib/model/mihoyo/sign.js';
import { accountRouteRules, userSettings, multipleNotes } from '../lib/constants/mihoyo.js';
test('偏好、分页和分区指令严格匹配', () => {
  for (const s of ['/米哈游戳一戳 随机角色', '/米哈游便签样式 精简', '/崩三重建缓存', '/米哈游用户概况']) assert.match(s, userSettings);
  assert.match('/原神多账号体力 第2页', multipleNotes);
  assert.doesNotMatch('/原神多账号体力 123456789', multipleNotes);
  assert.match('/米游社分区任务 原神 浏览', accountRouteRules.bbsSign);
  assert.doesNotMatch('/米游社分区任务 原神 浏览点赞', accountRouteRules.bbsSign);
});
test('分区只执行一次指定动作，签到使用游戏 ID，浏览不触发点赞', async t => {
  const old = globalThis.ioRedis;
  t.after(() => {
    globalThis.ioRedis = old;
  });
  globalThis.ioRedis = { get: async () => JSON.stringify({ stuid: '1', stoken: 'fake' }) };
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, o) => {
    calls.push([url, o.body]);
    return Response.json({ retcode: 0, message: 'OK', data: { total_points: 1, can_get_points: 3, list: [{ post: { post_id: '9' } }] } });
  });
  for (const [task, expected] of [
    ['签到', 'signIn'],
    ['浏览', 'getPostFull'],
    ['点赞', 'upvotePost']
  ]) {
    calls.length = 0;
    assert.equal((await performBbsSign('test', '原神', task)).success, true);
    assert.equal(calls.length, task === '签到' ? 2 : 3);
    assert.ok(calls.at(-1)[0].includes(expected));
    if (task === '签到') assert.equal(calls.at(-1)[1], '{"gids":2}');
    else assert.ok(calls[1][0].includes('forum_id=26'));
  }
});
