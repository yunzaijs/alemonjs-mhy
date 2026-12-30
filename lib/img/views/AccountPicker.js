import { resolveMihoyoRegion } from "../../model/mihoyo/region.js";
import { RecordFrame } from "./RecordFrame.js";
import { GAME_ICONS } from "../../assets/img/index.js";
import React from "react";

// src/img/views/AccountPicker.tsx
function AccountPicker({ data: d }) {
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: d.game,
		title: d.title,
		caption: d.login + " · 第 " + d.page + " / " + d.pages + " 页"
	}, /* @__PURE__ */ React.createElement("h2", null, "绑定角色", d.summary && /* @__PURE__ */ React.createElement("span", {
		className: "accent",
		style: {
			float: "right",
			fontSize: 21
		}
	}, d.summary)), /* @__PURE__ */ React.createElement("div", { className: "box" }, d.rows.map(({ uid, index, selected }, i) => /* @__PURE__ */ React.createElement("div", {
		key: uid,
		style: {
			display: "flex",
			alignItems: "center",
			gap: 18,
			padding: "19px 8px",
			borderTop: i ? "1px solid #99897044" : void 0
		}
	}, /* @__PURE__ */ React.createElement("img", {
		src: GAME_ICONS[d.game],
		width: 54,
		height: 54,
		style: { borderRadius: 14 }
	}), /* @__PURE__ */ React.createElement("b", { style: {
		fontSize: 24,
		opacity: .68
	} }, String(index).padStart(2, "0")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", { style: {
		fontSize: 30,
		letterSpacing: 1
	} }, "UID ", uid), (d.game === "gs" || d.game === "sr" || d.game === "zzz") && /* @__PURE__ */ React.createElement("div", { style: {
		fontSize: 18,
		opacity: .76
	} }, regionLabel(uid, d.game))), /* @__PURE__ */ React.createElement("b", {
		className: "accent",
		style: {
			marginLeft: "auto",
			fontSize: 21
		}
	}, index === 1 ? "当前角色" : selected ? "已选序号" : "切换 " + index)))));
}
function regionLabel(uid, game) {
	const { server, type } = resolveMihoyoRegion(uid, game);
	if (type === "global") return "国际服";
	if (game === "gs") return server === "cn_qd01" ? "世界树" : "天空岛";
	return server.includes("_qd") ? "渠道服" : "国服";
}

export { AccountPicker as default };