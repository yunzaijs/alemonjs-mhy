import { accountReply } from "./accountReply.js";
import { deleteUserCookie, getUserCookie } from "../../model/mihoyo/account.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/myCk.ts
var myCk_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	if (event.name !== "private.message.create") return accountReply(event, "");
	if (/删除|解绑/.test(e.MessageText ?? "")) {
		const deleted = await deleteUserCookie(event.UserId);
		return accountReply(event, deleted ? "已解除 Cookie 绑定。已保存的角色列表和 Stoken 保持不变。" : "当前未绑定 Cookie。");
	}
	const cookie = await getUserCookie(event.UserId);
	return accountReply(event, cookie ? "已绑定 Cookie。可通过「检查登录」验证当前角色。" : "当前未绑定 Cookie，请扫码登录。");
};

export { myCk_default as default };