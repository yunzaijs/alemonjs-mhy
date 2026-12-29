import { Meter, Metrics, RecordFrame } from "./RecordFrame.js";
import { UI_ICONS } from "../../assets/img/index.js";
import { ledgerState } from "../../model/mihoyo/ledgerHistory.js";
import React from "react";

// src/img/views/ServiceReports.tsx
const number = (n) => n.toLocaleString("zh-CN");
function IncomeReport({ data: d }) {
	const sr = d.game === "sr", coin = sr ? "星琼" : "原石", extra = sr ? "通票" : "摩拉";
	const valid = d.months.filter((m) => m.amount !== void 0);
	const sum = (key) => valid.length ? number(valid.reduce((n, m) => n + (m[key] ?? 0), 0)) : "—";
	const peak = Math.max(1, ...valid.map((m) => m.amount ?? 0));
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: d.game,
		title: coin + "统计",
		caption: d.title + " · 已收录月份",
		uid: d.uid,
		overview: /* @__PURE__ */ React.createElement(Metrics, { items: [
			[coin + "合计", sum("amount")],
			[extra + "合计", sum("extra")],
			["收录月份", valid.length + " / " + d.months.length]
		] })
	}, /* @__PURE__ */ React.createElement("h2", null, sr ? "开拓月历" : "旅行者札记", /* @__PURE__ */ React.createElement("small", { style: { marginLeft: "auto" } }, d.title)), /* @__PURE__ */ React.createElement("div", { className: "box" }, /* @__PURE__ */ React.createElement("div", { style: {
		display: "grid",
		gridTemplateColumns: "145px 1fr 150px",
		textAlign: "right",
		padding: "0 16px 12px"
	} }, /* @__PURE__ */ React.createElement("small", { style: { textAlign: "left" } }, "月份"), /* @__PURE__ */ React.createElement("small", null, coin, "收入"), /* @__PURE__ */ React.createElement("small", null, extra, "收入")), d.months.map((m) => /* @__PURE__ */ React.createElement("div", {
		key: m.year + "-" + m.month,
		className: "item",
		style: {
			display: "grid",
			alignItems: "center",
			gridTemplateColumns: "145px 1fr 150px"
		}
	}, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, m.year, ".", String(m.month).padStart(2, "0")), m.at && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", { style: {
		display: "block",
		fontSize: 17
	} }, ledgerState(m, m.at)), /* @__PURE__ */ React.createElement("small", { style: { fontSize: 16 } }, m.stored ? "存于" : "更新", " ", new Date(m.at + 288e5).toISOString().slice(5, 10)))), m.amount === void 0 ? /* @__PURE__ */ React.createElement("small", { style: { textAlign: "right" } }, "未收录") : /* @__PURE__ */ React.createElement("div", { style: { textAlign: "right" } }, /* @__PURE__ */ React.createElement("b", {
		className: "accent",
		style: { fontSize: 27 }
	}, number(m.amount)), /* @__PURE__ */ React.createElement(Meter, {
		value: m.amount,
		max: peak
	})), /* @__PURE__ */ React.createElement("b", { style: { textAlign: "right" } }, m.extra === void 0 ? "—" : number(m.extra))))), /* @__PURE__ */ React.createElement("div", {
		className: "muted",
		style: { marginTop: 16 }
	}, "北京时间 · 月中快照仅含采集时的累计收入，未收录月份不计入合计。"));
}
function CoinReport({ data: d }) {
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "mhy",
		title: "米游币任务",
		caption: "米游社 · 今日进度",
		overview: /* @__PURE__ */ React.createElement(Metrics, { items: [["当前余额", number(d.balance)], ["今日还可获取", number(d.left)]] })
	}, /* @__PURE__ */ React.createElement("h2", null, "每日任务"), /* @__PURE__ */ React.createElement("div", { className: "box" }, /* @__PURE__ */ React.createElement("div", {
		className: "row",
		style: {
			background: "linear-gradient(115deg,#166ede,#33b9ed)",
			color: "white",
			padding: 24,
			borderRadius: 18,
			marginBottom: 14
		}
	}, /* @__PURE__ */ React.createElement("img", {
		src: UI_ICONS.miyoushe,
		width: 76,
		style: { borderRadius: 16 }
	}), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 32 } }, d.left ? "还可获得 " + d.left + " 米游币" : "今日可领积分已用完"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 19 } }, "余额与进度来自当前登录账号"))), d.tasks.length ? d.tasks.map((r, i) => /* @__PURE__ */ React.createElement("div", {
		key: i,
		className: "item"
	}, /* @__PURE__ */ React.createElement("div", { className: "split" }, /* @__PURE__ */ React.createElement("b", null, r.name), /* @__PURE__ */ React.createElement("b", { style: { color: r.done ? "#247959" : "#226ec4" } }, r.done ? "已完成" : r.current !== void 0 && r.max !== void 0 ? r.current + " / " + r.max : r.done === false ? "未完成" : "—")), r.max !== void 0 && r.max > 0 && r.current !== void 0 && /* @__PURE__ */ React.createElement(Meter, {
		value: r.current,
		max: r.max
	}))) : /* @__PURE__ */ React.createElement("div", { className: "item" }, "接口未提供任务明细")), /* @__PURE__ */ React.createElement("div", {
		className: "muted",
		style: { marginTop: 18 }
	}, "仅查询任务状态，不会执行签到、浏览或点赞。"));
}

export { CoinReport, IncomeReport };