import { randomUUID } from 'node:crypto';
import { getIoRedis } from '@alemonjs/db';
import { mihoyoKeys } from '../keys';
import { sessionRoles, COOKIE_EXPIRY_SECONDS, type StoredCookieData } from './account';
import { buildCookieString, parseCookieFields } from './cookie';
import { fetchGameRoles } from './mysApi';
import { exchangeQrCredentials, type StokenData } from './stoken';

export function canRenew(account: StoredCookieData, token: StokenData | null, userId: string) {
  return !!(
    account.sessionId &&
    account.qrDevice &&
    token?.userId === userId &&
    token.stuid === account.ltuid &&
    token.stoken &&
    token.mid &&
    token.device === account.qrDevice
  );
}

// 换票期间任何一次解绑、重新扫码或手动换号都使旧请求作废。保留原 Stoken 到期时间。
const replaceSession = `
if redis.call('GET',KEYS[1])~=ARGV[1] or redis.call('GET',KEYS[2])~=ARGV[2] then return 0 end
redis.call('SET',KEYS[1],ARGV[3],'EX',ARGV[4])
redis.call('SET',KEYS[2],ARGV[5],'KEEPTTL')
return 1`;

async function renew(userId: string, old: StoredCookieData) {
  const redis = getIoRedis();
  const ckKey = mihoyoKeys.cookieByUser(userId),
    tokenKey = mihoyoKeys.stokenByUser(userId);
  const [raw, saved] = await Promise.all([redis.get(ckKey), redis.get(tokenKey)]);

  if (!raw || !saved) return;
  const current: StoredCookieData = JSON.parse(raw),
    token: StokenData = JSON.parse(saved);

  if (current.sessionId !== old.sessionId || current.ck !== old.ck || !canRenew(current, token, userId) || !token.mid || !token.device) return;
  const guard = ckKey + ':renew:' + current.sessionId;

  if (!(await redis.set(guard, '1', 'EX', 60, 'NX'))) return;
  const result = await exchangeQrCredentials({ stuid: token.stuid, stoken: token.stoken, mid: token.mid }, token.device);

  if (!('cookie' in result)) return;
  const parsed = buildCookieString(parseCookieFields(result.cookie));

  if (!parsed || parsed.ltuid !== current.ltuid) return;
  const roles = await fetchGameRoles(parsed.ck);

  if (!roles.success || !roles.roles.length) return;

  const next: StoredCookieData = {
    ...current,
    ...parsed,
    sessionId: randomUUID(),
    ...sessionRoles(roles.roles)
  };
  const ok = await redis.eval(
    replaceSession,
    2,
    ckKey,
    tokenKey,
    raw,
    saved,
    JSON.stringify(next),
    String(COOKIE_EXPIRY_SECONDS),
    JSON.stringify({ ...token, ltoken: result.ltoken })
  );

  return ok === 1 ? next : undefined;
}
const active = new Map<string, Promise<StoredCookieData | undefined>>();

export function renewSession(userId: string, old: StoredCookieData) {
  if (!old.sessionId || !old.qrDevice) return Promise.resolve(undefined);
  const key = JSON.stringify([userId, old.sessionId]);
  const pending = active.get(key);

  if (pending) return pending;
  const task = renew(userId, old)
    .catch(() => undefined)
    .finally(() => active.delete(key));

  active.set(key, task);

  return task;
}
