import { askAccount } from "./confirmAccount.js";
import { accountReply } from "./accountReply.js";
import { getUserCookie } from "../../model/mihoyo/account.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/myCk.ts
var myCk_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	if (event.name !== "private.message.create") return accountReply(event, "");
	if (/删除|解绑/.test(e.MessageText ?? "")) return askAccount(event, {
		cookie: "mhy",
		back: "/米游社帮助"
	});
	const cookie = await getUserCookie(event.UserId);
	return accountReply(event, cookie ? "已绑定 Cookie。可通过「检查登录」验证当前角色。" : "当前未绑定 Cookie，请扫码登录。", false, !!cookie);
};

export { myCk_default as default };