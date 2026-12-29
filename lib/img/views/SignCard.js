import { Metrics, RecordFrame } from "./RecordFrame.js";
import { CHARACTER_ICONS, GAME_ICONS } from "../../assets/img/index.js";
import React from "react";

// src/img/views/SignCard.tsx
function SignCard({ data }) {
	const all = data.games.flatMap((g) => g.roles);
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: data.game,
		title: "游戏签到",
		caption: data.game === "mhy" ? "今日签到 · 按游戏角色统计" : void 0,
		overview: data.game === "mhy" ? /* @__PURE__ */ React.createElement(Metrics, { items: [
			["本次成功", all.filter((r) => r.signed && !r.alreadySigned).length],
			["今日已签过", all.filter((r) => r.alreadySigned).length],
			["未成功", all.filter((r) => !r.signed).length]
		] }) : void 0
	}, data.games.map(({ id, name, roles, unavailable }) => /* @__PURE__ */ React.createElement("section", {
		key: id,
		style: { marginBottom: 22 }
	}, /* @__PURE__ */ React.createElement("h2", null, /* @__PURE__ */ React.createElement("img", {
		src: id === "gs" ? CHARACTER_ICONS.paimon : id === "sr" ? CHARACTER_ICONS.march7 : GAME_ICONS[id],
		width: 44,
		style: { borderRadius: 12 }
	}), name, !!roles.length && /* @__PURE__ */ React.createElement("small", { style: { marginLeft: "auto" } }, "已签 ", roles.filter((r) => r.signed).length, " / ", roles.length)), /* @__PURE__ */ React.createElement("div", {
		className: "box",
		style: { overflowWrap: "anywhere" }
	}, roles.length ? roles.map((role) => /* @__PURE__ */ React.createElement("div", {
		className: "item",
		key: role.uid
	}, /* @__PURE__ */ React.createElement("div", { className: "split" }, /* @__PURE__ */ React.createElement("b", null, role.nickname), /* @__PURE__ */ React.createElement("b", { style: {
		flexShrink: 0,
		color: role.signed ? "#247959" : "#bb4635"
	} }, role.alreadySigned ? "今日已签到" : role.signed ? "签到成功" : "签到失败")), /* @__PURE__ */ React.createElement("div", { className: "split" }, /* @__PURE__ */ React.createElement("small", null, "UID ", role.uid), role.signed && /* @__PURE__ */ React.createElement("small", null, "累计 ", role.totalDays, " 天")), role.signed && role.reward && /* @__PURE__ */ React.createElement("div", {
		className: "accent row",
		style: { marginTop: 10 }
	}, role.icon ? /* @__PURE__ */ React.createElement("img", {
		"data-optional-image": "",
		src: role.icon,
		alt: "",
		width: 54,
		height: 54,
		style: { objectFit: "contain" }
	}) : "✦", " 今日奖励", " ", role.reward), !role.signed && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10 } }, role.error || "请稍后重试"))) : /* @__PURE__ */ React.createElement("small", null, unavailable ? "角色列表获取失败，未执行签到" : "未绑定" + name + "角色")))));
}

export { SignCard as default };