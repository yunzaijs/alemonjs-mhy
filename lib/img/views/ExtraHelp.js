import { guides } from "../../constants/extraGuides.js";
import { Grid, RecordFrame } from "./RecordFrame.js";
import React from "react";

// src/img/views/ExtraHelp.tsx
function ExtraHelp({ game, master = false }) {
	const { title, description, groups } = guides[game];
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game,
		title,
		caption: description,
		guide: true
	}, groups.map(([heading, ...items]) => /* @__PURE__ */ React.createElement(React.Fragment, { key: heading }, /* @__PURE__ */ React.createElement("h2", null, heading), /* @__PURE__ */ React.createElement(Grid, { cols: items.length === 3 ? 3 : 2 }, items.map(([name, cmd], i) => /* @__PURE__ */ React.createElement("div", {
		className: "box guideEntry",
		style: items.length > 3 && items.length % 2 === 1 && i === items.length - 1 ? {
			gridColumn: "1 / -1",
			flexDirection: "row",
			justifyContent: "space-between",
			alignItems: "center"
		} : void 0,
		key: cmd
	}, /* @__PURE__ */ React.createElement("small", null, name), /* @__PURE__ */ React.createElement("b", null, cmd)))))), game === "bh2" && master && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "主人管理"), /* @__PURE__ */ React.createElement("div", { className: "box" }, "图鉴更新 · 图鉴强制更新 · 更新日志", /* @__PURE__ */ React.createElement("br", null), "仅私聊使用 /崩坏2cookie [UID] 完整Cookie · 删除cookie")), game === "nxx" && /* @__PURE__ */ React.createElement("div", {
		className: "muted",
		style: {
			marginTop: 20,
			fontSize: 19
		}
	}, "选择列表下方的编号查看详情。文章编号可在米游社分享链接中找到。"), game !== "hna" && game !== "nxx" && /* @__PURE__ */ React.createElement("div", {
		className: "muted",
		style: {
			marginTop: 20,
			fontSize: 19
		}
	}, "UID 和序号请换成自己的信息。登录凭据仅限私聊发送。"));
}

export { ExtraHelp as default };