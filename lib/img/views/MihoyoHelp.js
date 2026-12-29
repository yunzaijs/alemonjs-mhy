import { BG_IMAGES, UI_ICONS } from "../../assets/img/index.js";
import HTML from "./HTML.js";
import GenshinHelp from "./GenshinHelp.js";
import GameHelp from "./GameHelp.js";
import { AccountHelp, ServiceHeader, serviceStyles } from "./ServiceHelp.js";
import { community, navigationGames } from "../../constants/gameDirectory.js";
import { GameScene } from "./GameScene.js";
import ExtraHelp from "./ExtraHelp.js";
import React from "react";

// src/img/views/MihoyoHelp.tsx
const scenes = {
	gs: BG_IMAGES.bgGs,
	sr: BG_IMAGES.bgSr,
	zzz: BG_IMAGES.bgZzz
};
const services = [
	[
		UI_ICONS.miyoushe,
		"账号中心",
		"/米游社帮助"
	],
	[
		UI_ICONS.bind,
		"登录教程",
		"/米游社ck帮助"
	],
	[
		UI_ICONS.primogem,
		"充值教程",
		"/米游社充值记录帮助"
	]
];
function Hub() {
	return /* @__PURE__ */ React.createElement(HTML, { style: {
		width: "1000px",
		margin: 0
	} }, /* @__PURE__ */ React.createElement("style", { dangerouslySetInnerHTML: { __html: serviceStyles } }), /* @__PURE__ */ React.createElement("div", { className: "mys" }, /* @__PURE__ */ React.createElement(ServiceHeader, {
		title: "米哈游助手",
		subtitle: "选择游戏或服务，发送对应指令",
		tag: "游戏导航"
	}), /* @__PURE__ */ React.createElement("main", null, navigationGames.map(({ id, name, desc, color, command }, i) => /* @__PURE__ */ React.createElement("div", {
		key: name,
		className: "banner",
		style: { background: color }
	}, id === "gs" || id === "sr" || id === "zzz" ? /* @__PURE__ */ React.createElement("img", {
		src: scenes[id],
		style: {
			objectPosition: "50% 26%",
			width: id === "sr" ? "55%" : "69%"
		}
	}) : /* @__PURE__ */ React.createElement(GameScene, { game: id }), /* @__PURE__ */ React.createElement("div", { style: {
		position: "absolute",
		inset: 0,
		background: `linear-gradient(90deg,${color} 15%,${color}f5 40%,transparent 65%)`
	} }), /* @__PURE__ */ React.createElement("div", { style: { position: "relative" } }, /* @__PURE__ */ React.createElement("div", { style: {
		display: "flex",
		alignItems: "center",
		gap: 18
	} }, /* @__PURE__ */ React.createElement("strong", { style: { fontSize: 37 } }, name), /* @__PURE__ */ React.createElement("span", { style: {
		font: "italic 22px Georgia",
		opacity: .68
	} }, " / 0", i + 1)), /* @__PURE__ */ React.createElement("div", { style: {
		fontSize: 21,
		color: "#f1f5ff",
		margin: "2px 0 12px"
	} }, desc), /* @__PURE__ */ React.createElement("b", { style: {
		background: "#ffffff",
		color
	} }, command)))), /* @__PURE__ */ React.createElement("section", { className: "line" }, /* @__PURE__ */ React.createElement("strong", null, community.name), /* @__PURE__ */ React.createElement("span", null, community.desc), /* @__PURE__ */ React.createElement("b", null, community.command)), /* @__PURE__ */ React.createElement("section", {
		className: "line",
		style: { marginTop: 14 }
	}, /* @__PURE__ */ React.createElement("strong", null, "跨游戏"), /* @__PURE__ */ React.createElement("b", null, "/米哈游便签"), /* @__PURE__ */ React.createElement("b", null, "/全部签到")), /* @__PURE__ */ React.createElement("h2", null, "米游社服务"), /* @__PURE__ */ React.createElement("div", { className: "tools" }, services.map(([icon, label, cmd]) => /* @__PURE__ */ React.createElement("div", { key: cmd }, /* @__PURE__ */ React.createElement("strong", null, /* @__PURE__ */ React.createElement("img", { src: icon }), label), /* @__PURE__ */ React.createElement("b", null, cmd)))), /* @__PURE__ */ React.createElement("footer", null, "首次使用，请私聊机器人发送 ", /* @__PURE__ */ React.createElement("b", null, "/米游社扫码登录")))));
}
function MihoyoHelp({ data }) {
	const game = data?.game ?? "hub";
	switch (game) {
		case "bh3":
		case "bh2":
		case "hyg":
		case "nxx":
		case "hna": return /* @__PURE__ */ React.createElement(ExtraHelp, {
			game,
			master: data?.master
		});
		case "hub": return /* @__PURE__ */ React.createElement(Hub, null);
		case "gs": return /* @__PURE__ */ React.createElement(GenshinHelp, { full: data?.full });
		case "mhy": return /* @__PURE__ */ React.createElement(AccountHelp, null);
		default: return /* @__PURE__ */ React.createElement(GameHelp, { game });
	}
}

export { MihoyoHelp as default };