import { gameHelp, gamePrefix, sendCard } from "./cardReply.js";
import { resolveGame } from "../../model/mw.js";
import { fetchCodesFromMiyolive, getActIdFromNav, getActIdFromPosts } from "../../model/mihoyo/exchange.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/exchange.ts
const GAME_NAMES = {
	gs: "原神",
	sr: "星穹铁道",
	zzz: "绝区零"
};
var exchange_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const text = e.MessageText ?? "";
	const game = resolveGame(text);
	if (game === "bh3") return;
	let actId = await getActIdFromPosts(game);
	actId ??= await getActIdFromNav(game);
	if (!actId) return sendCard(event, false, [[gameHelp(game)]], GAME_NAMES[game] + "暂未获取到直播活动信息");
	const { codes, title } = await fetchCodesFromMiyolive(actId);
	if (codes.length === 0) return sendCard(event, false, [[gameHelp(game)]], "暂无可用兑换码，可能尚未发布或已过期");
	else {
		const lines = [
			title || GAME_NAMES[game] + "直播兑换码",
			"",
			...codes
		];
		lines.push("", "有效期以官方公告为准，国服建议在游戏内兑换。");
		return sendCard(event, false, [[["公告", gamePrefix[game] + "公告"], gameHelp(game)]], lines.join("\n"));
	}
};

export { exchange_default as default };