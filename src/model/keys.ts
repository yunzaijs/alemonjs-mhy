/**
 * 存储在 Redis 里的 Key 相关
 */
const mihoyoKeyPrefix = 'data:alemonjs-mhy';

export const mihoyoKeys = {
  reminders: mihoyoKeyPrefix + ':reminders',
  archiveQueue: mihoyoKeyPrefix + ':ledger:queue',
  bh2CookieByUser: (userId: string) => `${mihoyoKeyPrefix}:bh2:cookie:user:${userId}`,
  cookieByUser: (userId: string | number) => `${mihoyoKeyPrefix}:cookie:user:${userId}`,
  stokenByUser: (userId: string | number) => `${mihoyoKeyPrefix}:stoken:user:${userId}`,
  uidByUserAndGame: (userId: string | number, game: string) => `${mihoyoKeyPrefix}:uid:user:${userId}:${game}`,
  authKeyByUser: (userId: string | number) => `${mihoyoKeyPrefix}:authkey:user:${userId}`,
  ledgerMonth: (userId: string, game: string, uid: string, year: number, month: number) =>
    [mihoyoKeyPrefix, 'ledger', encodeURIComponent(userId), game, uid, year, month].join(':'),
  payLogByUser: (userId: string | number) => `${mihoyoKeyPrefix}:paylog:user:${userId}`,
  queryCache: (game: string, uid: string | number, api: string) => `${mihoyoKeyPrefix}:cache:${game}:${uid}:${api}`,
  deviceFp: (uid: string | number) => `${mihoyoKeyPrefix}:device_fp:${uid}`,
  qrLoginLock: (userId: string | number) => `${mihoyoKeyPrefix}:qrlogin:lock:${userId}`
};
