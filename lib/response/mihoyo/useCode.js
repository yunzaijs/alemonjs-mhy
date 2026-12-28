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
* 命令: #兑换码使用XXXX / #原神兑换码使用XXXX / #cdk-uXXXX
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
	if (!cdkCode) return sendCard(event, false, buttons, "请在命令后输入兑换码，例如 " + gamePrefix[game] + "兑换码使用 ABCD1234");
	if (!/^[a-zA-Z0-9]{1,100}$/.test(cdkCode)) return sendCard(event, false, buttons, "兑换码仅支持 1 至 100 位字母和数字。");
	if (!await getUserCookie(userId)) return sendCard(event, false, [[["登录教程", "/米游社ck帮助"], gameHelp(game)]], "尚未绑定 Cookie，请先私聊登录。");
	if (!await getUserMainUid(userId, game)) return sendCard(event, false, buttons, "尚未绑定" + GAME_NAMES[game] + " UID");
	return sendCard(event, false, buttons, await redeemCode(userId, game, cdkCode));
};

export { useCode_default as default };