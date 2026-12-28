import { Grid, Metrics, Portrait, RecordFrame } from "./RecordFrame.js";
import React from "react";

// src/img/views/CaptainCard.tsx
function CaptainCard({ data: { uid, role, stats: s, preference } }) {
	const records = [
		[
			"深渊最高分",
			s?.abyss_score,
			s?.new_abyss ? [(s.new_abyss.level ?? "—") + " 段", (s.new_abyss.cup_number ?? "—") + " 杯"].join(" · ") : ""
		],
		[
			"记忆战场",
			s?.battle_field_score,
			s?.battle_field_ranking_percentage !== void 0 ? "前 " + s.battle_field_ranking_percentage + "%" : ""
		],
		[
			"逐光最高分",
			s?.god_war_max_challenge_score,
			s?.god_war_max_punish_level !== void 0 ? "难度 " + s.god_war_max_punish_level : ""
		],
		[
			"综合评价",
			preference?.comprehensive_score,
			preference?.comprehensive_rating
		]
	];
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "bh3",
		title: role?.nickname || "舰长档案",
		uid,
		server: role?.region,
		level: role?.level
	}, /* @__PURE__ */ React.createElement(Metrics, { items: [
		["活跃天数", s?.active_day_number],
		["成就", s?.achievement_number],
		["服装", s?.suit_number],
		["人偶", s?.elf_number]
	] }), /* @__PURE__ */ React.createElement("h2", null, "舰长收藏"), /* @__PURE__ */ React.createElement(Grid, { cols: 3 }, [
		[
			"装甲",
			s?.armor_number,
			"SSS",
			s?.sss_armor_number
		],
		[
			"武器",
			s?.weapon_number,
			"五星",
			s?.five_star_weapon_number
		],
		[
			"圣痕",
			s?.stigmata_number,
			"五星",
			s?.five_star_stigmata_number
		]
	].map(([label, count, rank, n]) => /* @__PURE__ */ React.createElement("div", {
		key: label,
		className: "box"
	}, /* @__PURE__ */ React.createElement("div", { className: "split" }, /* @__PURE__ */ React.createElement("b", null, label), /* @__PURE__ */ React.createElement("strong", {
		className: "accent",
		style: { fontSize: 30 }
	}, count ?? "—")), /* @__PURE__ */ React.createElement("small", null, rank, " · ", n ?? "—")))), records.some(([, value, desc]) => value !== void 0 || desc) && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "挑战与评价"), /* @__PURE__ */ React.createElement(Grid, null, records.map(([name, value, desc]) => value !== void 0 || desc ? /* @__PURE__ */ React.createElement("div", {
		className: "box",
		key: name
	}, /* @__PURE__ */ React.createElement("div", { className: "split" }, /* @__PURE__ */ React.createElement("b", null, name), desc && /* @__PURE__ */ React.createElement("span", { className: "tag" }, desc)), /* @__PURE__ */ React.createElement("strong", {
		className: "accent",
		style: { fontSize: 36 }
	}, value?.toLocaleString() ?? "—")) : null))));
}
function SuitList({ data }) {
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "bh3",
		title: "女武神装甲",
		uid: data.uid
	}, /* @__PURE__ */ React.createElement("h2", null, "装备一览", /* @__PURE__ */ React.createElement("small", { style: { marginLeft: "auto" } }, "第 ", data.page, " / ", data.pages, " 页")), /* @__PURE__ */ React.createElement(Grid, { cols: 1 }, data.suits.map(({ name, icon, level, star, gear }, i) => {
		return /* @__PURE__ */ React.createElement("div", {
			className: "box row",
			key: i
		}, /* @__PURE__ */ React.createElement(Portrait, {
			size: 86,
			src: icon,
			fallback: /* @__PURE__ */ React.createElement("b", { style: {
				display: "grid",
				placeItems: "center",
				background: "var(--line)",
				height: "100%",
				borderRadius: 14
			} }, String((data.page - 1) * 8 + i + 1).padStart(2, "0"))
		}), /* @__PURE__ */ React.createElement("div", { style: {
			minWidth: 0,
			overflowWrap: "anywhere"
		} }, /* @__PURE__ */ React.createElement("b", null, name), /* @__PURE__ */ React.createElement("span", { className: "tag" }, level), " ", star && /* @__PURE__ */ React.createElement("b", { className: "accent" }, star), /* @__PURE__ */ React.createElement("div", { style: {
			fontSize: 20,
			lineHeight: 1.55,
			marginTop: 6
		} }, gear)));
	})));
}

export { SuitList, CaptainCard as default };