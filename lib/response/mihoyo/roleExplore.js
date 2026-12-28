import { gameHelp, gamePrefix, sendCard } from "./cardReply.js";
import { resolveGame } from "../../model/mw.js";
import RoleExploreCard from "../../img/views/RoleExploreCard.js";
import { queryMihoyoApi } from "../../model/mihoyo/query.js";
import { createEvent } from "alemonjs";
import { renderComponentIsHtmlToBuffer } from "jsxp";

// src/response/mihoyo/roleExplore.ts
/**
* 探索 / 宝箱 / 成就 查询
* 命令: #探索 / #宝箱 / #成就 / #尘歌壶
*/
const GAME_NAMES = {
	gs: "原神",
	sr: "星穹铁道",
	zzz: "绝区零"
};
var roleExplore_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const userId = event.UserId;
	const text = e.MessageText ?? "";
	const game = resolveGame(text);
	const result = await queryMihoyoApi({
		userId,
		game,
		api: "index"
	});
	if (!result.success) return sendCard(event, false, [[["登录教程", "/米游社ck帮助"], gameHelp(game)]], `[${GAME_NAMES[game]}探索] ${result.message}`);
	const cardData = {
		...result.data,
		game,
		uid: result.uid ?? ""
	};
	const base = gamePrefix[game];
	const rows = [[
		[game === "zzz" ? "代理人" : "角色", base + "角色"],
		["体力", base + "体力"],
		gameHelp(game)
	]];
	await sendCard(event, renderComponentIsHtmlToBuffer(RoleExploreCard, { data: cardData }), rows);
};

export { roleExplore_default as default };