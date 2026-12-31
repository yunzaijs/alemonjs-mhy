import { abyssFloor } from "../../model/mihoyo/battle.js";
import { prepareIcons } from "../../model/mihoyo/artwork.js";
import { resolveGame } from "../../model/mw.js";
import { paginate } from "../../img/views/shared.js";
import { gameHelp, gamePrefix, paging, queryFailure, sendCard } from "./cardReply.js";
import SpiralAbyssCard, { highFloors } from "../../img/views/SpiralAbyssCard.js";
import { queryMihoyoApi } from "../../model/mihoyo/query.js";
import { renderComponentIsHtmlToBuffer } from "../../model/renderCard.js";
import { createEvent } from "alemonjs";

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
	if (!result.success) return queryFailure(event, game, e.MessageText.trim(), `[${fiction ? "虚构叙事" : ABYSS_NAMES[game]}] ${result.message}`);
	const selectedFloor = game === "gs" ? abyssFloor(text) : void 0;
	const cardData = {
		...result.data,
		selectedFloor,
		game,
		fiction,
		previous: isLast,
		uid: result.uid ?? ""
	};
	const cmd = gamePrefix[game] + (fiction ? "虚构叙事" : "深渊");
	const page = cardData.game === "sr" ? paginate(cardData.all_floor_detail ?? [], text, 4) : void 0;
	if (page && cardData.game === "sr") cardData.all_floor_detail = page.items;
	if (cardData.game === "sr") await prepareIcons(cardData.all_floor_detail.flatMap((f) => [
		f.node_1,
		f.node_2,
		f.node_3
	].flatMap((n) => n?.avatars ?? [])), "sr");
	else await prepareIcons(highFloors(cardData).flatMap(({ rooms }) => rooms.flatMap((r) => r.battles.flatMap((b) => b.avatars ?? []))), "gs");
	const suffix = selectedFloor ? selectedFloor + "层" : "";
	const rows = [
		game === "gs" ? [
			9,
			10,
			11,
			12
		].map((n) => [String(n), cmd + (isLast ? "上期" : "") + n + "层"]) : [],
		page ? paging(cmd + (isLast ? "上期" : "本期"), page) : [],
		[
			["上期", cmd + "上期" + suffix],
			["本期", cmd + "本期" + suffix],
			selectedFloor ? ["总览", cmd + (isLast ? "上期" : "")] : ["角色", gamePrefix[game] + "角色"],
			gameHelp(game)
		]
	];
	await sendCard(event, renderComponentIsHtmlToBuffer(SpiralAbyssCard, { data: {
		...cardData,
		page: page?.page,
		pages: page?.pages
	} }), rows, (isLast ? "上期" : "本期") + " · " + cmd.slice(1) + "\n" + (cardData.game === "gs" ? "最高 " + (cardData.max_floor || "—") + " · 渊星 " + (cardData.total_star ?? "—") + (selectedFloor ? "\n第 " + selectedFloor + " 层 · " + (cardData.floors?.find((f) => f.index === selectedFloor)?.star ?? "—") + " 星" : "") : "星数 " + (cardData.star_num ?? cardData.total_stars ?? "—") + " · 挑战 " + (cardData.battle_num ?? cardData.total_battles ?? "—") + " 次"));
};

export { spiralAbyss_default as default };