import { accountReply } from "./accountReply.js";
import { accountRouteRules } from "../../constants/mihoyo.js";
import { bindUserCookie } from "../../model/mihoyo/account.js";
import { isCookieLike } from "../../model/mihoyo/cookie.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/bindCk.ts
/**
* 绑定Cookie 响应处理
* 命令: #绑定cookie / 私聊直接发送cookie
*/
const gameNames = {
	gs: "原神",
	sr: "星穹铁道",
	zzz: "绝区零"
};
var bindCk_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const userId = event.UserId;
	if (event.name !== "private.message.create") return accountReply(event, "");
	const rawCk = e.MessageText ?? "";
	if (accountRouteRules.bindCk.test(rawCk)) return accountReply(event, "建议使用扫码登录。手动绑定请仅在私聊中发送自己的 Cookie。");
	if (!isCookieLike(rawCk)) return accountReply(event, "未识别到有效 Cookie，请使用扫码登录。");
	const result = await bindUserCookie(userId, rawCk);
	const lines = [result.message];
	if (result.success && result.uids) for (const game of [
		"gs",
		"sr",
		"zzz"
	]) {
		const uids = result.uids[game];
		if (uids?.length) lines.push(gameNames[game] + " · " + uids.join(", "));
	}
	return accountReply(event, lines.join("\n"));
};

export { bindCk_default as default };