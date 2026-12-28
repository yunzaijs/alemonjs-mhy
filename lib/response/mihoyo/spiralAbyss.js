import { resolveGame } from "../../model/mw.js";
import { gameHelp, gamePrefix, sendCard } from "./cardReply.js";
import SpiralAbyssCard from "../../img/views/SpiralAbyssCard.js";
import { queryMihoyoApi } from "../../model/mihoyo/query.js";
import { createEvent } from "alemonjs";
import { renderComponentIsHtmlToBuffer } from "jsxp";

// src/response/mihoyo/spiralAbyss.ts
/**
* 深渊 / 忘却之庭 / 虚构叙事查询
* 命令: #深渊 / #上期深渊 / #星铁深渊 / #忘却之庭
*/
const ABYSS_NAMES = {
	gs: "深境螺旋",
	sr: "忘却之庭",
	zzz: "式舆防卫战"
};
var spiralAbyss_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const userId = event.UserId;
	const text = e.MessageText ?? "";
	const game = resolveGame(text);
	if (game === "zzz") return sendCard(event, false, [[gameHelp(game)]], "绝区零暂不支持此查询。");
	const isLast = /上期|往期/.test(text);
	const fiction = text.includes("虚构叙事");
	const result = await queryMihoyoApi({
		userId,
		game,
		api: fiction ? "pureFiction" : "spiralAbyss",
		cached: false,
		query: {
			schedule_type: isLast ? 2 : 1,
			...game === "sr" ? { need_all: true } : {}
		}
	});
	if (!result.success) return sendCard(event, false, [[["登录教程", "/米游社ck帮助"], gameHelp(game)]], `[${fiction ? "虚构叙事" : ABYSS_NAMES[game]}] ${result.message}`);
	const cardData = {
		...result.data,
		game,
		fiction,
		previous: isLast,
		uid: result.uid ?? ""
	};
	const cmd = gamePrefix[game] + (fiction ? "虚构叙事" : "深渊");
	const rows = [[
		["上期", cmd + "上期"],
		["本期", cmd + "本期"],
		["角色", gamePrefix[game] + "角色"],
		gameHelp(game)
	]];
	await sendCard(event, renderComponentIsHtmlToBuffer(SpiralAbyssCard, { data: cardData }), rows);
};

export { spiralAbyss_default as default };