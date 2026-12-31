import { resolveGame } from "../../model/mw.js";
import { sendGuide, sendHelp } from "./helpReply.js";
import MihoyoHelp from "../../img/views/MihoyoHelp.js";
import { renderComponentIsHtmlToBuffer } from "../../model/renderCard.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/help.ts
var help_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const text = e.MessageText ?? "";
	if (text.slice(1).startsWith("未定")) return sendGuide(event, "nxx");
	if (text.includes("因缘精灵")) return sendGuide(event, "hna");
	const game = text === "/米哈游帮助" ? "hub" : text.startsWith("/米游社") ? "mhy" : resolveGame(text);
	if (game === "bh3") return;
	const img = await renderComponentIsHtmlToBuffer(MihoyoHelp, { data: {
		game,
		full: text.endsWith("原神完整帮助")
	} }).catch(() => false);
	await sendHelp(event, text.endsWith("原神完整帮助") ? "full" : game, img);
};

export { help_default as default };