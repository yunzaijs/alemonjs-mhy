import { resolveGame } from "../../model/mw.js";
import { sendHelp } from "./helpReply.js";
import MihoyoHelp from "../../img/views/MihoyoHelp.js";
import { createEvent } from "alemonjs";
import { renderComponentIsHtmlToBuffer } from "jsxp";

// src/response/mihoyo/help.ts
var help_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const text = e.MessageText ?? "";
	const game = text === "/米哈游帮助" ? "hub" : text.startsWith("/米游社") ? "mhy" : resolveGame(text);
	const img = await renderComponentIsHtmlToBuffer(MihoyoHelp, { data: {
		game,
		full: text.endsWith("原神完整帮助")
	} }).catch(() => false);
	await sendHelp(event, text.endsWith("原神完整帮助") ? "full" : game, img);
};

export { help_default as default };