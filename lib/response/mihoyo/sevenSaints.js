import { prepareIcons } from "../../model/mihoyo/artwork.js";
import { renderComponentIsHtmlToBuffer } from "../../model/renderCard.js";
import { queryMihoyoApi } from "../../model/mihoyo/query.js";
import { paginate } from "../../img/views/shared.js";
import SevenSaintsCard, { cardLimit } from "../../img/views/SevenSaintsCard.js";
import { gameHelp, paging, sendCard } from "./cardReply.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/sevenSaints.ts
const base = "/原神七圣查询";
var sevenSaints_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const text = (e.MessageText ?? "").trim();
	const actions = [[
		["牌组", base + "牌组列表"],
		["角色牌", base + "角色牌"],
		["行动牌", base + "行动牌"],
		gameHelp("gs")
	]];
	const list = /(角色|行动).*(牌|卡)/.test(text);
	const role = text.includes("角色");
	const result = await queryMihoyoApi({
		userId: event.UserId,
		game: "gs",
		...list ? {
			api: "gcgCardList",
			query: {
				need_avatar: String(role),
				need_action: String(!role),
				need_map: "false"
			}
		} : { api: "deckList" }
	});
	if (!result.success) return sendCard(event, false, actions, "[七圣召唤] " + result.message);
	const uid = result.uid ?? "";
	async function reply(data, cmd, lines) {
		if (data.kind === "牌组列表") await prepareIcons(data.decks.flatMap((deck) => deck.avatar_cards ?? []), "characterCard");
		else await Promise.all([prepareIcons(data.cards, data.kind === "角色牌" ? "characterCard" : "actionCard"), data.kind === "牌组详情" && prepareIcons(data.deck.avatar_cards ?? [], "characterCard")]);
		const fallback = ["七圣召唤 · " + data.kind + " " + data.page + "/" + data.pages, ...lines].join("\n");
		return sendCard(event, renderComponentIsHtmlToBuffer(SevenSaintsCard, { data }), [paging(base + cmd, data), ...actions], fallback);
	}
	if (list) {
		const cards = result.data?.card_list ?? (role ? result.data?.avatar_card_list : result.data?.action_card_list) ?? [];
		const kind = role ? "角色牌" : "行动牌";
		const { page, pages, items } = paginate(cards, text, 16);
		return reply({
			uid,
			kind,
			page,
			pages,
			total: cards.length,
			cards: items
		}, kind, items.map(cardLine));
	}
	const decks = result.data?.deck_list ?? [];
	const id = text.includes("列表") ? void 0 : text.match(/\d+/)?.[0];
	if (!id) {
		const { items, page, pages } = paginate(decks, text, 6);
		return reply({
			uid,
			kind: "牌组列表",
			page,
			pages,
			total: decks.length,
			decks: items
		}, "牌组列表", items.map((d) => d.id + ". " + (d.name || "牌组") + " " + (d.avatar_cards ?? []).map((a) => a.name).join("、")));
	}
	const deck = decks.find((d) => String(d.id) === id);
	if (!deck) return sendCard(event, false, actions, "无牌组" + id + "，请查看 /原神七圣查询牌组列表");
	const cards = deck.action_cards ?? [];
	const { items, page, pages } = paginate(cards, text.match(/页(\d+)$/)?.[1] ?? "", 16);
	return reply({
		uid,
		kind: "牌组详情",
		player: [result.data?.nickname, result.data?.level ? "Lv." + result.data.level : ""].filter(Boolean).join(" · "),
		deck,
		cards: items,
		total: cards.length,
		page,
		pages
	}, "牌组" + id + "页", [
		deck.name || "牌组" + id,
		(deck.avatar_cards ?? []).map((a) => a.name).join("、"),
		...items.map(cardLine)
	]);
};
function cardLine(c) {
	return (c.name || "未知卡牌") + " ×" + (c.num ?? 1);
}

export { sevenSaints_default as default };