import { Empty, Grid, Portrait, RecordFrame, UnitBadge } from "./RecordFrame.js";
import { paginate } from "./shared.js";
import React from "react";

// src/img/views/BuddyCard.tsx
function buddyPage({ list, command }) {
	const sorted = [...list ?? []].sort((a, b) => String(b.rarity).localeCompare(String(a.rarity)) || b.level - a.level || b.star - a.star);
	return paginate(sorted, command ?? "", 12);
}
function BuddyCard({ data }) {
	const { items, page, pages } = buddyPage(data);
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "zzz",
		title: "邦布图鉴",
		uid: data.uid
	}, /* @__PURE__ */ React.createElement("h2", null, "已收集 ", data.list?.length ?? 0, " 只 ", page, " / ", pages, " 页"), items.length ? /* @__PURE__ */ React.createElement(Grid, { cols: 4 }, items.map((b, i) => /* @__PURE__ */ React.createElement("div", {
		key: i,
		className: "agent",
		style: {
			textAlign: "center",
			padding: 8
		}
	}, /* @__PURE__ */ React.createElement("div", { className: "split" }, /* @__PURE__ */ React.createElement("b", {
		className: "tag",
		style: { background: b.rarity === "S" ? "#ffbd45" : "#c5acf8" }
	}, b.rarity), /* @__PURE__ */ React.createElement("small", null, "Lv.", b.level)), /* @__PURE__ */ React.createElement("div", { style: {
		display: "flex",
		justifyContent: "center",
		margin: "4px 0"
	} }, /* @__PURE__ */ React.createElement(Portrait, {
		src: b.icon ?? b.avatar,
		fallback: /* @__PURE__ */ React.createElement(UnitBadge, {
			name: b.name || b.name_mi18n,
			high: b.rarity === "S",
			size: 125,
			buddy: true
		}),
		size: 125
	})), /* @__PURE__ */ React.createElement("b", null, b.name || b.name_mi18n), /* @__PURE__ */ React.createElement("div", {
		className: "accent",
		style: { fontSize: 18 }
	}, "★".repeat(Math.min(5, Math.max(0, b.star || 0))))))) : /* @__PURE__ */ React.createElement(Empty, null, "暂无邦布记录"));
}

export { buddyPage, BuddyCard as default };