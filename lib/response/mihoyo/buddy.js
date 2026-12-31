import { prepareIcons } from "../../model/mihoyo/artwork.js";
import { gameHelp, paging, queryFailure, sendCard } from "./cardReply.js";
import BuddyCard, { buddyPage } from "../../img/views/BuddyCard.js";
import { queryMihoyoApi } from "../../model/mihoyo/query.js";
import { renderComponentIsHtmlToBuffer } from "../../model/renderCard.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/buddy.ts
/**
* 邦布查询（绝区零）
* 命令: /邦布
*/
var buddy_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const userId = event.UserId;
	const result = await queryMihoyoApi({
		userId,
		game: "zzz",
		api: "buddy"
	});
	if (!result.success) return queryFailure(event, "zzz", e.MessageText.trim(), `[邦布] ${result.message}`);
	const cardData = {
		uid: result.uid ?? "",
		list: result.data.list ?? [],
		command: e.MessageText
	};
	await prepareIcons(buddyPage(cardData).items, "buddy");
	const rows = [paging("/邦布", buddyPage(cardData)), [
		["代理人", "/绝区零角色"],
		["电量", "/绝区零电量"],
		gameHelp("zzz")
	]];
	await sendCard(event, renderComponentIsHtmlToBuffer(BuddyCard, { data: cardData }), rows, ["邦布 · 共 " + cardData.list.length + " 只", ...buddyPage(cardData).items.map((b) => (b.name || b.name_mi18n) + " Lv." + b.level)].join("\n"));
};

export { buddy_default as default };