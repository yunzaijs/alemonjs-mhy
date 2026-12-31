import { askAccount } from "./confirmAccount.js";
import { gameHelp, gamePrefix, sendCard } from "./cardReply.js";
import { resolveGame } from "../../model/mw.js";
import { getUserUids } from "../../model/mihoyo/account.js";
import { accountGameName } from "../../constants/gameDirectory.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/delUid.ts
/**
* 删除UID
* 命令: /删除uid / /解绑uid / /原神删除uid / /星铁删除uid / /绝区零删除uid
*/
var delUid_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const userId = event.UserId;
	const text = e.MessageText ?? "";
	const game = resolveGame(text);
	const index = text.match(/(\d+)$/)?.[1];
	const uids = await getUserUids(userId, game);
	const base = gamePrefix[game];
	const actions = [[["查看编号", base + "uid"], gameHelp(game)]];
	if (!uids.length) return sendCard(event, false, actions, "暂无绑定的" + accountGameName(game) + " UID");
	if (!index && uids.length > 1) return sendCard(event, false, actions, "当前有多个角色，请先查看编号，再发送 " + base + "删除uid 序号。");
	if (!uids[Number(index ?? 1) - 1]) return sendCard(event, false, actions, "UID 序号不存在，当前共 " + uids.length + " 个角色。");
	return askAccount(event, {
		game,
		ids: uids,
		index: Number(index ?? 1)
	});
};

export { delUid_default as default };