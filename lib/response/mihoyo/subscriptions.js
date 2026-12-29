import { getUserMainUid } from "../../model/mihoyo/account.js";
import { changeSubscription } from "../../model/mihoyo/subscriptions.js";
import { gameCommand, subscriptionCommand } from "../../constants/mihoyo.js";
import { resolveGame } from "../../model/mw.js";
import { gameHelp, sendCard } from "./cardReply.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/subscriptions.ts
var subscriptions_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["private.message.create", "message.create"]
	});
	const text = e.MessageText ?? "";
	const game = resolveGame(text);
	if (!subscriptionCommand.exec(text) || game === "bh3") return;
	const privateChat = event.name === "private.message.create";
	const reply = (s) => sendCard(event, false, [[gameHelp(game)]], s);
	const action = text.replace(gameCommand, "").slice(0, 2);
	const topic = text.includes("公告") ? "公告" : text.includes("活动") ? "活动" : "体力";
	if (topic === "体力" && !privateChat) return reply("体力提醒仅限本人私聊管理。");
	if (!privateChat && !event.IsMaster && action !== "预览" && action !== "查看") return reply("群订阅仅限机器人主人管理。");
	const scope = event.Target?.scope ?? (event.Platform === "qq-bot" ? privateChat ? "c2c" : "group" : privateChat ? "direct" : "channel");
	const targetId = event.Target?.targetId ?? (privateChat ? event.UserId : event.Platform === "qq-bot" ? event.GuildId : event.SpaceId);
	const BotId = event.BotId ?? event.Target?.BotId;
	if (!BotId || !targetId || privateChat !== ["direct", "c2c"].includes(scope)) return reply("无法确认当前机器人与会话，未更改订阅。");
	const job = {
		game,
		topic,
		platform: event.Platform,
		target: {
			scope,
			targetId,
			BotId
		},
		seen: []
	};
	if (topic === "体力") {
		job.userId = event.UserId;
		job.uid = await getUserMainUid(event.UserId, game) ?? void 0;
		const threshold = text.match(/\d+$/);
		if (threshold) job.threshold = Number(threshold[0]);
	}
	return reply(await changeSubscription(job, action));
};

export { subscriptions_default as default };