import { residents } from "../../assets/img/stickers.js";
import { Empty, Grid, Metrics, Portrait, RecordFrame } from "./RecordFrame.js";
import React from "react";

// src/img/views/PlanetCard.tsx
function PlanetCard({ data }) {
	const { planet: p, cmd } = data;
	const overview = ![
		"居邻",
		"收藏",
		"图鉴进度"
	].includes(cmd);
	const colors = [
		"#eb914b",
		"#69a753",
		"#d2677f",
		"#34a99f",
		"#9369c0",
		"#4789be"
	];
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "hyg",
		title: p.name,
		uid: p.uid,
		server: [p.galaxy, p.land].filter(Boolean).join(" · ")
	}, overview && /* @__PURE__ */ React.createElement(Metrics, { items: [
		["入住天数", p.days],
		["露卡树等级", p.tree],
		["房屋评分", p.house],
		["入住居邻", p.neighbors?.length]
	] }), (overview || cmd === "居邻") && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "入住居邻", p.neighbors && /* @__PURE__ */ React.createElement("small", { style: { marginLeft: "auto" } }, p.neighbors.length, " 位")), p.neighbors?.length ? /* @__PURE__ */ React.createElement(Grid, { cols: 3 }, p.neighbors.map((n, i) => /* @__PURE__ */ React.createElement("div", {
		className: "box row",
		key: i,
		style: {
			padding: "13px 12px",
			gap: 10,
			overflowWrap: "anywhere"
		}
	}, /* @__PURE__ */ React.createElement(Portrait, {
		size: 58,
		src: n.icon,
		fallback: residents.get(n.name) ?? /* @__PURE__ */ React.createElement("b", { style: {
			background: colors[i % 6],
			color: "white",
			borderRadius: "50%",
			display: "grid",
			placeItems: "center",
			width: 58,
			height: 58,
			flexShrink: 0,
			boxShadow: "inset 0 -4px #0001"
		} }, Array.from(n.name)[0])
	}), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, n.name), cmd === "居邻" && /* @__PURE__ */ React.createElement("div", { style: {
		color: "#a14a57",
		fontSize: 19
	} }, "♥ ", n.favor ?? "—"))))) : /* @__PURE__ */ React.createElement(Empty, null, p.neighbors ? "暂无居邻" : "居邻数据暂不可用")), cmd !== "居邻" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "万象收藏", /* @__PURE__ */ React.createElement("small", { style: { marginLeft: "auto" } }, "已收集 ", p.current ?? "—", " / ", p.total ?? "—")), /* @__PURE__ */ React.createElement("div", {
		className: "box",
		style: {
			display: "grid",
			gridTemplateColumns: "160px 1fr",
			alignItems: "center",
			gap: 26
		}
	}, /* @__PURE__ */ React.createElement("div", { style: {
		display: "grid",
		justifyItems: "center",
		gap: 10
	} }, /* @__PURE__ */ React.createElement("div", { style: {
		background: "conic-gradient(#39aa8c " + (p.percent ?? 0) + "%,#dceee4 0)",
		width: 152,
		height: 152,
		padding: 13,
		borderRadius: "50%"
	} }, /* @__PURE__ */ React.createElement("b", {
		className: "accent",
		style: {
			background: "#fff",
			width: "100%",
			height: "100%",
			display: "grid",
			placeItems: "center",
			fontSize: 27,
			borderRadius: "50%"
		}
	}, p.percent === null ? "—" : p.percent + "%")), /* @__PURE__ */ React.createElement("small", null, "图鉴进度")), /* @__PURE__ */ React.createElement("div", null, p.items.map((item, i) => /* @__PURE__ */ React.createElement("div", {
		key: i,
		style: {
			display: "grid",
			gridTemplateColumns: "auto 1fr auto",
			alignItems: "center",
			gap: 12,
			padding: "10px 0",
			fontSize: 21
		}
	}, /* @__PURE__ */ React.createElement("span", null, item.name), /* @__PURE__ */ React.createElement("div", { style: {
		background: "#deeee5",
		borderRadius: 9,
		overflow: "hidden"
	} }, /* @__PURE__ */ React.createElement("div", { style: {
		height: 12,
		background: colors[i % 6],
		borderRadius: 9,
		width: (item.total ? Math.min(100, (item.current ?? 0) * 100 / item.total) : 0) + "%"
	} })), /* @__PURE__ */ React.createElement("b", null, item.current ?? "—", " / ", item.total ?? "—"))), !p.items.length && /* @__PURE__ */ React.createElement("small", null, "暂无分类进度")))));
}

export { PlanetCard as default };