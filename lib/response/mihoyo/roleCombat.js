import { battlePeriod, battleQuery } from "../../model/mihoyo/battle.js";
import { prepareIcons } from "../../model/mihoyo/artwork.js";
import { gameHelp, queryFailure, sendCard } from "./cardReply.js";
import RoleCombatCard from "../../img/views/RoleCombatCard.js";
import { queryMihoyoApi } from "../../model/mihoyo/query.js";
import { renderComponentIsHtmlToBuffer } from "../../model/renderCard.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/roleCombat.ts
/**
* 幻想真境剧诗
* 命令: #剧诗 / #幻想真境剧诗
*/
var roleCombat_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const userId = event.UserId;
	const result = await queryMihoyoApi({
		userId,
		game: "gs",
		api: "roleCombat",
		query: { need_detail: true }
	});
	if (!result.success) return queryFailure(event, "gs", e.MessageText.trim(), `[剧诗] ${result.message}`);
	const { previous } = battleQuery(e.MessageText ?? "");
	const source = result.data;
	const run = battlePeriod(source.data, previous);
	const cardData = {
		previous,
		uid: result.uid ?? "",
		data: run ? [run] : [],
		has_data: !!run?.stat && (run.has_data ?? source.has_data ?? true),
		has_detail_data: run?.has_detail_data ?? source.has_detail_data ?? !!run?.detail?.rounds_data?.length
	};
	if (cardData.has_data && cardData.has_detail_data) await prepareIcons(cardData.data?.[0]?.detail?.rounds_data?.flatMap((r) => r.avatars ?? []) ?? [], "gs");
	const rows = [[["本期", "/原神剧诗"], ["上期", "/原神上期剧诗"]], [
		["深境螺旋", "/原神深渊"],
		["角色", "/原神角色"],
		gameHelp("gs")
	]];
	await sendCard(event, renderComponentIsHtmlToBuffer(RoleCombatCard, { data: cardData }), rows, (cardData.previous ? "上期" : "本期") + " · 幻想真境剧诗\n" + (run?.stat ? "第 " + run.stat.max_round_id + " 幕\n助战 " + (run.stat.rent_cnt ?? "—") + " 次 · 金币 " + (run.stat.coin_num ?? "—") : "暂无记录"));
};

export { roleCombat_default as default };