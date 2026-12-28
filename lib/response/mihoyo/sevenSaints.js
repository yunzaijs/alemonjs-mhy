import { gameHelp, sendCard } from "./cardReply.js";
import { sendResult } from "./resultReply.js";
import { queryMihoyoApi } from "../../model/mihoyo/query.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/sevenSaints.ts
/**
* 七圣召唤查询
* 命令: /原神七圣查询牌组 / #七圣召唤查询牌组列表 / /原神七圣查询牌组1
*       /原神七圣查询角色牌 / /原神七圣查询行动牌
*/
var sevenSaints_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const userId = event.UserId;
	const text = e.MessageText ?? "";
	const actions = [[
		["牌组", "/原神七圣查询牌组列表"],
		["角色牌", "/原神七圣查询角色牌"],
		["行动牌", "/原神七圣查询行动牌"],
		gameHelp("gs")
	]];
	const game = "gs";
	if (/(角色|行动).*(牌|卡)/.test(text)) {
		const needAvatar = text.includes("角色");
		const result = await queryMihoyoApi({
			userId,
			game,
			api: "gcgCardList",
			query: {
				need_avatar: needAvatar ? "true" : "false",
				need_action: needAvatar ? "false" : "true",
				need_map: "false"
			}
		});
		if (!result.success) return sendCard(event, false, actions, `[七圣召唤] ${result.message}`);
		else {
			const cards = result.data?.card_list ?? result.data?.avatar_card_list ?? result.data?.action_card_list ?? [];
			const lines = [`【七圣召唤·${needAvatar ? "角色" : "行动"}卡牌】 UID:${result.uid}`, ""];
			if (cards.length === 0) lines.push("暂无卡牌数据");
			else {
				const display = cards.slice(0, 30);
				for (const card of display) lines.push(`${card.name ?? "未知"} ×${card.num ?? 0}`);
				if (cards.length > 30) lines.push(`...共${cards.length}张`);
			}
			return sendResult(event, "gs", "七圣召唤", lines.join("\n"), actions);
		}
	} else {
		const result = await queryMihoyoApi({
			userId,
			game,
			api: "deckList"
		});
		if (!result.success) return sendCard(event, false, actions, `[七圣召唤] ${result.message}`);
		else {
			const deckList = result.data?.deck_list ?? [];
			const nickname = result.data?.nickname ?? "";
			const level = result.data?.level ?? 0;
			const idMatch = text.match(/([0-9]{1,2})/);
			if (idMatch && !text.includes("列表")) {
				const deckId = idMatch[1];
				const deck = deckList.find((d) => String(d.id) === deckId);
				if (!deck) return sendCard(event, false, actions, `无牌组${deckId}，请查看 /原神七圣查询牌组列表`);
				else {
					const avatars = (deck.avatar_cards ?? []).map((c) => c.name ?? "?");
					const actionCards = (deck.action_cards ?? []).map((c) => `${c.name ?? "?"} ×${c.num ?? 1}`);
					const lines = [
						`【七圣召唤·牌组详情】 ${nickname} Lv.${level}`,
						"",
						`牌组${deck.id}: ${deck.name ?? ""}`,
						"",
						"角色卡:",
						...avatars.map((n) => `  ${n}`),
						"",
						"行动卡:",
						...actionCards.map((n) => `  ${n}`)
					];
					return sendResult(event, "gs", "七圣召唤", lines.join("\n"), actions);
				}
			} else {
				const lines = [`【七圣召唤·牌组列表】 ${nickname} Lv.${level}`, ""];
				if (deckList.length === 0) lines.push("暂无牌组");
				else for (const deck of deckList) {
					const avatarNames = (deck.avatar_cards ?? []).map((c) => c.name ?? "?").join("、");
					lines.push(`${deck.id}. ${deck.name ?? "牌组"} [${avatarNames}]`);
				}
				lines.push("", "查看详情: /原神七圣查询牌组1");
				return sendResult(event, "gs", "七圣召唤", lines.join("\n"), actions);
			}
		}
	}
};

export { sevenSaints_default as default };