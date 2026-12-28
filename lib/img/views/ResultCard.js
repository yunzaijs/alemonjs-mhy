import { RecordFrame } from "./RecordFrame.js";
import React from "react";

// src/img/views/ResultCard.tsx
function ResultCard({ data }) {
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: data.game,
		title: data.title
	}, /* @__PURE__ */ React.createElement("div", {
		className: "box",
		style: { overflowWrap: "anywhere" }
	}, data.picture && /* @__PURE__ */ React.createElement("img", {
		"data-optional-image": "",
		src: data.picture,
		style: data.game === "bh2" || data.game === "bh3" ? {
			display: "block",
			margin: "8px auto 20px",
			maxWidth: "100%",
			width: 204,
			maxHeight: 284,
			objectFit: "contain",
			borderRadius: 16
		} : {
			width: "100%",
			display: "block"
		}
	}), data.lines.map((line, i) => /* @__PURE__ */ React.createElement("div", {
		key: i,
		className: "item",
		style: {
			fontSize: i ? 22 : 26,
			fontWeight: i ? 500 : 750,
			whiteSpace: "pre-wrap"
		}
	}, line))));
}

export { ResultCard as default };