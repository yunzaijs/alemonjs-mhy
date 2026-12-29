import { getUserCookie, getUserMainUid } from "./account.js";
import { queryMihoyoApi } from "./query.js";
import { mihoyoKeys } from "../keys.js";
import { getIoRedis } from "@alemonjs/db";

// src/model/mihoyo/ownCharacters.ts
async function refreshOwnCharacters(userId, name = "", refresh = true) {
	const [uid, cookie] = await Promise.all([getUserMainUid(userId, "gs"), getUserCookie(userId)]);
	if (!uid || !cookie?.ltuid || !cookie.uids?.gs?.includes(uid)) return { message: "请私聊登录，并切换到本人绑定的原神角色。" };
	const lock = mihoyoKeys.queryCache("gs", uid, "character-refresh") + ":" + encodeURIComponent(userId);
	if (refresh && !await getIoRedis().set(lock, "1", "EX", 60, "NX")) return { message: "刷新间隔为 60 秒，请稍后重试。" };
	const roster = await queryMihoyoApi({
		userId,
		game: "gs",
		api: "character",
		body: {},
		refresh
	});
	if (!roster.success || roster.uid !== uid || !Array.isArray(roster.data?.list)) return { message: "无法获取本人角色，请检查绑定状态。" };
	const rows = roster.data.list.filter((a) => Number.isSafeInteger(a?.id) && a.id > 0);
	if (!rows.length || name && !rows.some((a) => a.name === name)) return { message: "没有匹配角色，请使用完整角色名。" };
	const detail = await queryMihoyoApi({
		userId,
		game: "gs",
		api: "characterDetail",
		body: { character_ids: rows.map((a) => a.id) },
		refresh
	});
	const current = await getUserCookie(userId);
	if (!current || current.ltuid !== cookie.ltuid || !current.uids?.gs?.includes(uid) || detail.uid !== uid || await getUserMainUid(userId, "gs") !== uid) return { message: "当前账号已变化，请重新查询。" };
	const ids = new Set(rows.filter((a) => !name || a.name === name).map((a) => a.id));
	const list = Array.isArray(detail.data?.list) ? detail.data.list.filter((r) => ids.has(Number(r?.base?.id))) : [];
	if (!detail.success || !list.length) return { message: "未返回本人角色详情，暂时无法刷新。" };
	return {
		uid,
		at: detail.fetchedAt,
		roster: roster.data,
		list
	};
}

export { refreshOwnCharacters };