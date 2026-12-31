import { takeSensitiveInput } from "./sensitiveInput.js";
import { gameHelp, gamePrefix, sendCard } from "./cardReply.js";
import { rulesByGame } from "../../constants/mihoyo.js";
import { resolveGame } from "../../model/mw.js";
import { redeemCode } from "../../model/mihoyo/useCode.js";
import { getUserCookie, getUserMainUid } from "../../model/mihoyo/account.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/useCode.ts
/**
* 兑换码使用
* 命令: /兑换码使用XXXX / /原神兑换码使用XXXX / /cdk-uXXXX
*/
const GAME_NAMES = {
	gs: "原神",
	sr: "星穹铁道",
	zzz: "绝区零"
};
var useCode_default = async (e) => {
	const text = takeSensitiveInput(e, "兑换码");
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const userId = event.UserId;
	const game = resolveGame(text);
	if (game === "bh3") return;
	const cdkCode = rulesByGame[game].useCode.exec(text)?.[1]?.trim();
	const buttons = [[["账号列表", gamePrefix[game] + "uid"], gameHelp(game)]];
	if (!cdkCode) return sendCard(event, false, buttons, "请替换示例中的兑换码\n" + gamePrefix[game] + "兑换码使用 ABCD1234");
	if (!/^[a-zA-Z0-9]{1,100}$/.test(cdkCode)) return sendCard(event, false, buttons, "兑换码仅支持 1 至 100 位字母和数字。");
	if (!await getUserCookie(userId)) return sendCard(event, false, [[["登录教程", "/米游社ck帮助"], gameHelp(game)]], "尚未绑定 Cookie，请先私聊登录。");
	if (!await getUserMainUid(userId, game)) return sendCard(event, false, buttons, "尚未绑定" + GAME_NAMES[game] + " UID");
	const result = await redeemCode(userId, game, cdkCode);
	const hint = /已使用|已兑换|重复/.test(result) ? "请在游戏邮箱查看奖励。" : /过期|失效|无效/.test(result) && !/登录|Cookie/i.test(result) ? "请核对兑换码和有效期。" : /等级/.test(result) ? "达到活动要求的等级后再兑换。" : "";
	return sendCard(event, false, buttons, [result, hint].filter(Boolean).join("\n"));
};

export { useCode_default as default };