import { Empty, Metrics, RecordFrame } from "./RecordFrame.js";
import React from "react";

// src/img/views/RoleCombatCard.tsx
function RoleCombatCard({ data }) {
	const run = data.has_data ? data.data?.[0] : void 0;
	const start = run?.schedule?.start_date_time;
	const end = run?.schedule?.end_date_time;
	const rounds = run?.detail?.rounds_data;
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "gs",
		title: data.previous ? "上期 · 幻想真境剧诗" : "幻想真境剧诗",
		uid: data.uid
	}, /* @__PURE__ */ React.createElement("div", { className: "battle" }, !run ? /* @__PURE__ */ React.createElement(Empty, null, data.previous ? "上期" : "本期", "暂无剧诗记录") : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", {
		className: "box split",
		style: {
			background: "linear-gradient(115deg,#3b2c50,#693847)",
			color: "#ffe5af",
			marginBottom: 12
		}
	}, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "✦ 剧场进度"), /* @__PURE__ */ React.createElement("div", { style: {
		fontSize: 19,
		marginTop: 6
	} }, start && end && start.month + " 月 " + start.day + " 日 — " + end.month + " 月 " + end.day + " 日")), /* @__PURE__ */ React.createElement("b", { style: { fontSize: 40 } }, "第 ", run.stat.max_round_id, " 幕")), /* @__PURE__ */ React.createElement(Metrics, { items: [
		["异端值", run.stat.heresy_count],
		["金币", run.stat.coin_num],
		["助战次数", run.stat.rent_cnt]
	] }), /* @__PURE__ */ React.createElement("h2", null, "演出阵容"), data.has_detail_data && rounds?.length ? /* @__PURE__ */ React.createElement("div", { className: "box" }, rounds.map((r) => /* @__PURE__ */ React.createElement("div", {
		key: r.round_id,
		className: "item row"
	}, /* @__PURE__ */ React.createElement("b", { className: "tag" }, "第 ", r.round_id, " 幕"), /* @__PURE__ */ React.createElement("div", { style: {
		flex: 1,
		display: "grid",
		gridTemplateColumns: "repeat(4,minmax(0,1fr))",
		gap: 5
	} }, r.avatars?.length ? r.avatars.map((a, i) => /* @__PURE__ */ React.createElement("div", {
		key: i,
		style: { textAlign: "center" }
	}, a.icon && /* @__PURE__ */ React.createElement("img", {
		"data-optional-image": "",
		src: a.icon,
		style: {
			width: 54,
			height: 54,
			display: "block",
			objectFit: "contain",
			margin: "0 auto",
			borderRadius: "50%",
			background: "#fffa"
		}
	}), /* @__PURE__ */ React.createElement("small", null, a.name))) : "暂无阵容"), r.is_get_medal && /* @__PURE__ */ React.createElement("b", { className: "accent" }, "✦ 勋章")))) : /* @__PURE__ */ React.createElement(Empty, null, "暂无可展示的分幕记录"))));
}

export { RoleCombatCard as default };