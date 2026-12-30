import { birthdayArt } from "../../model/mihoyo/artwork.js";
import { sendResult } from "./resultReply.js";
import { gameHelp, queryFailure, sendCard } from "./cardReply.js";
import { claimBirthdayDraw, getBirthdayStars, getEHk4eToken } from "../../model/mihoyo/birthday.js";
import { getUserCookie, getUserMainUid } from "../../model/mihoyo/account.js";
import { resolveMihoyoRegion } from "../../model/mihoyo/region.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/birthday.ts
var birthday_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const actions = [[["角色", "/原神角色"], gameHelp("gs")]];
	const userId = event.UserId;
	const game = "gs";
	const cookieData = await getUserCookie(userId);
	if (!cookieData) return queryFailure(event, "gs", e.MessageText, "[留影叙佳期] 请先登录米游社。");
	const uid = await getUserMainUid(userId, game);
	if (!uid) return queryFailure(event, "gs", e.MessageText, "[留影叙佳期] 请先绑定原神 UID。");
	const region = resolveMihoyoRegion(uid, game);
	const gameBiz = region.type === "cn" ? "hk4e_cn" : "hk4e_global";
	const token = await getEHk4eToken(cookieData.ck, uid, region.server, gameBiz);
	if (!token) return queryFailure(event, "gs", e.MessageText, "[留影叙佳期] 登录验证失败，请检查登录状态。");
	const roles = await getBirthdayStars(uid, token, cookieData.ck, region.server, gameBiz);
	if (roles.length === 0) return sendCard(event, false, actions, "[留影叙佳期] 今天没有生日角色哦~");
	for (const role of roles) {
		const picture = await birthdayArt(role.take_picture);
		const result = await claimBirthdayDraw(uid, token, cookieData.ck, region.server, gameBiz, role.role_id);
		const status = result === "success" ? role.name + "的生日卡片领取成功" : role.name + " · " + result;
		if (picture) await sendResult(event, "gs", "留影叙佳期", status, actions, picture);
		else await sendCard(event, false, actions, status);
	}
};

export { birthday_default as default };