import { queryBlueprint } from '../lib/model/mihoyo/blueprint.js';
import assert from 'node:assert/strict';
import test from 'node:test';
test('摹数校验、绑定校验、国服和国际服家具预算', async t => {
  const old = globalThis.ioRedis;
  t.after(() => {
    globalThis.ioRedis = old;
  });
  for (const uid of ['100000001', '800000001']) {
    const req = [];
    globalThis.ioRedis = {
      get: async k =>
        k.includes(':cookie:')
          ? JSON.stringify({ ltuid: '123', ck: 'test', uids: { gs: [uid] } })
          : k.includes(':uid:')
            ? JSON.stringify([uid])
            : k.includes('device_fp')
              ? 'fp'
              : null,
      setex: async () => {}
    };
    const fn = t.mock.method(globalThis, 'fetch', async (url, o) => {
      req.push([new URL(url), o.body]);
      return Response.json({ retcode: 0, data: { list: req.length === 1 ? [{ id: '12', name: '书架', num: '3' }] : [{ name: '松木', num: 24 }] } });
    });
    assert.ok((await queryBlueprint('a', '12')).error);
    const result = await queryBlueprint('a', '12345678901');
    assert.equal(result.materials?.[0].num, 24);
    assert.equal(req.length, 2);
    assert.equal(req[0][0].searchParams.get('share_code'), '12345678901');
    assert.equal(req[0][0].searchParams.get('region'), uid[0] === '1' ? 'cn_gf01' : 'os_asia');
    assert.deepEqual(JSON.parse(req[1][1]).list, [{ id: 12, cnt: 3 }]);
    assert.equal(JSON.parse(req[1][1]).lang, uid[0] === '1' ? undefined : 'zh-cn');
    fn.mock.restore();
  }
});
