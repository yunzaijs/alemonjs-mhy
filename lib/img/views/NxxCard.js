import { RecordFrame } from "./RecordFrame.js";
import React from "react";

// src/img/views/NxxCard.tsx
function NxxCard({ data: d }) {
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "nxx",
		title: d.title,
		uid: d.uid,
		level: d.level,
		server: d.server,
		caption: "未名市 · 律师档案"
	}, /* @__PURE__ */ React.createElement("style", null, ".rec.nxx .file{background:linear-gradient(115deg,#fffaf5,#f4e9e7);border:1px solid #dfc9c2;border-radius:14px;padding:22px;color:#513649;overflow-wrap:anywhere}.rec.nxx .line{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:17px 6px}.rec.nxx .line+.line{border-top:1px solid #e4d5cf}.rec.nxx .line b{font-size:28px;text-align:right}.rec.nxx .line small{display:block;color:#856875;margin-top:5px}"), /* @__PURE__ */ React.createElement("h2", null, d.roles ? "我的角色" : d.section ?? "个人战绩"), /* @__PURE__ */ React.createElement("div", { className: "file" }, d.roles?.map((r, i) => /* @__PURE__ */ React.createElement("div", {
		className: "line",
		key: r.uid
	}, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, r.no ?? i + 1, " · ", r.name), /* @__PURE__ */ React.createElement("small", null, "UID ", r.uid, r.level ? " · Lv." + r.level : "")), /* @__PURE__ */ React.createElement("b", null, r.selected ? "当前角色" : r.available ? "可绑定" : ""))), d.items?.map(([k, v], i) => /* @__PURE__ */ React.createElement("div", {
		className: "line",
		key: i
	}, /* @__PURE__ */ React.createElement("span", null, k), /* @__PURE__ */ React.createElement("b", null, v))), d.notice && /* @__PURE__ */ React.createElement("div", {
		className: "line",
		style: { whiteSpace: "pre-line" }
	}, d.notice)));
}

export { NxxCard as default };