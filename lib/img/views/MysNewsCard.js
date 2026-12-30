import { Empty, RecordFrame } from "./RecordFrame.js";
import React from "react";

// src/img/views/MysNewsCard.tsx
function MysNewsCard({ data: d }) {
	const game = d.game === "崩坏学园2" ? "bh2" : d.game === "未定事件簿" ? "nxx" : d.game === "星布谷地" ? "hyg" : d.game === "崩坏：因缘精灵" ? "hna" : d.game === "崩坏3" ? "bh3" : d.game.includes("星穹铁道") ? "sr" : d.game === "绝区零" ? "zzz" : "gs";
	const prefix = game === "bh2" ? "崩坏2" : game === "nxx" ? "未定" : game === "hyg" ? "星布" : game === "hna" ? "因缘精灵" : game === "bh3" ? "崩三" : game === "sr" ? "星铁" : game === "zzz" ? "绝区零" : "原神";
	const cover = d.cover && /* @__PURE__ */ React.createElement("img", {
		"data-optional-image": "",
		alt: "",
		src: d.cover,
		style: {
			display: "block",
			width: "100%",
			maxHeight: 340,
			objectFit: "contain",
			borderRadius: 12,
			margin: "12px auto"
		}
	});
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game,
		title: d.mode === "list" && d.published ? "活动发布日历" : d.typeName + (d.mode === "detail" ? "详情" : "速览"),
		caption: d.game
	}, d.mode === "list" && d.published && /* @__PURE__ */ React.createElement("div", { className: "box" }, "日期为米游社发帖时间，活动开放与结束时间请查看正文。"), d.mode === "detail" ? /* @__PURE__ */ React.createElement("div", { className: "box" }, /* @__PURE__ */ React.createElement("div", { style: {
		fontSize: 30,
		fontWeight: 800,
		overflowWrap: "anywhere"
	} }, d.subject), /* @__PURE__ */ React.createElement("small", null, d.author && d.author + " · ", d.date), cover, /* @__PURE__ */ React.createElement("div", { style: {
		marginTop: 18,
		paddingTop: 18,
		borderTop: "1px solid var(--line)",
		lineHeight: 1.75,
		overflowWrap: "anywhere",
		whiteSpace: "pre-wrap",
		display: "-webkit-box",
		WebkitLineClamp: 24,
		WebkitBoxOrient: "vertical",
		overflow: "hidden"
	} }, d.content || "暂无文字正文")) : d.items.length ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "calendar" }, d.items.map((n, i) => /* @__PURE__ */ React.createElement("div", {
		className: "item",
		key: i
	}, /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("span", { className: "tag" }, String(i + 1).padStart(2, "0")), /* @__PURE__ */ React.createElement("div", { style: {
		flex: 1,
		overflowWrap: "anywhere",
		fontWeight: i === 0 ? 800 : 500
	} }, n.subject, n.author && /* @__PURE__ */ React.createElement("small", { style: { display: "block" } }, "作者 · ", n.author)), /* @__PURE__ */ React.createElement("small", { style: { flexShrink: 0 } }, n.date)), i === 0 && cover))), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 15 } }, "查看第 1 条", /* @__PURE__ */ React.createElement("b", { className: "accent" }, d.firstCommand ?? "/" + prefix + d.typeName + "1"))) : /* @__PURE__ */ React.createElement(Empty, null, "暂无", d.typeName, "，请稍后再试"));
}
function newsText(d) {
	if (d.mode === "list") return [d.typeName + " · " + d.items.length + " 条", ...d.items.map((x, i) => i + 1 + ". " + x.subject.replace(/\s+/g, " ").slice(0, 60))].join("\n");
	return [
		d.subject,
		d.author,
		d.date,
		d.content.slice(0, 320) + (d.content.length > 320 ? "…" : "")
	].filter(Boolean).join("\n");
}

export { MysNewsCard as default, newsText };