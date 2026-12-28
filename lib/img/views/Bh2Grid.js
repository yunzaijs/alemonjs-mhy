import { RecordFrame } from "./RecordFrame.js";
import React from "react";

// src/img/views/Bh2Grid.tsx
function Bh2Grid({ data }) {
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "bh2",
		title: data.title
	}, /* @__PURE__ */ React.createElement("div", {
		className: "box",
		style: { overflowWrap: "anywhere" }
	}, data.lines.map((line, i) => /* @__PURE__ */ React.createElement("div", {
		className: "item",
		key: i,
		style: { fontSize: 21 }
	}, line)), /* @__PURE__ */ React.createElement("div", { style: {
		display: "grid",
		gap: 10,
		gridTemplateColumns: "repeat(" + data.columns + ",minmax(0,1fr))",
		padding: "14px 0"
	} }, data.tiles.map((tile, i) => /* @__PURE__ */ React.createElement("div", {
		key: i,
		style: {
			borderRadius: 14,
			background: "linear-gradient(155deg,#fff,#f5e9fe)",
			border: "2px solid #decdf5",
			boxShadow: "0 3px #dfd1ec",
			textAlign: "center",
			padding: 9,
			overflowWrap: "anywhere"
		}
	}, tile.picture && /* @__PURE__ */ React.createElement("img", {
		"data-optional-image": "",
		src: tile.picture,
		style: {
			display: "block",
			width: "100%",
			height: 112,
			objectFit: "contain",
			borderRadius: 10,
			marginBottom: 6
		}
	}), /* @__PURE__ */ React.createElement("div", { style: {
		color: "#76457e",
		fontSize: 18,
		fontWeight: 700
	} }, tile.label), /* @__PURE__ */ React.createElement("strong", { style: { fontSize: 19 } }, tile.name))))));
}
function SchoolAccounts({ data }) {
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "bh2",
		title: data.title
	}, /* @__PURE__ */ React.createElement("div", { className: "grid" }, data.roles.map((role) => /* @__PURE__ */ React.createElement("div", {
		className: "box",
		key: role.game_uid,
		style: { overflowWrap: "anywhere" }
	}, /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 27 } }, role.nickname || "学员"), /* @__PURE__ */ React.createElement("span", { className: "tag" }, "Lv.", role.level ?? "—"), String(role.game_uid) === data.active && /* @__PURE__ */ React.createElement("span", { style: {
		marginLeft: "auto",
		background: "#7448a7",
		color: "white",
		borderRadius: 16,
		padding: "3px 12px",
		flexShrink: 0
	} }, "当前")), /* @__PURE__ */ React.createElement("div", {
		className: "split",
		style: { marginTop: 10 }
	}, /* @__PURE__ */ React.createElement("small", null, role.region_name || role.region), /* @__PURE__ */ React.createElement("b", { className: "accent" }, "UID ", role.game_uid))))));
}

export { SchoolAccounts, Bh2Grid as default };