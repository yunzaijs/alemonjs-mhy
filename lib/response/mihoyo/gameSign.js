import { sendCard } from "./cardReply.js";
import { prepareIcons } from "../../model/mihoyo/artwork.js";
import SignCard from "../../img/views/SignCard.js";
import { SIGN_GAMES, performGameSign, resolveSignGameKey } from "../../model/mihoyo/sign.js";
import { createEvent } from "alemonjs";
import { renderComponentIsHtmlToBuffer } from "jsxp";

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
	const actions = [[
		["便签", "/米哈游便签"],
		["账号", "/米游社帮助"],
		["游戏导航", "/米哈游帮助"]
	]];
	if (!result.success) return sendCard(event, false, [[["登录教程", "/米游社ck帮助"]], ...actions], result.message.replace("#扫码登录", "/米游社扫码登录"));
	await prepareIcons(result.details.filter((role) => role.icon));
	const games = (key ? [key] : Object.keys(SIGN_GAMES)).map((id) => ({
		id,
		unavailable: result.unavailable?.includes(id),
		name: SIGN_GAMES[id].name,
		roles: result.details.filter((role) => role.gameName === SIGN_GAMES[id].name)
	}));
	return sendCard(event, renderComponentIsHtmlToBuffer(SignCard, { data: {
		game: key ?? "mhy",
		games
	} }), actions, result.message);
};

export { gameSign_default as default };