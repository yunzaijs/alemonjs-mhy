import { Empty, Grid, Metrics, Portrait, RecordFrame } from "./RecordFrame.js";
import { paginate } from "./shared.js";
import React from "react";

// src/img/views/WeaponCard.tsx
function weaponPage({ avatars, filterText }) {
	const rarity = /五星|5星/.test(filterText) ? 5 : /四星|4星/.test(filterText) ? 4 : 0;
	const all = (avatars ?? []).filter((a) => a.weapon?.rarity > 1);
	const sorted = all.filter((a) => !rarity || a.weapon.rarity === rarity).sort(({ weapon: a }, { weapon: b }) => b.rarity - a.rarity || b.level - a.level || b.affix_level - a.affix_level);
	return {
		...paginate(sorted, filterText),
		all,
		rarity,
		total: sorted.length
	};
}
function WeaponCard({ data }) {
	const { items, page, pages, all, rarity, total } = weaponPage(data);
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "gs",
		title: "武器图鉴",
		uid: data.uid,
		overview: /* @__PURE__ */ React.createElement(Metrics, { items: [
			["已装备", all.length],
			["五星", all.filter((a) => a.weapon.rarity === 5).length],
			["四星", all.filter((a) => a.weapon.rarity === 4).length]
		] })
	}, /* @__PURE__ */ React.createElement("h2", null, rarity ? rarity + " 星" : "全部武器", " · ", total, " 件 ", page, " / ", pages, " 页"), items.length ? /* @__PURE__ */ React.createElement(Grid, null, items.map(({ weapon: w, name, id }) => /* @__PURE__ */ React.createElement("div", {
		key: id,
		className: "box row",
		style: { padding: 13 }
	}, /* @__PURE__ */ React.createElement("div", { style: {
		borderRadius: 10,
		overflow: "hidden",
		background: w.rarity === 5 ? "#bc8854" : w.rarity === 4 ? "#9272b4" : "#5b91b5"
	} }, /* @__PURE__ */ React.createElement(Portrait, {
		src: w.icon,
		fallback: /* @__PURE__ */ React.createElement("div", { style: {
			display: "grid",
			placeItems: "center",
			height: "100%",
			color: "#fff",
			background: "linear-gradient(140deg,#fff2,#0003)",
			border: "4px double #ffefc988",
			fontWeight: 800,
			fontSize: 22
		} }, w.type_name || Array.from(w.name || "武器").slice(0, 2).join("")),
		size: 82
	})), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("b", { style: {
		display: "block",
		overflowWrap: "anywhere",
		lineHeight: 1.3
	} }, w.name), /* @__PURE__ */ React.createElement("div", { style: {
		color: w.rarity === 5 ? "#a9691c" : w.rarity === 4 ? "#7745ad" : "#276ba2",
		fontSize: 19
	} }, "★".repeat(w.rarity), " · 精", w.affix_level), /* @__PURE__ */ React.createElement("small", null, "Lv.", w.level, " · ", name))))) : /* @__PURE__ */ React.createElement(Empty, null, "暂无符合条件的武器"));
}

export { WeaponCard as default, weaponPage };