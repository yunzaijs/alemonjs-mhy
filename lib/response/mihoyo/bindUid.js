import { gameHelp, gamePrefix, sendCard } from "./cardReply.js";
import { rulesByGame } from "../../constants/mihoyo.js";
import { resolveGame } from "../../model/mw.js";
import { addUserUid, getUserUids, validGameUid } from "../../model/mihoyo/account.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/bindUid.ts
/**
* 绑定UID 响应处理
* 命令: #绑定uid123456789 / #原神绑定uid / #星铁绑定uid / #绝区零绑定uid
*/
const GAME_NAMES = {
	gs: "原神",
	sr: "星穹铁道",
	zzz: "绝区零",
	bh3: "崩坏3"
};
var bindUid_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const userId = event.UserId;
	const text = e.MessageText ?? "";
	const game = resolveGame(text);
	const uid = rulesByGame[game].bindUid.exec(text)?.[1] ?? "";
	const base = gamePrefix[game];
	const buttons = [[["账号列表", base + "uid"], gameHelp(game)]];
	if (!validGameUid(game, uid)) return sendCard(event, false, buttons, "请输入正确的" + GAME_NAMES[game] + " UID，例如 " + base + "绑定uid 100000001");
	await addUserUid(userId, game, uid);
	const list = await getUserUids(userId, game);
	if (list[0] !== uid) buttons.unshift([["设为当前角色", base + "切换uid " + uid]]);
	return sendCard(event, false, buttons, GAME_NAMES[game] + " UID 已绑定\n" + uid + "\n当前角色 " + list[0] + "\n绑定 UID 不会自动登录米游社。");
};

export { bindUid_default as default };