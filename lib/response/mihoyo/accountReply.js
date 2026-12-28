import { sendCard } from "./cardReply.js";

// src/response/mihoyo/accountReply.ts
function accountReply(event, content) {
	const privateChat = event.name === "private.message.create";
	return sendCard(event, false, privateChat ? [[
		["扫码登录", "/米游社扫码登录"],
		["检查登录", "/米游社检查ck"],
		["账号中心", "/米游社帮助"]
	]] : [[["登录教程", "/米游社ck帮助"], ["账号中心", "/米游社帮助"]]], privateChat ? content : "账号凭据仅限私聊管理。请私聊机器人发送 /米游社帮助，勿在群内发送登录凭据。");
}

export { accountReply };