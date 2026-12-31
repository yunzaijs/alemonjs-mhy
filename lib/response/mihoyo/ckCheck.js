import { renderComponentIsHtmlToBuffer } from "../../model/renderCard.js";
import AccountStatus from "../../img/views/AccountStatus.js";
import { accountReply } from "./accountReply.js";
import { checkCurrentRoles, expiredLogin, getUserCookie } from "../../model/mihoyo/account.js";
import { getUserStoken } from "../../model/mihoyo/stoken.js";
import { canRenew, renewSession } from "../../model/mihoyo/sessionMaintenance.js";
import { mihoyoConstants } from "../../constants/mihoyo.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/ckCheck.ts
var ckCheck_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	if (event.name !== "private.message.create") return accountReply(event, "");
	const userId = event.UserId;
	const [cookie, token] = await Promise.all([getUserCookie(userId), getUserStoken(userId)]);
	const stoken = !token ? "未绑定" : cookie && token.stuid !== cookie.ltuid ? "与当前账号不匹配" : cookie && canRenew(cookie, token, userId) ? "已绑定，可尝试续期" : "已绑定，未验证";
	const show = async (data, session) => {
		const image = await renderComponentIsHtmlToBuffer(AccountStatus, { data }).catch(() => false);
		const latest = await getUserCookie(userId);
		if (latest?.sessionId !== session?.sessionId || latest?.ck !== session?.ck) return accountReply(event, "登录账号已变化，请重新检查。");
		const lines = data.roles.map(({ game, uid, message }) => [
			mihoyoConstants.games[game].name,
			uid,
			message
		].filter(Boolean).join(" · "));
		return accountReply(event, [
			"米哈游账号状态",
			"Cookie · " + data.login,
			"Stoken · " + data.token,
			"",
			...lines.length ? ["当前角色登录状态", ...lines] : ["请私聊发送 /米游社扫码登录"]
		].join("\n"), image, data.login === "可用");
	};
	if (!cookie) return show({
		login: "未绑定 Cookie",
		token: stoken,
		roles: []
	});
	let result = await checkCurrentRoles(userId);
	let current = cookie, renewed = false;
	if (result.bound && result.checks.some((x) => expiredLogin(x.retcode))) {
		const next = await renewSession(userId, cookie);
		if (next) {
			current = next;
			renewed = true;
			result = await checkCurrentRoles(userId);
		}
	}
	const latest = await getUserCookie(userId);
	if (!result.bound || !latest || latest.sessionId !== current.sessionId || latest.ck !== current.ck) return accountReply(event, "登录账号已变化，请重新检查。");
	return show({
		login: result.checks.some((x) => expiredLogin(x.retcode)) ? "登录已失效，请发送 /米游社扫码登录" : result.checks.some((x) => x.message === "正常") ? "可用" : "已绑定，暂未验证通过",
		token: renewed ? "已验证并完成换票" : stoken,
		roles: result.checks.map(({ game, uid, message }) => ({
			game,
			uid,
			message: message ?? "未选择角色"
		}))
	}, current);
};

export { ckCheck_default as default };