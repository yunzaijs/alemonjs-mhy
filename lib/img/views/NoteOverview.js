import { Metrics, RecordFrame } from "./RecordFrame.js";
import { GAME_ICONS } from "../../assets/img/index.js";
import { formatRecoverAt, noteMeter } from "./DailyNoteCard.js";
import { mihoyoConstants } from "../../constants/mihoyo.js";
import React from "react";

// src/img/views/NoteOverview.tsx
const themes = {
	gs: [
		"#f5efe4",
		"#39445a",
		"#a47a41",
		"✦ 每日委托"
	],
	sr: [
		"#eeeeef",
		"#24242a",
		"#b2701b",
		"每日实训"
	],
	zzz: [
		"#1d1e20",
		"#ffffff",
		"#ffdf00",
		"今日活跃"
	],
	bh3: [
		"#e4f4ff",
		"#153756",
		"#0575c2",
		"训练值"
	]
};
function summarizeNote({ game, note: d, error }) {
	if (!d) return {
		game,
		error: error || "暂不可用"
	};
	const [label, , cur, max, time] = noteMeter(d);
	if (!(Number.isFinite(cur) && cur >= 0 && Number.isFinite(max) && max > 0)) return {
		game,
		error: "暂未返回体力数据"
	};
	const [done, total] = d.game === "gs" ? [d.finished_task_num, d.total_task_num] : d.game === "zzz" ? [d.vitality?.current, d.vitality?.max] : [d.current_train_score, d.max_train_score];
	return {
		game,
		label,
		cur,
		max,
		full: cur >= max,
		task: Number.isFinite(done) && total > 0 ? done + " / " + total : "—",
		recover: cur >= max ? "已回满" : time > 0 ? formatRecoverAt(time) + " 回满" : "恢复时间未知"
	};
}
function NoteOverview({ data }) {
	const notes = data.map((d) => ({
		...summarizeNote(d),
		nickname: d.nickname
	}));
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "mhy",
		title: "实时便签",
		caption: notes[0]?.nickname ? "米哈游助手 · 本人绑定角色" : "米哈游助手 · 当前角色",
		overview: /* @__PURE__ */ React.createElement(Metrics, { items: [
			["已获取", notes.filter((x) => !x.error).length],
			["已回满", notes.filter((x) => x.full).length],
			["待处理", notes.filter((x) => x.error).length]
		] })
	}, /* @__PURE__ */ React.createElement("h2", null, "今日体力"), notes.map((n) => {
		const [bg, ink, tint, task] = themes[n.game];
		return /* @__PURE__ */ React.createElement("section", {
			key: n.nickname ?? n.game,
			style: {
				position: "relative",
				overflow: "hidden",
				background: bg,
				color: ink,
				padding: "22px 26px",
				marginBottom: 18,
				borderRadius: n.game === "sr" ? 4 : 20,
				border: "2px solid " + tint + "55"
			}
		}, n.game === "sr" && /* @__PURE__ */ React.createElement("div", { style: {
			position: "absolute",
			top: -20,
			right: -22,
			width: 90,
			height: 55,
			background: "#cbb995",
			transform: "rotate(45deg)"
		} }), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("img", {
			width: 58,
			height: 58,
			src: GAME_ICONS[n.game],
			style: { borderRadius: 15 }
		}), /* @__PURE__ */ React.createElement("b", { style: { fontSize: 28 } }, mihoyoConstants.games[n.game].name, " ", n.nickname), /* @__PURE__ */ React.createElement("b", { style: {
			marginLeft: "auto",
			padding: "6px 14px",
			borderRadius: 12,
			color: n.full ? bg : tint,
			background: n.full ? tint : "transparent"
		} }, n.recover)), n.cur === void 0 ? /* @__PURE__ */ React.createElement("div", { style: { marginTop: 14 } }, n.error) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", {
			className: "split",
			style: { margin: "16px 0 10px" }
		}, /* @__PURE__ */ React.createElement("span", null, n.label, " ", /* @__PURE__ */ React.createElement("b", { style: {
			fontSize: 36,
			color: tint
		} }, n.cur), " / ", n.max), /* @__PURE__ */ React.createElement("span", null, task, " ", /* @__PURE__ */ React.createElement("b", null, n.task))), /* @__PURE__ */ React.createElement("div", { style: {
			borderRadius: 9,
			background: ink + "22",
			overflow: "hidden"
		} }, /* @__PURE__ */ React.createElement("div", { style: {
			height: 10,
			width: Math.min(100, n.cur / n.max * 100) + "%",
			background: tint
		} }))));
	}));
}
function noteText(entries) {
	return entries.map((entry) => {
		const s = summarizeNote(entry), d = entry.note;
		const title = [{
			gs: "原神",
			sr: "星铁",
			zzz: "绝区零",
			bh3: "崩坏3"
		}[entry.game], entry.nickname].filter(Boolean).join(" · ");
		if (s.error || !d) return title + "\n" + (s.error || "暂不可用");
		return [
			title,
			s.label + " " + s.cur + " / " + s.max,
			s.recover,
			themes[entry.game][3] + " " + s.task,
			d.game === "gs" && Number.isFinite(d.current_expedition_num) && "探索派遣 " + d.current_expedition_num + " / " + d.max_expedition_num,
			d.game === "gs" && Number.isFinite(d.current_home_coin) && "洞天财瓮 " + d.current_home_coin + " / " + d.max_home_coin,
			d.game === "sr" && Number.isFinite(d.current_reserve_stamina) && "储备开拓力 " + d.current_reserve_stamina
		].filter(Boolean).join("\n");
	}).join("\n\n");
}

export { NoteOverview as default, noteText, summarizeNote };