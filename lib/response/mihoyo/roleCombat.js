import { prepareIcons } from "../../model/mihoyo/artwork.js";
import { gameHelp, sendCard } from "./cardReply.js";
import RoleCombatCard from "../../img/views/RoleCombatCard.js";
import { queryMihoyoApi } from "../../model/mihoyo/query.js";
import { createEvent } from "alemonjs";
import { renderComponentIsHtmlToBuffer } from "jsxp";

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
	if (!result.success) return sendCard(event, false, [[["登录教程", "/米游社ck帮助"], gameHelp("gs")]], `[剧诗] ${result.message}`);
	const cardData = {
		...result.data,
		uid: result.uid ?? ""
	};
	if (cardData.has_data && cardData.has_detail_data) await prepareIcons(cardData.data?.[0]?.detail?.rounds_data?.flatMap((r) => r.avatars ?? []) ?? [], "gs");
	const rows = [[
		["深境螺旋", "/原神深渊"],
		["角色", "/原神角色"],
		gameHelp("gs")
	]];
	await sendCard(event, renderComponentIsHtmlToBuffer(RoleCombatCard, { data: cardData }), rows);
};

export { roleCombat_default as default };