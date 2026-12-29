import { mihoyoKeys } from "../keys.js";
import { mihoyoConstants } from "../../constants/mihoyo.js";
import { getIoRedis } from "@alemonjs/db";
import { randomUUID } from "node:crypto";

// src/model/mihoyo/preferences.ts
const root = "data:alemonjs-mhy:settings:";
const preferenceKey = (id, kind) => root + encodeURIComponent(id) + ":" + kind;
const pokeChoice = async (id) => await getIoRedis().get(preferenceKey(id, "poke")) ?? "随机角色";
async function resetCache(id, game) {
	const redis = getIoRedis();
	await Promise.all((game ? [game] : [
		"gs",
		"sr",
		"zzz",
		"bh3"
	]).map((g) => redis.setex(preferenceKey(id, "cache:" + g), mihoyoConstants.cacheSeconds + 120, randomUUID())));
}
const counter = () => root + "fail:" + new Date(Date.now() + 288e5).toISOString().slice(0, 10);
async function recordFailure(expired) {
	const redis = getIoRedis(), key = counter();
	await redis.hincrby(key, expired ? "expired" : "failed", 1);
	await redis.expire(key, 172800);
}
async function overview() {
	const redis = getIoRedis(), keys = /* @__PURE__ */ new Set();
	let cursor = "0";
	do {
		const [next, rows] = await redis.scan(cursor, "MATCH", mihoyoKeys.cookieByUser("*"), "COUNT", 300);
		for (const k of rows) if (!k.includes(":renew:")) keys.add(k);
		cursor = next;
	} while (cursor !== "0");
	const [expired, failed] = await redis.hmget(counter(), "expired", "failed");
	return {
		bound: keys.size,
		expired: Number(expired),
		failed: Number(failed)
	};
}

export { overview, pokeChoice, preferenceKey, recordFailure, resetCache };