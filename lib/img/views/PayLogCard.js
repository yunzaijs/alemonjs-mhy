import { Metrics, RecordFrame } from "./RecordFrame.js";
import { estimateNote, estimateValue } from "../../model/mihoyo/payLog.js";
import React from "react";

// src/img/views/PayLogCard.tsx
function PayLogCard({ data }) {
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "gs",
		title: "充值记录",
		uid: data.uid,
		server: "客服链接授权角色"
	}, /* @__PURE__ */ React.createElement(Metrics, { items: [
		["创世结晶", data.crystal.toLocaleString("zh-CN")],
		["收入记录", data.records + " 条"],
		["估算金额", estimateValue(data)]
	] }), /* @__PURE__ */ React.createElement("div", { style: {
		fontSize: 21,
		color: "var(--accent)",
		marginTop: 16,
		textAlign: "center"
	} }, estimateNote(data)));
}

export { PayLogCard as default };