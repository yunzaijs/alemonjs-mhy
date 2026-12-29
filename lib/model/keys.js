// src/model/keys.ts
/**
* 存储在 Redis 里的 Key 相关
*/
const mihoyoKeyPrefix = "data:alemonjs-mhy";
const mihoyoKeys = {
	reminders: mihoyoKeyPrefix + ":reminders",
	archiveQueue: mihoyoKeyPrefix + ":ledger:queue",
	bh2CookieByUser: (userId) => `${mihoyoKeyPrefix}:bh2:cookie:user:${userId}`,
	cookieByUser: (userId) => `${mihoyoKeyPrefix}:cookie:user:${userId}`,
	stokenByUser: (userId) => `${mihoyoKeyPrefix}:stoken:user:${userId}`,
	uidByUserAndGame: (userId, game) => `${mihoyoKeyPrefix}:uid:user:${userId}:${game}`,
	authKeyByUser: (userId) => `${mihoyoKeyPrefix}:authkey:user:${userId}`,
	ledgerMonth: (userId, game, uid, year, month) => [
		mihoyoKeyPrefix,
		"ledger",
		encodeURIComponent(userId),
		game,
		uid,
		year,
		month
	].join(":"),
	payLogByUser: (userId) => `${mihoyoKeyPrefix}:paylog:user:${userId}`,
	queryCache: (game, uid, api) => `${mihoyoKeyPrefix}:cache:${game}:${uid}:${api}`,
	deviceFp: (uid) => `${mihoyoKeyPrefix}:device_fp:${uid}`,
	qrLoginLock: (userId) => `${mihoyoKeyPrefix}:qrlogin:lock:${userId}`
};

export { mihoyoKeys };