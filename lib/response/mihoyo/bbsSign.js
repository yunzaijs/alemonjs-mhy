import { sendCard } from "./cardReply.js";
import { sendResult } from "./resultReply.js";
import { performBbsSign } from "../../model/mihoyo/sign.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/bbsSign.ts
var bbsSign_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const result = await performBbsSign(event.UserId);
	const actions = [[["账号中心", "/米游社帮助"], ["游戏导航", "/米哈游帮助"]]];
	if (!result.success) return sendCard(event, false, [[["登录教程", "/米游社ck帮助"]], ...actions], result.message.replace("#扫码登录", "/米游社扫码登录"));
	return sendResult(event, "mhy", "米游社签到", result.message, actions);
};

export { bbsSign_default as default };