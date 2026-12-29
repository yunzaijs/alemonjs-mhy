import test from 'node:test';
import assert from 'node:assert/strict';
import { performGameSign, resolveSignGameKey, SIGN_GAMES } from '../lib/model/mihoyo/sign.js';
import router from '../lib/response/router.js';

test('全部签到含绝区零和星布谷地，单独签到唯一命中且区分无角色与查询失败', async t => {
  for (const [cmd, key] of [
    ['/绝区零签到', 'zzz'],
    ['/星布谷地签到', 'hyg'],
    ['/星布签到', 'hyg'],
    ['#hyg签到', 'hyg'],
    ['/崩坏学园2签到', 'bh2'],
    ['/崩坏2签到', 'bh2'],
    ['#崩二签到', 'bh2'],
    ['/bh2签到', 'bh2'],
    ['/未定事件簿签到', 'nxx'],
    ['/未定签到', 'nxx'],
    ['#nxx签到', 'nxx']
  ]) {
    assert.equal(resolveSignGameKey(cmd), key);
    assert.equal(router.current[0].children.filter(r => r.regular.test(cmd)).length, 1, cmd);
  }
  const old = globalThis.ioRedis;
  globalThis.ioRedis = { get: async () => JSON.stringify({ ck: 'fixture', sessionId: 'test', uids: {} }) };
  t.after(() => {
    globalThis.ioRedis = old;
  });
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (input, opt) => {
    const url = new URL(input);
    const biz = url.searchParams.get('game_biz');
    calls.push({ url, biz, opt });
    if (biz) {
      if (biz === 'bh3_cn') return Response.json({ retcode: -1 });
      const role = { game_uid: '123456789', region: 'prod_gf_cn', game_biz: biz, nickname: '测试角色' };
      return Response.json({ retcode: 0, data: { list: ['nap_cn', 'hyg_cn', 'bh2_cn', 'nxx_cn'].includes(biz) ? [role, role] : [] } });
    }
    if (url.pathname.endsWith('/info')) return Response.json({ retcode: 0, data: { is_sign: url.pathname.includes('/zzz/'), total_sign_day: 0 } });
    if (url.pathname.endsWith('/home'))
      return Response.json({ retcode: 0, data: { biz: 'hyg', month: new Date(Date.now() + 28800000).getUTCMonth() + 1, awards: [{ name: '露芽', cnt: 5 }] } });
    if (url.pathname.endsWith('/sign')) return Response.json({ retcode: 0, message: 'OK', data: {} });
    throw Error('unexpected request');
  });
  assert.equal((await performGameSign('tester', 'hna')).success, false);
  assert.equal(calls.length, 0);
  const result = await performGameSign('tester');
  assert.deepEqual(result.unavailable, ['bh3']);
  assert.match(result.message, /未绑定原神角色/);
  assert.deepEqual(
    result.details.map(x => [x.gameName, x.alreadySigned, x.signed]),
    [
      ['绝区零', true, true],
      ['崩坏学园2', false, true],
      ['未定事件簿', false, true],
      ['星布谷地', false, true]
    ]
  );
  assert.equal(calls.filter(x => x.biz).length, Object.keys(SIGN_GAMES).length);
  assert.deepEqual(
    calls
      .map(x => x.biz)
      .filter(Boolean)
      .sort(),
    ['bh2_cn', 'bh3_cn', 'hk4e_cn', 'hkrpg_cn', 'hyg_cn', 'nap_cn', 'nxx_cn']
  );
  const writes = calls.filter(x => x.opt.method === 'POST');
  assert.equal(writes.length, 3);
  assert.deepEqual(
    writes.map(x => JSON.parse(x.opt.body).act_id),
    ['e202203291431091', 'e202202251749321', 'e202611241658231']
  );
  for (const write of writes.slice(0, 2)) assert.equal(write.url.pathname, '/event/luna/sign');
  assert.equal(writes[2].url.href, 'https://api-takumi.mihoyo.com/event/luna/hyg/sign');
  assert.equal(JSON.parse(writes[2].opt.body).act_id, 'e202611241658231');
  for (const game of ['zzz', 'hyg']) {
    const info = calls.find(x => x.url.pathname.endsWith('/' + game + '/info'));
    assert.equal(info.opt.headers['x-rpc-signgame'], game);
    assert.equal(info.url.hostname, game === 'zzz' ? 'act-nap-api.mihoyo.com' : 'api-takumi.mihoyo.com');
  }
});
