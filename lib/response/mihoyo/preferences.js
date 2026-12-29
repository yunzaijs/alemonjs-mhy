import { overview, preferenceKey, resetCache } from "../../model/mihoyo/preferences.js";
import { resolveGame } from "../../model/mw.js";
import { sendCard } from "./cardReply.js";
import { getIoRedis } from "@alemonjs/db";
import { createEvent } from "alemonjs";

// src/response/mihoyo/preferences.ts
var preferences_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const reply = (msg) => sendCard(event, false, [[["帮助", "/米哈游帮助"]]], msg);
	if (event.name !== "private.message.create") return reply("请在私聊操作。");
	const text = e.MessageText.trim(), id = event.UserId;
	if (text.endsWith("用户概况")) {
		if (!event.IsMaster) return reply("仅限机器人主人查看。");
		const info = await overview();
		return reply("当前绑定 " + info.bound + " 人\n今日查询登录失效 " + info.expired + " 次 · 其他失败 " + info.failed + " 次");
	}
	if (text.endsWith("重建缓存")) {
		await resetCache(id, text.startsWith("/米哈游") ? void 0 : resolveGame(text));
		return reply("本人的查询缓存已失效，下次查询自动重建。绑定与存档保留。");
	}
	const poke = text.includes("戳一戳");
	const value = text.split(/\s+/)[1];
	await getIoRedis().set(preferenceKey(id, poke ? "poke" : "note"), value);
	return reply((poke ? "戳一戳" : "便签样式") + "已设为「" + value + "」" + (poke ? "。需平台支持戳一戳事件，随机角色需喵喵插件。" : "。"));
};

export { preferences_default as default };