import { Meter, Portrait, RecordFrame } from "./RecordFrame.js";
import { SR_ICONS, UI_ICONS } from "../../assets/img/index.js";
import _lvy_asset_109_default from "../../_virtual/_lvy-asset_109.js";
import _lvy_asset_111_default from "../../_virtual/_lvy-asset_111.js";
import _lvy_asset_110_default from "../../_virtual/_lvy-asset_110.js";
import React from "react";

// src/img/views/LedgerCard.tsx
function LedgerCard({ data: d }) {
	const gs = d.game === "gs";
	const [main, other] = gs ? ["原石", "摩拉"] : ["星琼", "通票"];
	const m = d.month_data;
	const [current, last, rate, second, previous, change] = d.game === "gs" ? [
		d.month_data.current_primogems,
		d.month_data.last_primogems,
		d.month_data.primogem_rate,
		d.month_data.current_mora,
		d.month_data.last_mora,
		d.month_data.mora_rate
	] : [
		d.month_data.current_hcoin,
		d.month_data.last_hcoin,
		d.month_data.hcoin_rate,
		d.month_data.current_rails_pass,
		d.month_data.last_rails_pass,
		d.month_data.rails_rate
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
	}) : gs ? /* @__PURE__ */ React.createElement("div", { style: {
		width: 68,
		display: "grid",
		placeItems: "center"
	} }, /* @__PURE__ */ React.createElement("img", {
		src: _lvy_asset_109_default,
		alt: "",
		style: {
			width: 60,
			height: 60,
			borderRadius: "50%"
		}
	})) : /* @__PURE__ */ React.createElement("div", { style: {
		position: "relative",
		width: 68,
		height: 68,
		flexShrink: 0
	} }, /* @__PURE__ */ React.createElement("img", {
		src: _lvy_asset_111_default,
		alt: "",
		style: {
			position: "absolute",
			top: 0,
			right: 0,
			width: 45,
			height: 45,
			borderRadius: 10,
			boxShadow: "0 0 0 2px var(--paper)"
		}
	}), /* @__PURE__ */ React.createElement("img", {
		src: _lvy_asset_110_default,
		alt: "",
		style: {
			position: "absolute",
			bottom: 0,
			left: 0,
			width: 45,
			height: 45,
			borderRadius: 10,
			boxShadow: "0 0 0 2px var(--paper)"
		}
	})), /* @__PURE__ */ React.createElement("b", null, item.label), /* @__PURE__ */ React.createElement("strong", null, item.total?.toLocaleString() ?? "—")), /* @__PURE__ */ React.createElement("div", {
		className: "split muted",
		style: { padding: "5px 18px 14px 84px" }
	}, "上月 ", item.prev?.toLocaleString() ?? "—", /* @__PURE__ */ React.createElement("b", { className: "accent" }, "较上月 ", delta(item.percent))))), !gs && d.day_data && /* @__PURE__ */ React.createElement("div", { className: "item split" }, /* @__PURE__ */ React.createElement("span", null, "今日收入"), /* @__PURE__ */ React.createElement("b", null, d.day_data.current_hcoin, " 星琼 · ", d.day_data.current_rails_pass, " 通票")), gs && d.day_data && /* @__PURE__ */ React.createElement("div", { className: "item split" }, /* @__PURE__ */ React.createElement("span", null, "今日收入"), /* @__PURE__ */ React.createElement("b", null, d.day_data.current_primogems, " 原石 · ", d.day_data.current_mora?.toLocaleString(), " 摩拉"))), /* @__PURE__ */ React.createElement("h2", null, main, "来源"), /* @__PURE__ */ React.createElement("div", { className: "box" }, m.group_by?.length ? [...m.group_by].sort((a, b) => b.num - a.num).map((g, i) => /* @__PURE__ */ React.createElement("div", {
		key: i,
		className: "item"
	}, /* @__PURE__ */ React.createElement("div", { className: "split" }, /* @__PURE__ */ React.createElement("b", null, g.action_name || g.action), /* @__PURE__ */ React.createElement("span", null, g.num?.toLocaleString(), " ", /* @__PURE__ */ React.createElement("b", { className: "accent" }, g.percent, "%"))), /* @__PURE__ */ React.createElement(Meter, { value: g.percent }))) : "暂无来源明细"));
}

export { LedgerCard as default };