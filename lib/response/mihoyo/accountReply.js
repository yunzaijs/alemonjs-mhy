import { sendCard } from "./cardReply.js";

// src/response/mihoyo/accountReply.ts
function accountReply(event, content, image = false, connected = false) {
	const privateChat = event.name === "private.message.create";
	return sendCard(event, privateChat && image, privateChat && connected ? [[
		["账号状态", "/米哈游状态"],
		["便笺", "/米哈游便签"],
		["账号中心", "/米游社帮助"]
	], [["重新登录", "/米游社扫码登录"]]] : privateChat ? [[
		["扫码登录", "/米游社扫码登录"],
		["账号状态", "/米哈游状态"],
		["账号中心", "/米游社帮助"]
	]] : [[["登录教程", "/米游社ck帮助"], ["账号中心", "/米游社帮助"]]], privateChat ? content : "账号凭据仅限私聊管理。请勿在群内发送登录凭据。\n请私聊机器人发送\n/米游社帮助");
}

export { accountReply };