import { resolveGame } from "../../model/mw.js";
import { rulesByGame } from "../../constants/mihoyo.js";
import { getUserCookie, getUserUids, switchUserUid } from "../../model/mihoyo/account.js";
import { gameHelp, gamePrefix, sendCard } from "./cardReply.js";
import { sendResult } from "./resultReply.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/showUid.ts
var showUid_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const text = e.MessageText ?? "";
	const game = resolveGame(text);
	const base = gamePrefix[game];
	const uids = await getUserUids(event.UserId, game);
	const pick = rulesByGame[game].switchUid.exec(text)?.[1];
	const index = pick ?? text.match(/\d+$/)?.[0];
	const id = index && index.length > 2 ? index : uids[Number(index ?? 1) - 1];
	const actions = [[
		["角色", base + "角色"],
		["体力", base + "体力"],
		gameHelp(game)
	]];
	if (!uids.length) return sendCard(event, false, [[gameHelp(game), ["登录教程", "/米游社ck帮助"]]], "暂无绑定的 UID，请发送 " + base + "绑定uid <UID>");
	if (!id || !uids.includes(id) || pick && !await switchUserUid(event.UserId, game, id)) return sendCard(event, false, [[["账号列表", base + "uid"]]], "该角色不在当前绑定列表中，请重新选择。");
	const list = pick ? await getUserUids(event.UserId, game) : uids;
	if (pick && list[0] !== id) return sendCard(event, false, [[["账号列表", base + "uid"]]], "角色列表已更新，请重新选择。");
	const switches = list.slice(1, 5).map((uid, i) => ["切换至 " + (i + 2), base + "切换uid " + uid]);
	if (switches.length) actions.unshift(switches);
	const lines = list.map((uid, i) => i + 1 + " · " + uid + (i === 0 ? " · 当前" : !pick && uid === id ? " · 已选序号" : ""));
	lines.push(await getUserCookie(event.UserId) ? "已绑定 Cookie" : "未绑定 Cookie");
	if (list.length > 1) lines.push("切换角色请发送 " + base + "切换uid 序号");
	return sendResult(event, game, pick ? "已切换角色" : "账号列表", lines.join("\n"), actions);
};

export { showUid_default as default };