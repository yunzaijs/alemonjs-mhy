import { Meter, RecordFrame } from "./RecordFrame.js";
import React from "react";

// src/img/views/ResourceReport.tsx
function ResourceReport({ data: d }) {
	const nap = d.game === "zzz";
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: d.game,
		title: d.title,
		uid: d.uid
	}, /* @__PURE__ */ React.createElement("h2", null, nap ? "本月获取" : "资源快照"), /* @__PURE__ */ React.createElement("div", { className: "box" }, d.items.map((r, i) => /* @__PURE__ */ React.createElement("div", {
		key: r.name + i,
		style: {
			padding: "14px 4px",
			borderTop: i ? "1px solid #9b94b343" : ""
		}
	}, /* @__PURE__ */ React.createElement("div", { style: {
		display: "flex",
		alignItems: "center",
		gap: 16,
		marginBottom: r.max ? 12 : 0
	} }, /* @__PURE__ */ React.createElement("b", { style: {
		background: nap ? "#ffe000" : "var(--accent)",
		color: nap ? "#131313" : "white",
		padding: "3px 10px",
		borderRadius: 6,
		fontSize: 18
	} }, String(i + 1).padStart(2, "0")), /* @__PURE__ */ React.createElement("strong", { style: {
		flex: 1,
		fontSize: 25
	} }, r.name), /* @__PURE__ */ React.createElement("strong", { style: {
		fontSize: 36,
		color: nap ? "#ffe000" : "var(--accent)"
	} }, r.count.toLocaleString("zh-CN"), r.max ? /* @__PURE__ */ React.createElement("small", null, " / ", r.max) : null)), r.max ? /* @__PURE__ */ React.createElement(Meter, {
		value: r.count,
		max: r.max
	}) : null)), !d.items.length && /* @__PURE__ */ React.createElement("strong", null, "米游社本次未返回体力或资源数值"), /* @__PURE__ */ React.createElement("div", {
		className: "muted",
		style: {
			marginTop: 12,
			fontSize: 19
		}
	}, d.subtitle)), !!d.facts?.length && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "档案记录"), /* @__PURE__ */ React.createElement("div", { className: "box" }, d.facts.map(([k, v]) => /* @__PURE__ */ React.createElement("div", {
		key: k,
		style: {
			display: "flex",
			justifyContent: "space-between",
			padding: 10
		}
	}, /* @__PURE__ */ React.createElement("span", null, k), /* @__PURE__ */ React.createElement("b", null, v))))));
}

export { ResourceReport as default };