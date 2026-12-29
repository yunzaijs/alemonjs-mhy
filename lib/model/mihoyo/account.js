import { games, navigationGames } from "../../constants/gameDirectory.js";
import { mihoyoKeys } from "../keys.js";
import { buildCookieString, extractGameUids, parseCookieFields } from "./cookie.js";
import { fetchGameRoles, fetchUserFullInfo, mysApiFetch } from "./mysApi.js";
import { getIoRedis } from "@alemonjs/db";
import { randomUUID } from "node:crypto";

// src/model/mihoyo/account.ts
/**
* 米游社账号服务
* 管理用户 UID ↔ Cookie 绑定关系（基于 Redis）
*/
const COOKIE_EXPIRY_SECONDS = 2592e3;
const UID_EXPIRY_SECONDS = 7776e3;
/**
* 获取用户绑定的 UID 列表
*/
const getUserUids = async (userId, game) => {
	const redis = getIoRedis();
	const key = mihoyoKeys.uidByUserAndGame(userId, game);
	const raw = await redis.get(key);
	if (!raw) return [];
	return JSON.parse(raw);
};
/**
* 获取用户当前游戏的主 UID（列表中的第一个）
*/
const getUserMainUid = async (userId, game) => {
	return (await getUserUids(userId, game))[0] ?? null;
};
const compareAndSetUids = `
if (redis.call('GET', KEYS[1]) or '') ~= ARGV[1] then return 0 end
if ARGV[2] == '' then
  redis.call('DEL', KEYS[1])
else
  redis.call('SETEX', KEYS[1], ARGV[3], ARGV[2])
end
return 1
`;
async function updateUids(userId, game, change) {
	const redis = getIoRedis();
	const key = mihoyoKeys.uidByUserAndGame(userId, game);
	for (let attempt = 0; attempt < 32; attempt++) {
		const raw = await redis.get(key);
		const uids = raw ? JSON.parse(raw) : [];
		const next = change(uids);
		if (next === false) return false;
		if (next === uids) return true;
		if (await redis.eval(compareAndSetUids, 1, key, raw ?? "", next.length ? JSON.stringify(next) : "", String(UID_EXPIRY_SECONDS)) === 1) return true;
	}
	throw new Error("角色列表正在更新，请稍后重试");
}
function validGameUid(game, uid) {
	if (game === "bh3") return /^[1-9]\d{4,11}$/.test(uid);
	return game === "zzz" ? /^(?:[1-9]\d{7,8}|1\d{9})$/.test(uid) : /^(?:[1-9]\d{8}|1\d{9})$/.test(uid);
}
async function addUserUid(userId, game, uid) {
	await updateUids(userId, game, (uids) => uids.includes(uid) ? uids : [...uids, uid]);
}
function removeUserUid(userId, game, uid) {
	return updateUids(userId, game, (uids) => uids.includes(uid) ? uids.filter((id) => id !== uid) : false);
}
function removeSelectedUid(userId, game, snapshot, index) {
	const target = snapshot[(index ?? 1) - 1];
	if (!target || index === void 0 && snapshot.length !== 1) return Promise.resolve(false);
	return updateUids(userId, game, (uids) => uids.length === snapshot.length && uids.every((id, i) => snapshot[i] === id) ? uids.filter((id) => id !== target) : false);
}
function switchUserUid(userId, game, uid) {
	return updateUids(userId, game, (uids) => {
		if (!uids.includes(uid)) return false;
		return uids[0] === uid ? uids : [uid, ...uids.filter((id) => id !== uid)];
	});
}
/**
* 获取用户已存储的 cookie 数据
*/
const getUserCookie = async (userId) => {
	const redis = getIoRedis();
	const key = mihoyoKeys.cookieByUser(userId);
	const raw = await redis.get(key);
	if (!raw) return null;
	return JSON.parse(raw);
};
/**
* 保存用户的 cookie 数据
*/
const saveUserCookie = async (userId, data) => {
	const redis = getIoRedis();
	const key = mihoyoKeys.cookieByUser(userId);
	await redis.setex(key, COOKIE_EXPIRY_SECONDS, JSON.stringify(data));
};
/**
* 删除用户的 cookie 数据
*/
const deleteUserCookie = async (userId) => {
	const redis = getIoRedis();
	const key = mihoyoKeys.cookieByUser(userId);
	return await redis.del(key) > 0;
};
const expiredLogin = (code) => code !== void 0 && [
	-100,
	-10001,
	10001,
	10103
].includes(code);
function sessionRoles(roles) {
	return {
		uids: extractGameUids(roles),
		bh3Servers: Object.fromEntries(roles.filter((role) => role.game_biz === "bh3_cn" && role.region).map((role) => [role.game_uid, role.region]))
	};
}
async function checkCurrentRoles(userId) {
	const cookie = await getUserCookie(userId);
	if (!cookie) return { bound: false };
	const checks = [];
	for (const { id: game } of games) {
		const uid = await getUserMainUid(userId, game);
		if (!uid) {
			checks.push({
				game,
				bound: false
			});
			continue;
		}
		if (game === "bh2") {
			const { queryBh2 } = await import("./bh2.js");
			const result = await queryBh2(cookie.ck, uid);
			checks.push({
				game,
				uid,
				bound: "role" in result,
				message: "error" in result ? result.error : "正常"
			});
			continue;
		}
		if (game === "hyg") {
			const { checkPlanetRole } = await import("./planet.js");
			const error = await checkPlanetRole(uid, cookie.ck, !!cookie.uids?.hyg?.includes(uid));
			checks.push({
				game,
				uid,
				bound: !error,
				message: error ?? "正常"
			});
			continue;
		}
		if (!cookie.uids?.[game]?.includes(uid)) {
			checks.push({
				game,
				uid,
				bound: false,
				message: "当前角色不在本次登录的角色列表中，请切换角色或重新登录。"
			});
			continue;
		}
		const code = (await mysApiFetch({
			uid,
			game,
			cookie: cookie.ck,
			api: "index",
			query: game === "bh3" && cookie.bh3Servers?.[uid] ? { server: cookie.bh3Servers[uid] } : void 0,
			cached: false
		}))?.retcode;
		const message = code === 0 ? "正常" : code === void 0 ? "请求失败" : expiredLogin(code) ? "登录已失效，请重新登录" : code === 10101 ? "查询次数已用完" : code === 1034 ? "需要验证码" : "查询失败（" + code + "）";
		checks.push({
			game,
			uid,
			bound: true,
			...code === void 0 ? {} : { retcode: code },
			message
		});
	}
	if (cookie.uids?.nxx?.length) {
		const { fetchSignRoles, SIGN_GAMES } = await import("./sign.js");
		const roles = await fetchSignRoles(cookie.ck, SIGN_GAMES.nxx.biz);
		for (const uid of new Set(cookie.uids.nxx)) {
			const bound = roles?.some((role) => role.game_uid === uid);
			checks.push({
				game: "nxx",
				uid,
				bound,
				message: bound === void 0 ? "角色查询失败，请稍后重试" : bound ? "正常" : "当前登录账号未找到该角色"
			});
		}
	}
	return {
		bound: true,
		checks
	};
}
async function syncAccountUids(userId, gameUids) {
	for (const { id: game } of navigationGames) for (const uid of gameUids[game] ?? []) await addUserUid(userId, game, uid);
}
/**
* 绑定 Cookie：解析 → 验证 → 获取角色 → 存储
*/
const bindUserCookie = async (userId, rawCookie, qrDevice) => {
	const fields = parseCookieFields(rawCookie);
	const cookieResult = buildCookieString(fields);
	if (!cookieResult) return {
		success: false,
		message: "发送的Cookie不完整\n请退出米游社【重新登录】，刷新完整Cookie"
	};
	const roleResult = await fetchGameRoles(cookieResult.ck);
	if (!roleResult.success) return {
		success: false,
		message: `绑定Cookie失败：${roleResult.message}`
	};
	if (roleResult.roles.length === 0) return {
		success: false,
		message: "该账号尚未绑定原神、星穹铁道、绝区零、崩坏3、崩坏学园2或星布谷地角色"
	};
	let finalLtuid = cookieResult.ltuid;
	if (cookieResult.isV2 && !/^\d+$/.test(finalLtuid)) {
		const fullInfo = await fetchUserFullInfo(cookieResult.ck);
		if (fullInfo?.uid) finalLtuid = fullInfo.uid;
		else return {
			success: false,
			message: "绑定Cookie失败：无法获取通行证ID"
		};
	}
	const { uids: gameUids, bh3Servers } = sessionRoles(roleResult.roles);
	const storeData = {
		sessionId: randomUUID(),
		...qrDevice ? { qrDevice } : {},
		ck: cookieResult.ck,
		ltuid: finalLtuid,
		isV2: cookieResult.isV2,
		uids: gameUids,
		bh3Servers
	};
	await saveUserCookie(userId, storeData);
	await syncAccountUids(userId, gameUids);
	return {
		success: true,
		message: "绑定Cookie成功",
		uids: gameUids
	};
};

export { COOKIE_EXPIRY_SECONDS, addUserUid, bindUserCookie, checkCurrentRoles, deleteUserCookie, expiredLogin, getUserCookie, getUserMainUid, getUserUids, removeSelectedUid, removeUserUid, sessionRoles, switchUserUid, syncAccountUids, validGameUid };