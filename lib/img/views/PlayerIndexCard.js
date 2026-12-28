import { Empty, Grid, Meter, Metrics, NameBadge, Portrait, RecordFrame, UnitBadge } from "./RecordFrame.js";
import { ELEMENT_ICONS, REGION_ICONS, UI_ICONS } from "../../assets/img/index.js";
import React from "react";

// src/img/views/PlayerIndexCard.tsx
function featured(d) {
	return [...(d.game === "gs" ? d.avatars : d.avatar_list) ?? []].sort((a, b) => b.level - a.level || Number(b.rarity) - Number(a.rarity)).slice(0, d.game === "zzz" ? 12 : 10);
}
function PlayerIndexCard({ data: d }) {
	const gs = d.game === "gs";
	const title = d.role?.nickname || (d.game === "zzz" ? "代理人名片" : "角色名片");
	const cards = featured(d).map((a) => ({
		name: "name_mi18n" in a ? a.name_mi18n || a.full_name_mi18n || ("name" in a ? String(a.name) : "未知") : a.name,
		src: a.icon ?? (a.avatar_icon || a.role_square_url || a.image_url),
		fallback: gs && "element" in a && ELEMENT_ICONS[a.element],
		rank: "actived_constellation_num" in a ? a.actived_constellation_num + " 命" : (a.rank ?? 0) + (d.game === "sr" ? " 星魂" : " 影画"),
		level: a.level,
		rarity: a.rarity,
		fetter: "fetter" in a ? a.fetter : void 0,
		weapon: gs && "weapon" in a ? a.weapon : void 0,
		element: gs && "element" in a ? a.element : void 0
	}));
	const lead = cards[0];
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		title,
		portrait: d.role?.avatar || lead?.src,
		level: d.role?.level,
		server: d.role?.region_name,
		game: d.game,
		uid: d.uid,
		overview: /* @__PURE__ */ React.createElement(Metrics, { items: gs ? [
			["活跃天数", d.stats.active_day_number],
			["成就", d.stats.achievement_number],
			["角色", d.stats.avatar_number],
			["深渊", d.stats.spiral_abyss]
		] : d.game === "sr" ? [
			["活跃天数", d.stats.active_days],
			["成就", d.stats.achievement_num],
			["角色", d.stats.avatar_num],
			["宝箱", d.stats.chest_num]
		] : [
			["活跃天数", d.stats.active_days],
			["成就", d.stats.achievement_count],
			["代理人", d.stats.avatar_num],
			["邦布", d.stats.buddy_num]
		] })
	}, /* @__PURE__ */ React.createElement("h2", null, d.game === "zzz" ? "我的代理人" : "我的角色", lead && /* @__PURE__ */ React.createElement("small", { style: {
		marginLeft: "auto",
		fontWeight: 500
	} }, "等级前 ", cards.length, " 位")), !lead ? /* @__PURE__ */ React.createElement(Empty, null, "暂无公开角色") : d.game === "zzz" ? /* @__PURE__ */ React.createElement(Grid, { cols: 4 }, cards.map((a, i) => /* @__PURE__ */ React.createElement("div", {
		className: "agent unit",
		key: i
	}, /* @__PURE__ */ React.createElement(Portrait, {
		src: a.src,
		fallback: /* @__PURE__ */ React.createElement(UnitBadge, {
			name: a.name,
			high: a.rarity === "S" || Number(a.rarity) === 5,
			size: 160
		}),
		size: 160
	}), /* @__PURE__ */ React.createElement("b", {
		className: "rank",
		style: { color: a.rarity === "S" ? "#ff9100" : "#e275ff" }
	}, a.rarity), /* @__PURE__ */ React.createElement("span", { className: "cinema" }, a.rank), /* @__PURE__ */ React.createElement("div", { className: "unitName" }, /* @__PURE__ */ React.createElement("b", { className: "cut" }, a.name), /* @__PURE__ */ React.createElement("small", null, "Lv.", a.level))))) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "faces" }, cards.map((a, i) => /* @__PURE__ */ React.createElement(Portrait, {
		key: i,
		src: a.src,
		fallback: a.fallback || /* @__PURE__ */ React.createElement(NameBadge, {
			name: a.name,
			high: Number(a.rarity) === 5
		}),
		size: Math.min(79, Math.floor(655 / cards.length))
	}))), /* @__PURE__ */ React.createElement("div", { className: "box focusRole" }, /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("strong", { style: { fontSize: 29 } }, lead.name), lead.element && ELEMENT_ICONS[lead.element] && /* @__PURE__ */ React.createElement("img", {
		src: ELEMENT_ICONS[lead.element],
		width: 30
	}), /* @__PURE__ */ React.createElement("span", { className: "tag" }, "Lv.", lead.level), /* @__PURE__ */ React.createElement("span", { className: "tag" }, lead.rank), lead.fetter !== void 0 && /* @__PURE__ */ React.createElement("b", {
		className: "accent",
		style: { marginLeft: "auto" }
	}, "好感 ", lead.fetter)), lead.weapon?.name && /* @__PURE__ */ React.createElement("div", { className: "row equipment" }, /* @__PURE__ */ React.createElement(Portrait, {
		src: lead.weapon.icon,
		fallback: UI_ICONS.weapon,
		size: 73
	}), /* @__PURE__ */ React.createElement("b", null, lead.weapon.name), /* @__PURE__ */ React.createElement("span", null, "Lv.", lead.weapon.level), typeof lead.weapon.affix_level === "number" && /* @__PURE__ */ React.createElement("small", null, "精炼 ", lead.weapon.affix_level, " 阶")), cards.length > 1 && /* @__PURE__ */ React.createElement("div", { className: "listSheet" }, cards.slice(1).map((a, i) => /* @__PURE__ */ React.createElement("div", { key: i }, /* @__PURE__ */ React.createElement("b", { className: "cut" }, a.name), /* @__PURE__ */ React.createElement("span", null, "Lv.", a.level), /* @__PURE__ */ React.createElement("span", null, a.rank), a.fetter !== void 0 && /* @__PURE__ */ React.createElement("small", null, "好感 ", a.fetter)))))), gs && !!d.world_explorations?.length && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "世界探索"), /* @__PURE__ */ React.createElement(Grid, null, [...d.world_explorations].sort((a, b) => b.exploration_percentage - a.exploration_percentage).slice(0, 8).map((w) => /* @__PURE__ */ React.createElement("div", {
		className: "region row",
		key: w.name
	}, REGION_ICONS[w.name] && /* @__PURE__ */ React.createElement("img", {
		src: REGION_ICONS[w.name],
		width: 60
	}), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("div", { className: "split" }, w.name, /* @__PURE__ */ React.createElement("b", null, w.exploration_percentage / 10, "%")), /* @__PURE__ */ React.createElement(Meter, { value: w.exploration_percentage / 10 })))))), !gs && /* @__PURE__ */ React.createElement("div", {
		className: "box split",
		style: { marginTop: 12 }
	}, /* @__PURE__ */ React.createElement("span", null, d.game === "sr" ? "忘却之庭" : "式舆防卫战"), /* @__PURE__ */ React.createElement("b", null, d.game === "sr" ? d.stats.abyss_process : "第 " + d.stats.cur_period_zone_layer_count + " 层")));
}

export { PlayerIndexCard as default, featured };