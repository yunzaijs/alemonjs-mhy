import ResultCard from "../../img/views/ResultCard.js";
import { sendCard } from "./cardReply.js";
import { renderComponentIsHtmlToBuffer } from "jsxp";

// src/response/mihoyo/resultReply.ts
function sendResult(event, game, title, content, actions, picture) {
	const lines = content.split("\n").map((line) => line.trim()).filter(Boolean);
	return sendCard(event, renderComponentIsHtmlToBuffer(ResultCard, { data: {
		game,
		title,
		lines,
		picture
	} }), actions, title + "\n" + content);
}

export { sendResult };