import { accountCommands, accountGameName, navigationGames } from "../../constants/gameDirectory.js";
import { mihoyoKeys } from "../../model/keys.js";
import { removeSelectedUid } from "../../model/mihoyo/account.js";
import { sendCard } from "./cardReply.js";
import { getIoRedis } from "@alemonjs/db";
import { randomBytes } from "node:crypto";
import { createEvent } from "alemonjs";

// src/response/mihoyo/confirmAccount.ts
const accountBack = (r) => "game" in r ? accountCommands[r.game] : r.back;
const scope = (e, code) => "data:alemonjs-mhy:confirm:" + JSON.stringify([
	e.Platform,
	e.BotId ?? e.Target?.BotId,
	e.UserId,
	e.GuildId,
	e.ChannelId,
	e.name.includes("private"),
	code
]);
const cookieKey = (user, kind) => kind === "stoken" ? mihoyoKeys.stokenByUser(user) : kind === "bh2" ? mihoyoKeys.bh2CookieByUser(user) : mihoyoKeys.cookieByUser(user);
async function askAccount(event, request) {
	if (!event.UserId) return;
	const code = ("game" in request ? request.game + ":" : "") + randomBytes(10).toString("hex");
	const db = getIoRedis();
	const back = [[["返回", accountBack(request)]]];
	let prompt;
	let version = "";
	if ("cookie" in request) {
		const special = request.cookie === "bh2";
		if (!event.name.includes("private") || special && !event.IsMaster) return;
		version = String(await db.eval("local d=redis.call('dump',KEYS[1]); if d then return redis.sha1hex(d) end return ''", 1, cookieKey(event.UserId, request.cookie)));
		if (!version) return sendCard(event, false, back, "当前没有可删除的登录凭据。");
		prompt = request.cookie === "stoken" ? "确认删除 Stoken？\n已保存的 Cookie 和角色列表将保留。" : special ? "确认清除本人的全部崩坏2专用登录？\n米游社通用登录仍保留。" : "确认删除米游社 Cookie？\n角色列表和 Stoken 将保留。";
	} else {
		const uid = request.ids[request.index - 1];
		if (!uid) return sendCard(event, false, back, "请先查看账号列表，再指定解绑序号。");
		prompt = "确认解绑" + accountGameName(request.game) + "角色？\nUID " + uid + "\n仅移除本地绑定，不删除游戏角色。";
	}
	await db.setex(scope(event, code), 60, JSON.stringify({
		request,
		version
	}));
	return sendCard(event, false, [[["cookie" in request ? "确认删除" : "确认解绑", "/米游社确认 " + code], ["取消", "/米游社取消 " + code]]], prompt + "\n请在 60 秒内确认。");
}
var confirmAccount_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: [
			"message.create",
			"private.message.create",
			"interaction.create",
			"private.interaction.create"
		]
	});
	const code = e.MessageText.trim().split(/\s+/).pop();
	const db = getIoRedis();
	const raw = await db.eval("local v=redis.call('get',KEYS[1]); redis.call('del',KEYS[1]); return v", 1, scope(event, code));
	if (typeof raw !== "string") {
		const game = navigationGames.find((g) => code.startsWith(g.id + ":"));
		const back = game ? accountCommands[game.id] : "/米游社帮助";
		return sendCard(event, false, [[["账号", back]]], "确认已失效，请重新发起操作。");
	}
	const { request: r, version } = JSON.parse(raw);
	const reply = (s) => sendCard(event, false, [[["返回", accountBack(r)]]], s);
	if (e.MessageText.includes("取消")) return reply("已取消，未做更改。");
	if ("cookie" in r) {
		if (!event.name.includes("private") || r.cookie === "bh2" && !event.IsMaster) return reply("没有操作权限。");
		return reply(await db.eval("local d=redis.call('dump',KEYS[1]); if d and redis.sha1hex(d)==ARGV[1] then return redis.call('del',KEYS[1]) end return 0", 1, cookieKey(event.UserId, r.cookie), version) ? r.cookie === "stoken" ? "已删除 Stoken。" : r.cookie === "bh2" ? "已清除崩坏2专用登录。" : "已解除 Cookie 绑定。角色列表与 Stoken 仍保留。" : "登录已变化，请重新确认。");
	}
	return reply(await removeSelectedUid(event.UserId, r.game, r.ids, r.index) ? "已解绑 UID " + r.ids[r.index - 1] : "账号列表已变化，请重新选择。");
};

export { askAccount, confirmAccount_default as default };