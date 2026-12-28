import { Empty, Grid, RecordFrame } from "./RecordFrame.js";
import { UI_ICONS } from "../../assets/img/index.js";
import React from "react";

// src/img/views/SevenSaintsCard.tsx
function Cards({ cards, offset = 0 }) {
	return cards.length ? /* @__PURE__ */ React.createElement(Grid, null, cards.map((c, i) => /* @__PURE__ */ React.createElement("div", {
		className: "box row",
		key: i,
		style: {
			padding: "9px 12px",
			gap: 10
		}
	}, c.icon ? /* @__PURE__ */ React.createElement("img", {
		"data-optional-image": "",
		src: c.icon,
		width: 52,
		height: 66,
		style: {
			objectFit: "contain",
			flexShrink: 0
		}
	}) : /* @__PURE__ */ React.createElement("span", {
		className: "accent",
		style: { fontSize: 18 }
	}, String(offset + i + 1).padStart(2, "0")), /* @__PURE__ */ React.createElement("b", { style: {
		flex: 1,
		fontSize: 23,
		overflowWrap: "anywhere"
	} }, c.name || "未知卡牌"), /* @__PURE__ */ React.createElement("b", { className: "tag" }, "×", c.num ?? 1)))) : /* @__PURE__ */ React.createElement(Empty, null, "暂无卡牌数据");
}
function SevenSaintsCard({ data: d }) {
	const detail = d.kind === "牌组详情";
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "gs",
		title: "七圣召唤 · " + d.kind,
		uid: d.uid
	}, detail && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", {
		className: "box row",
		style: { overflowWrap: "anywhere" }
	}, /* @__PURE__ */ React.createElement("img", {
		src: UI_ICONS.tcg,
		width: 76
	}), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("b", null, d.deck.name || "牌组 " + d.deck.id), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, d.player))), /* @__PURE__ */ React.createElement("span", { className: "tag" }, "编号 ", d.deck.id)), /* @__PURE__ */ React.createElement("h2", null, "角色牌"), d.deck.avatar_cards?.length ? /* @__PURE__ */ React.createElement(Grid, { cols: 3 }, d.deck.avatar_cards.map((a, i) => /* @__PURE__ */ React.createElement("div", {
		className: "box",
		key: i,
		style: {
			textAlign: "center",
			background: "linear-gradient(145deg,#3b4a6a,#222c45)",
			color: "#fff2d2",
			overflowWrap: "anywhere"
		}
	}, a.icon ? /* @__PURE__ */ React.createElement("img", {
		"data-optional-image": "",
		src: a.icon,
		style: {
			height: 145,
			width: "100%",
			objectFit: "contain",
			display: "block",
			marginBottom: 8
		}
	}) : /* @__PURE__ */ React.createElement("div", { style: {
		fontSize: 18,
		color: "#e9c286"
	} }, "✦ 0", i + 1, " ✦"), /* @__PURE__ */ React.createElement("b", null, a.name || "未知")))) : /* @__PURE__ */ React.createElement(Empty, null, "暂无角色牌")), /* @__PURE__ */ React.createElement("h2", null, detail ? "行动牌" : d.kind, " · ", d.total, " 项", /* @__PURE__ */ React.createElement("small", { style: { marginLeft: "auto" } }, "第 ", d.page, " / ", d.pages, " 页")), d.kind === "牌组列表" ? d.decks.length ? /* @__PURE__ */ React.createElement("div", { className: "grid" }, d.decks.map((deck) => /* @__PURE__ */ React.createElement("div", {
		className: "box",
		key: deck.id,
		style: { overflowWrap: "anywhere" }
	}, /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("span", { className: "tag" }, deck.id), /* @__PURE__ */ React.createElement("b", { style: { flex: 1 } }, deck.name || "未命名牌组"), deck.avatar_cards?.slice(0, 3).map((a, j) => a.icon ? /* @__PURE__ */ React.createElement("img", {
		key: j,
		"data-optional-image": "",
		src: a.icon,
		style: {
			height: 76,
			width: 54,
			objectFit: "contain"
		}
	}) : null)), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, deck.avatar_cards?.map((c) => c.name).join(" · ") || "暂无角色牌"), /* @__PURE__ */ React.createElement("small", { className: "accent" }, "/原神七圣查询牌组", deck.id)))) : /* @__PURE__ */ React.createElement(Empty, null, "暂无牌组") : /* @__PURE__ */ React.createElement(Cards, {
		cards: d.cards,
		offset: (d.page - 1) * 16
	}));
}
const cardLimit = 16;

export { cardLimit, SevenSaintsCard as default };