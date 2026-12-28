import { takeSensitiveInput } from "./sensitiveInput.js";
import { sendCard } from "./cardReply.js";
import PayLogCard from "../../img/views/PayLogCard.js";
import { sendHelp } from "./helpReply.js";
import { ServiceGuide } from "../../img/views/ServiceHelp.js";
import { formatPayData, parsePayLink, readPayLog, updatePayLog } from "../../model/mihoyo/payLog.js";
import { createEvent } from "alemonjs";
import { renderComponentIsHtmlToBuffer } from "jsxp";

// src/response/mihoyo/payLog.ts
var payLog_default = async (e) => {
	const text = (e.MessageText ?? "").includes("authkey=") ? takeSensitiveInput(e, "充值授权") : e.MessageText ?? "";
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const userId = event.UserId;
	if (/帮助$/.test(text)) {
		const img = await renderComponentIsHtmlToBuffer(ServiceGuide, { kind: "pay" }).catch(() => false);
		await sendHelp(event, "pay", img);
		return;
	}
	if (e.name !== "private.message.create") return sendCard(event, false, [[["充值教程", "/米游社充值记录帮助"]]], "充值记录仅支持私聊，请勿在群中发送客服链接。");
	const showBill = (data) => sendCard(event, renderComponentIsHtmlToBuffer(PayLogCard, { data }), [[["更新记录", "/米游社更新充值记录"], ["账号中心", "/米游社帮助"]]], formatPayData(data));
	const hint = (msg) => sendCard(event, false, [[["充值教程", "/米游社充值记录帮助"], ["账号中心", "/米游社帮助"]]], msg);
	const importing = text.includes("authkey=");
	const key = importing ? parsePayLink(text) : void 0;
	if (key === null) return hint("客服链接无效，请重新复制完整链接。");
	if (!importing && !text.includes("更新")) {
		const data = await readPayLog(userId);
		return data ? showBill(data) : hint("暂无充值数据，请先在私聊导入客服链接。");
	}
	const result = await updatePayLog(userId, key);
	if ("message" in result) return hint(result.message ?? "请重新导入客服链接。");
	return showBill(result.data);
};

export { payLog_default as default };