import { sendHelp } from "./helpReply.js";
import CkHelpCard from "../../img/views/CkHelpCard.js";
import { renderComponentIsHtmlToBuffer } from "../../model/renderCard.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/ckHelp.ts
/**
* CK帮助 / Cookie教程
* 命令: /米游社ck帮助 / /米游社cookie帮助
*/
var ckHelp_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const img = await renderComponentIsHtmlToBuffer(CkHelpCard, {}).catch(() => false);
	await sendHelp(event, "cookie", img);
};

export { ckHelp_default as default };