import { getIoRedis } from '@alemonjs/db';
import { mihoyoKeys } from '../keys';
import { buildCookieString, parseCookieFields } from './cookie';
import { bh2Roles } from './bh2';
import { getUserCookie, addUserUid } from './account';

// 主人私聊配置仅对本人有效，不改变其他游戏或其他用户的登录。
const key = mihoyoKeys.bh2CookieByUser;

export async function configureBh2(user: string, arg: string) {
  const match = /^(?:(\d{5,12})\s+)?(.+)$/.exec(arg);
  const ck = match && buildCookieString(parseCookieFields(match[2]))?.ck;

  if (!ck) return '请在私聊中发送 /崩坏2cookie [UID] 完整Cookie。';
  const roles = await bh2Roles(ck);

  if ('error' in roles) return roles.error;
  const uid = match[1];

  if (uid && !roles.list.some(r => String(r.game_uid) === uid)) return '登录账号中没有所指定的 UID，未保存。';
  const redis = getIoRedis();
  const k = key(user);
  const until = Date.now() + 30 * 86400000;

  const written = await redis
    .multi()
    .hset(k, uid || 'default', JSON.stringify({ ck, until }))
    .expire(k, 30 * 86400)
    .exec();

  if (!written || written.some(([err]) => err)) return '未能保存专用登录，请稍后重试。';
  for (const role of roles.list) {
    if (!uid || uid === String(role.game_uid)) await addUserUid(user, 'bh2', String(role.game_uid));
  }

  return '已保存本人崩坏2' + (uid ? '指定角色' : '默认') + '登录，有效期 30 天。可私聊发送 /崩坏2删除cookie 清除。';
}
export async function clearBh2(user: string) {
  await getIoRedis().del(key(user));

  return '已清除本人全部崩坏2专用 Cookie。米游社通用登录仍保留。';
}
export async function bh2Cookie(user: string, uid?: string, master = false) {
  if (master) {
    const redis = getIoRedis();

    for (const field of uid ? [uid, 'default'] : ['default']) {
      const raw = await redis.hget(key(user), field);

      if (!raw) continue;
      const entry = JSON.parse(raw);

      if (entry.until > Date.now()) return entry.ck as string;
    }
  }

  return (await getUserCookie(user))?.ck;
}
