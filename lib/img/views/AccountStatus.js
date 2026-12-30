import { GAME_ICONS } from "../../assets/img/index.js";
import { mihoyoConstants } from "../../constants/mihoyo.js";
import { Grid, RecordFrame } from "./RecordFrame.js";
import React from "react";

// src/img/views/AccountStatus.tsx
function AccountStatus({ data }) {
	const normal = data.roles.filter((r) => r.message === "正常").length;
	const inactive = data.roles.filter((r) => !r.uid).length;
	const attention = data.roles.length - normal - inactive;
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "mhy",
		title: "米哈游账号状态",
		caption: "仅本人可见 · 当前登录与角色核验"
	}, /* @__PURE__ */ React.createElement("h2", null, "登录凭据"), /* @__PURE__ */ React.createElement(Grid, null, [["Cookie", data.login], ["Stoken", data.token]].map(([name, state]) => /* @__PURE__ */ React.createElement("div", {
		className: "box",
		key: name
	}, /* @__PURE__ */ React.createElement("div", { style: {
		fontSize: 21,
		color: "#567692",
		marginBottom: 8
	} }, name), /* @__PURE__ */ React.createElement("strong", { style: {
		fontSize: 24,
		color: "#175785",
		overflowWrap: "anywhere"
	} }, state)))), data.roles.length ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "当前角色登录状态", " ", /* @__PURE__ */ React.createElement("small", { style: {
		fontSize: 20,
		color: "#577793",
		marginLeft: "auto"
	} }, [
		normal + " 正常",
		attention && attention + " 待处理",
		inactive && inactive + " 未选择"
	].filter(Boolean).join(" · "))), /* @__PURE__ */ React.createElement("div", { className: "box" }, data.roles.map(({ game, uid, message }, i) => /* @__PURE__ */ React.createElement("div", {
		key: i,
		style: {
			display: "flex",
			alignItems: "center",
			padding: "15px 0",
			gap: 15,
			borderTop: i ? "1px solid #d8e6f1" : "none"
		}
	}, /* @__PURE__ */ React.createElement("img", {
		src: GAME_ICONS[game],
		width: 58,
		height: 58,
		style: { borderRadius: 15 }
	}), /* @__PURE__ */ React.createElement("div", { style: { minWidth: 224 } }, /* @__PURE__ */ React.createElement("strong", { style: { fontSize: 23 } }, mihoyoConstants.games[game].name), uid && /* @__PURE__ */ React.createElement("div", { style: {
		fontSize: 19,
		color: "#627993"
	} }, "UID ", uid)), /* @__PURE__ */ React.createElement("b", { style: {
		marginLeft: "auto",
		fontSize: 21,
		color: message === "正常" ? "#117861" : uid ? "#9b5022" : "#667989",
		textAlign: "right",
		overflowWrap: "anywhere"
	} }, message))))) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "连接游戏账号"), /* @__PURE__ */ React.createElement("div", { className: "box" }, "请私聊机器人发送 ", /* @__PURE__ */ React.createElement("b", null, "/米游社扫码登录"), "，用米游社 App 扫码确认。")));
}

export { AccountStatus as default };