import { mihoyoKeys } from "../keys.js";
import { COOKIE_EXPIRY_SECONDS, sessionRoles } from "./account.js";
import { buildCookieString, parseCookieFields } from "./cookie.js";
import { fetchGameRoles } from "./mysApi.js";
import { exchangeQrCredentials } from "./stoken.js";
import { getIoRedis } from "@alemonjs/db";
import { randomUUID } from "node:crypto";

// src/model/mihoyo/sessionMaintenance.ts
function canRenew(account, token, userId) {
	return !!(account.sessionId && account.qrDevice && token?.userId === userId && token.stuid === account.ltuid && token.stoken && token.mid && token.device === account.qrDevice);
}
const replaceSession = `
if redis.call('GET',KEYS[1])~=ARGV[1] or redis.call('GET',KEYS[2])~=ARGV[2] then return 0 end
redis.call('SET',KEYS[1],ARGV[3],'EX',ARGV[4])
redis.call('SET',KEYS[2],ARGV[5],'KEEPTTL')
return 1`;
async function renew(userId, old) {
	const redis = getIoRedis();
	const ckKey = mihoyoKeys.cookieByUser(userId), tokenKey = mihoyoKeys.stokenByUser(userId);
	const [raw, saved] = await Promise.all([redis.get(ckKey), redis.get(tokenKey)]);
	if (!raw || !saved) return;
	const current = JSON.parse(raw), token = JSON.parse(saved);
	if (current.sessionId !== old.sessionId || current.ck !== old.ck || !canRenew(current, token, userId) || !token.mid || !token.device) return;
	const guard = ckKey + ":renew:" + current.sessionId;
	if (!await redis.set(guard, "1", "EX", 60, "NX")) return;
	const result = await exchangeQrCredentials({
		stuid: token.stuid,
		stoken: token.stoken,
		mid: token.mid
	}, token.device);
	if (!("cookie" in result)) return;
	const parsed = buildCookieString(parseCookieFields(result.cookie));
	if (!parsed || parsed.ltuid !== current.ltuid) return;
	const roles = await fetchGameRoles(parsed.ck);
	if (!roles.success || !roles.roles.length) return;
	const next = {
		...current,
		...parsed,
		sessionId: randomUUID(),
		...sessionRoles(roles.roles)
	};
	return await redis.eval(replaceSession, 2, ckKey, tokenKey, raw, saved, JSON.stringify(next), String(2592e3), JSON.stringify({
		...token,
		ltoken: result.ltoken
	})) === 1 ? next : void 0;
}
const active = /* @__PURE__ */ new Map();
function renewSession(userId, old) {
	if (!old.sessionId || !old.qrDevice) return Promise.resolve(void 0);
	const key = JSON.stringify([userId, old.sessionId]);
	const pending = active.get(key);
	if (pending) return pending;
	const task = renew(userId, old).catch(() => void 0).finally(() => active.delete(key));
	active.set(key, task);
	return task;
}

export { canRenew, renewSession };