import { uidEval } from './uid-store.mjs';
export function payStore(store) {
  const get = key => store.get(key) ?? null;
  return {
    get,
    mget: async (...keys) => keys.map(get),
    eval: async (...args) => {
      const [, n, auth, bill, previous, raw, key, , data] = args;
      if (n !== 2) return uidEval(store)(...args);
      if ((get(auth) ?? '') !== previous || (get(bill) ?? '') !== raw) return 0;
      if (key) store.set(auth, key);
      store.set(bill, data);
      return 1;
    }
  };
}
