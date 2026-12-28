import { sendCard } from "./cardReply.js";
import { sendResult } from "./resultReply.js";
import { performGameSign, resolveSignGameKey } from "../../model/mihoyo/sign.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/gameSign.ts
var gameSign_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const text = e.MessageText ?? "";
	const key = resolveSignGameKey(text);
	if (!key && !text.includes("全部")) return sendCard(event, false, [[["游戏导航", "/米哈游帮助"]]], "暂不支持该游戏签到。");
	const result = await performGameSign(event.UserId, key);
	const actions = [[["账号中心", "/米游社帮助"], ["游戏导航", "/米哈游帮助"]]];
	if (!result.success) return sendCard(event, false, [[["登录教程", "/米游社ck帮助"]], ...actions], result.message.replace("#扫码登录", "/米游社扫码登录"));
	return sendResult(event, key ?? "mhy", "游戏签到", result.message, actions);
};

export { gameSign_default as default };