import { resolveGame } from "../../model/mw.js";
import { rulesByGame } from "../../constants/mihoyo.js";
import { getUserCookie, getUserUids, switchUserUid } from "../../model/mihoyo/account.js";
import { accountPage, gameHelp, gamePrefix, sendCard } from "./cardReply.js";
import { renderComponentIsHtmlToBuffer } from "../../model/renderCard.js";
import AccountPicker from "../../img/views/AccountPicker.js";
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
	if (pick) return sendCard(event, false, [[["账号", base + "uid"], ...actions[0].slice(0, 2)]], "已切换" + base.slice(1) + "角色\n\nUID " + id);
	const { page, pages, rows, switches, nav, summary } = accountPage(base, list, Number(text.match(/第(\d+)页$/)?.[1] ?? Math.floor(list.indexOf(id) / 5) + 1), id);
	actions.unshift(switches, nav);
	const login = await getUserCookie(event.UserId) ? "已绑定 Cookie" : "未绑定 Cookie";
	const title = "账号列表";
	const lines = [
		title + " · " + page + "/" + pages,
		...summary ? [summary] : [],
		...rows.map((r) => r.index + " · " + r.uid + (r.index === 1 ? " · 当前" : r.selected ? " · 已选序号" : "")),
		login
	];
	if (list.length > 1) lines.push("切换角色请发送\n" + base + "切换uid 序号");
	return sendCard(event, renderComponentIsHtmlToBuffer(AccountPicker, { data: {
		title,
		game,
		rows,
		login,
		page,
		pages,
		summary
	} }), actions, lines.join("\n"));
};

export { showUid_default as default };