import { getIoRedis } from '@alemonjs/db';
import { randomUUID } from 'node:crypto';
import { mihoyoKeys } from '../keys';
import { mihoyoConstants } from '@src/constants/mihoyo';

const root = 'data:alemonjs-mhy:settings:';

export const preferenceKey = (id: string, kind: string) => root + encodeURIComponent(id) + ':' + kind;
export const pokeChoice = async (id: string) => (await getIoRedis().get(preferenceKey(id, 'poke'))) ?? '随机角色';
export async function resetCache(id: string, game?: string) {
  const redis = getIoRedis();

  await Promise.all(
    (game ? [game] : ['gs', 'sr', 'zzz', 'bh3']).map(g => redis.setex(preferenceKey(id, 'cache:' + g), mihoyoConstants.cacheSeconds + 120, randomUUID()))
  );
}
const counter = () => root + 'fail:' + new Date(Date.now() + 28800000).toISOString().slice(0, 10);

export async function recordFailure(expired: boolean) {
  const redis = getIoRedis(),
    key = counter();

  await redis.hincrby(key, expired ? 'expired' : 'failed', 1);
  await redis.expire(key, 172800);
}
export async function overview() {
  const redis = getIoRedis(),
    keys = new Set<string>();
  let cursor = '0';

  do {
    const [next, rows] = await redis.scan(cursor, 'MATCH', mihoyoKeys.cookieByUser('*'), 'COUNT', 300);

    for (const k of rows) if (!k.includes(':renew:')) keys.add(k);
    cursor = next;
  } while (cursor !== '0');
  const [expired, failed] = await redis.hmget(counter(), 'expired', 'failed');

  return { bound: keys.size, expired: Number(expired), failed: Number(failed) };
}
