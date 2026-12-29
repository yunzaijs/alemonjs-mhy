import { mihoyoKeys } from "../keys.js";
import { getUserCookie, getUserMainUid } from "./account.js";
import { readMonth } from "./ledgerHistory.js";
import { getIoRedis } from "@alemonjs/db";

// src/model/mihoyo/monthlyArchive.ts
const queue = mihoyoKeys.archiveQueue;
const preference = (userId, game) => JSON.stringify([userId, game]);
const hour = 36e5;
function archiveSlot(now) {
	const date = new Date(now + 8 * hour);
	const year = date.getUTCFullYear(), month = date.getUTCMonth();
	return {
		ready: Date.UTC(year, month, 2, 6) - 8 * hour,
		next: Date.UTC(year, month + 1, 2, 6) - 8 * hour,
		period: {
			year: month ? year : year - 1,
			month: month || 12
		}
	};
}
async function archivePreference(userId, game, text) {
	const db = getIoRedis();
	const member = preference(userId, game);
	if (text.includes("关闭")) {
		await db.zrem(queue, member);
		return "已关闭月末归档，已有收入快照保留。";
	}
	if (text.includes("开启")) {
		const uid = await getUserMainUid(userId, game);
		if (!uid || !(await getUserCookie(userId))?.uids?.[game]?.includes(uid)) return "请先登录并切换至本人绑定角色。";
		await db.zadd(queue, "NX", archiveSlot(Date.now()).next, member);
	}
	const due = await db.zscore(queue, member);
	return due ? "已开启月末归档。每月 2 日起仅为当前登录的本人主角色保存上月合计，不推送消息。下次检查 " + new Date(Number(due) + 8 * hour).toISOString().slice(0, 10) : "月末归档未开启。";
}
async function archiveDue(now = Date.now()) {
	const db = getIoRedis();
	const { ready, next, period } = archiveSlot(now);
	if (now < ready) return;
	const members = await db.zrangebyscore(queue, 0, now, "LIMIT", 0, 10);
	for (const member of members) {
		const lease = now + hour;
		if (!await db.eval("local s=redis.call('ZSCORE',KEYS[1],ARGV[1]); if s and tonumber(s)<=tonumber(ARGV[2]) then redis.call('ZADD',KEYS[1],ARGV[3],ARGV[1]);return 1 end;return 0", 1, queue, member, now, lease)) continue;
		try {
			const [userId, game] = JSON.parse(member);
			if (typeof userId !== "string" || !["gs", "sr"].includes(game)) continue;
			const uid = await getUserMainUid(userId, game);
			if (!(uid && (await getUserCookie(userId))?.uids?.[game]?.includes(uid)) || !uid) {
				await db.eval("if redis.call('ZSCORE',KEYS[1],ARGV[1])==ARGV[2] then return redis.call('ZREM',KEYS[1],ARGV[1]) end", 1, queue, member, lease);
				continue;
			}
			if (Number(await db.zscore(queue, member)) !== lease) continue;
			const { saved } = await readMonth(userId, game, period, uid);
			if (saved) await db.eval("if redis.call('ZSCORE',KEYS[1],ARGV[1])==ARGV[2] then return redis.call('ZADD',KEYS[1],ARGV[3],ARGV[1]) end", 1, queue, member, lease, next);
		} catch {}
	}
}

export { archiveDue, archivePreference, archiveSlot };