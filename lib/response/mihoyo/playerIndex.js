import { prepareIcons } from "../../model/mihoyo/artwork.js";
import { gameHelp, gamePrefix, queryFailure, sendCard } from "./cardReply.js";
import { resolveGame } from "../../model/mw.js";
import PlayerIndexCard, { featured } from "../../img/views/PlayerIndexCard.js";
import { queryMihoyoApi } from "../../model/mihoyo/query.js";
import { renderComponentIsHtmlToBuffer } from "../../model/renderCard.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/playerIndex.ts
/**
* 账号角色概览
* 命令: #角色 / #原神角色 / #星铁角色 / #绝区零角色
*/
const GAME_NAMES = {
	gs: "原神",
	sr: "星穹铁道",
	zzz: "绝区零"
};
var playerIndex_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const userId = event.UserId;
	const text = e.MessageText ?? "";
	const game = resolveGame(text);
	if (game === "bh3") return;
	const result = await queryMihoyoApi({
		userId,
		game,
		api: "index"
	});
	if (!result.success) return queryFailure(event, game, e.MessageText.trim(), `[${GAME_NAMES[game]}角色] ${result.message}`);
	const cardData = {
		...result.data,
		game,
		uid: result.uid ?? ""
	};
	const top = featured(cardData);
	const lead = top[0];
	const avatar = { icon: cardData.role?.avatar };
	await Promise.all([
		prepareIcons(top, game),
		prepareIcons([avatar]),
		lead && "weapon" in lead && lead.weapon && prepareIcons([lead.weapon], "weapon")
	]);
	if (cardData.role) cardData.role = {
		...cardData.role,
		avatar: avatar.icon
	};
	const base = gamePrefix[game];
	const rows = [[
		["体力", base + "体力"],
		game === "zzz" ? ["邦布", "/邦布"] : ["战绩", base + "深渊"],
		game === "gs" ? ["武器", "/原神武器"] : game === "sr" ? ["虚构叙事", "/星铁虚构叙事"] : ["绳匠档案", "/绝区零探索"],
		gameHelp(game)
	]];
	await sendCard(event, renderComponentIsHtmlToBuffer(PlayerIndexCard, { data: cardData }), rows, [
		"UID " + cardData.uid,
		cardData.game === "gs" ? "活跃 " + cardData.stats?.active_day_number + " 天 · 成就 " + cardData.stats?.achievement_number + " · 角色 " + cardData.stats?.avatar_number : "活跃 " + cardData.stats?.active_days + " 天 · 成就 " + (cardData.game === "sr" ? cardData.stats?.achievement_num : cardData.stats?.achievement_count) + " · 角色 " + cardData.stats?.avatar_num,
		...top.map((a) => ("name" in a ? a.name : a.name_mi18n) + " Lv." + a.level)
	].join("\n"));
};

export { playerIndex_default as default };