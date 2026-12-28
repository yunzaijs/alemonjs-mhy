import { Meter, Portrait, RecordFrame } from "./RecordFrame.js";
import { SR_ICONS, UI_ICONS } from "../../assets/img/index.js";
import React from "react";

// src/img/views/LedgerCard.tsx
function LedgerCard({ data: d }) {
	const gs = d.game === "gs";
	const [main, other] = gs ? ["原石", "摩拉"] : ["星琼", "通票"];
	const m = d.month_data;
	const [current, last, rate, second, previous, change] = "current_primogems" in m ? [
		m.current_primogems,
		m.last_primogems,
		m.primogem_rate,
		m.current_mora,
		m.last_mora,
		m.mora_rate
	] : [
		m.current_hcoin,
		m.last_hcoin,
		m.hcoin_rate,
		m.current_rails_pass,
		m.last_rails_pass,
		m.rails_rate
	];
	const delta = (v) => Number.isFinite(v) ? (v > 0 ? "+" : "") + v + "%" : "—";
	const month = Number(String(d.data_month).slice(-2));
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: d.game,
		title: gs ? "旅行者札记" : "开拓月历",
		uid: d.uid
	}, /* @__PURE__ */ React.createElement("h2", null, month, " 月共获得"), /* @__PURE__ */ React.createElement("div", { className: "box invoice" }, [{
		label: main,
		total: current,
		prev: last,
		percent: rate
	}, {
		label: other,
		total: second,
		prev: previous,
		percent: change
	}].map((item, i) => /* @__PURE__ */ React.createElement("div", { key: item.label }, /* @__PURE__ */ React.createElement("div", { className: "income row" }, i === 0 ? /* @__PURE__ */ React.createElement(Portrait, {
		fallback: gs ? UI_ICONS.primogem : SR_ICONS.jade,
		size: 68
	}) : gs ? /* @__PURE__ */ React.createElement("div", { className: "coin" }, "✦") : /* @__PURE__ */ React.createElement("svg", {
		width: "68",
		height: "63",
		viewBox: "0 0 68 63"
	}, /* @__PURE__ */ React.createElement("g", {
		transform: "rotate(-27 34 30)",
		stroke: "#564d47",
		strokeWidth: "2"
	}, /* @__PURE__ */ React.createElement("path", {
		d: "M5 12H63V24Q55 30 63 36V47H5V36Q13 30 5 24Z",
		fill: "#b1c9dc"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M13 17H54V42H13Z",
		fill: "#eed3a5"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M34 15L38 26L48 30L38 34L34 44L30 34L20 30L30 26Z",
		fill: "#fff"
	}))), /* @__PURE__ */ React.createElement("b", null, item.label), /* @__PURE__ */ React.createElement("strong", null, item.total?.toLocaleString() ?? "—")), /* @__PURE__ */ React.createElement("div", {
		className: "split muted",
		style: { padding: "5px 18px 14px 84px" }
	}, "上月 ", item.prev?.toLocaleString() ?? "—", /* @__PURE__ */ React.createElement("b", { className: "accent" }, "较上月 ", delta(item.percent))))), !gs && d.day_data && /* @__PURE__ */ React.createElement("div", { className: "item split" }, /* @__PURE__ */ React.createElement("span", null, "今日收入"), /* @__PURE__ */ React.createElement("b", null, d.day_data.current_hcoin, " 星琼 · ", d.day_data.current_rails_pass, " 通票")), gs && d.day_data && /* @__PURE__ */ React.createElement("div", { className: "item split" }, /* @__PURE__ */ React.createElement("span", null, "今日收入"), /* @__PURE__ */ React.createElement("b", null, d.day_data.current_primogems, " 原石 · ", d.day_data.current_mora?.toLocaleString(), " 摩拉"))), /* @__PURE__ */ React.createElement("h2", null, main, "来源"), /* @__PURE__ */ React.createElement("div", { className: "box" }, m.group_by?.length ? [...m.group_by].sort((a, b) => b.num - a.num).map((g, i) => /* @__PURE__ */ React.createElement("div", {
		key: i,
		className: "item"
	}, /* @__PURE__ */ React.createElement("div", { className: "split" }, /* @__PURE__ */ React.createElement("b", null, g.action_name || g.action), /* @__PURE__ */ React.createElement("span", null, g.num?.toLocaleString(), " ", /* @__PURE__ */ React.createElement("b", { className: "accent" }, g.percent, "%"))), /* @__PURE__ */ React.createElement(Meter, { value: g.percent }))) : "暂无来源明细"));
}

export { LedgerCard as default };