import { gameHelp, gamePrefix, sendCard } from "./cardReply.js";
import { resolveGame } from "../../model/mw.js";
import DailyNoteCard from "../../img/views/DailyNoteCard.js";
import { queryMihoyoApi } from "../../model/mihoyo/query.js";
import { createEvent } from "alemonjs";
import { renderComponentIsHtmlToBuffer } from "jsxp";

// src/response/mihoyo/dailyNote.ts
/**
* 体力查询
* 命令: #体力 / #原神体力 / #星铁体力 / #绝区零体力 / #树脂 / #查询体力
*/
const GAME_NAMES = {
	gs: "原神",
	sr: "星穹铁道",
	zzz: "绝区零"
};
var dailyNote_default = async (e) => {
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
		api: "dailyNote",
		cached: false
	});
	if (!result.success) return sendCard(event, false, [[["登录教程", "/米游社ck帮助"], gameHelp(game)]], `[${GAME_NAMES[game]}体力] ${result.message}`);
	const noteData = {
		...result.data,
		game,
		uid: result.uid ?? ""
	};
	const base = gamePrefix[game];
	const third = game === "sr" ? ["星琼", base + "星琼"] : [game === "zzz" ? "绳匠档案" : "探索", base + "探索"];
	const rows = [[
		["刷新", base + "体力"],
		[game === "zzz" ? "代理人" : "角色", base + "角色"],
		third,
		gameHelp(game)
	]];
	await sendCard(event, renderComponentIsHtmlToBuffer(DailyNoteCard, { data: noteData }), rows);
};

export { dailyNote_default as default };