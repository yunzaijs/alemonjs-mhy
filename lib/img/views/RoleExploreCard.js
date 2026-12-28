import { ELEMENT_ICONS, REGION_ICONS, UI_ICONS } from "../../assets/img/index.js";
import { Grid, Meter, Metrics, Portrait, RecordFrame } from "./RecordFrame.js";
import React from "react";

// src/img/views/RoleExploreCard.tsx
function RoleExploreCard({ data: d }) {
	if (d.game === "zzz") return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: d.game,
		uid: d.uid,
		title: "绳匠档案",
		overview: /* @__PURE__ */ React.createElement(Metrics, { items: [
			["活跃天数", d.stats.active_days],
			["成就", d.stats.achievement_count],
			["代理人", d.stats.avatar_num],
			["邦布", d.stats.buddy_num]
		] })
	}, /* @__PURE__ */ React.createElement("div", { className: "box" }, /* @__PURE__ */ React.createElement("small", null, "绳匠等级称号"), /* @__PURE__ */ React.createElement("div", { className: "big accent" }, d.stats.world_level_name || "暂无称号")), /* @__PURE__ */ React.createElement("h2", null, "式舆防卫战"), /* @__PURE__ */ React.createElement("div", { className: "box split" }, "本期进度", /* @__PURE__ */ React.createElement("b", { className: "accent" }, "第 ", d.stats.cur_period_zone_layer_count, " 层")));
	if (d.game === "sr") return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: d.game,
		uid: d.uid,
		title: "开拓档案",
		overview: /* @__PURE__ */ React.createElement(Metrics, { items: [
			["活跃天数", d.stats.active_days],
			["成就", d.stats.achievement_num],
			["宝箱", d.stats.chest_num],
			["角色", d.stats.avatar_num]
		] })
	}, /* @__PURE__ */ React.createElement("h2", null, "忘却之庭"), /* @__PURE__ */ React.createElement("div", { className: "box split" }, "通关进度", /* @__PURE__ */ React.createElement("b", null, d.stats.abyss_process || "暂无记录")));
	const s = d.stats;
	const chests = [
		s.luxurious_chest_number,
		s.precious_chest_number,
		s.exquisite_chest_number,
		s.common_chest_number,
		s.magic_chest_number
	];
	const eyes = [
		s.anemoculus_number,
		s.geoculus_number,
		s.electroculus_number,
		s.dendroculus_number,
		s.hydroculus_number,
		s.pyroculus_number
	];
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "gs",
		title: "世界探索",
		uid: d.uid,
		overview: /* @__PURE__ */ React.createElement(Metrics, { items: [
			["累计宝箱", chests.reduce((a, b) => a + (b || 0), 0)],
			["成就", s.achievement_number],
			["角色", s.avatar_number]
		] })
	}, !!d.world_explorations?.length && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "地区探索度"), /* @__PURE__ */ React.createElement(Grid, null, d.world_explorations?.map((w) => /* @__PURE__ */ React.createElement("div", {
		className: "region",
		key: w.name
	}, /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("div", { style: {
		background: "#ffffff10",
		borderRadius: "50%",
		padding: 6
	} }, /* @__PURE__ */ React.createElement(Portrait, {
		fallback: REGION_ICONS[w.name] || UI_ICONS.guide,
		size: 44
	})), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("div", { className: "split" }, /* @__PURE__ */ React.createElement("b", null, w.name), /* @__PURE__ */ React.createElement("b", { className: "accent" }, w.exploration_percentage / 10, "%")), /* @__PURE__ */ React.createElement(Meter, { value: w.exploration_percentage / 10 }))), !!w.level && /* @__PURE__ */ React.createElement("small", null, "声望 Lv.", w.level), w.offerings?.map((o) => /* @__PURE__ */ React.createElement("small", { key: o.name }, " ", "· ", o.name, " ", o.level)))))), /* @__PURE__ */ React.createElement("h2", null, "神瞳收藏"), /* @__PURE__ */ React.createElement(Grid, { cols: 3 }, [
		"风",
		"岩",
		"雷",
		"草",
		"水",
		"火"
	].map((v, i) => /* @__PURE__ */ React.createElement("div", {
		key: v,
		className: "box split"
	}, /* @__PURE__ */ React.createElement("img", {
		width: "34",
		src: ELEMENT_ICONS[v]
	}), v, /* @__PURE__ */ React.createElement("b", null, eyes[i] ?? "—")))), /* @__PURE__ */ React.createElement("h2", null, "宝箱统计"), /* @__PURE__ */ React.createElement(Metrics, { items: [
		"华丽",
		"珍贵",
		"精致",
		"普通",
		"奇馈"
	].map((n, i) => [n, chests[i]]) }), !!d.homes?.length && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "尘歌壶"), d.homes.map((h) => /* @__PURE__ */ React.createElement("div", {
		className: "box split",
		key: h.name
	}, /* @__PURE__ */ React.createElement("b", null, h.name, " Lv.", h.level), /* @__PURE__ */ React.createElement("span", null, "仙力 ", h.comfort_num, " · 摆设 ", h.item_num)))));
}

export { RoleExploreCard as default };