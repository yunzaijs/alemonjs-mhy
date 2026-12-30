// 模拟 account.ts 的单键比较写入，真实脚本另由 redis-uid.test.mjs 验证。
export function uidEval(store, hashes = new Map()) {
  return async (_script, count, key, expected, next, ttl) => {
    if (key.includes(':confirm:') && _script.includes("redis.call('del'")) {
      const raw = store.get(key);
      store.delete(key);
      return raw;
    }
    if (_script.includes("redis.call('dump'")) {
      const version = JSON.stringify(hashes.has(key) ? [...hashes.get(key)] : store.get(key)) ?? '';
      if (expected === undefined) return version;
      if (!version || expected !== version) return 0;
      return Number(hashes.delete(key) || store.delete(key));
    }
    if (count !== 1 || (key.includes(':qrlogin:') ? !['0', '90', '300'].includes(ttl) : Number(ttl) !== 90 * 86400))
      throw new Error('unexpected UID storage contract');
    if ((store.get(key) ?? '') !== expected) return 0;
    if (next) store.set(key, next);
    else store.delete(key);
    return 1;
  };
}
