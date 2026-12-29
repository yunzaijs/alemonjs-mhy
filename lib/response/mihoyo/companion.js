import { prepareIcons } from "../../model/mihoyo/artwork.js";
import { gameCommand, rulesByGame } from "../../constants/mihoyo.js";
import { resolveGame } from "../../model/mw.js";
import { queryMihoyoApi } from "../../model/mihoyo/query.js";
import { challenge, fetchCalendar, materials, roster, training } from "../../model/mihoyo/companion.js";
import { CalendarCard, ChallengeCard, MaterialCard, RosterCard, TrainingCard } from "../../img/views/CompanionCards.js";
import { paginate } from "../../img/views/shared.js";
import { gameHelp, gamePrefix, paging, sendCard } from "./cardReply.js";
import { createEvent } from "alemonjs";
import { renderComponentIsHtmlToBuffer } from "jsxp";

// src/response/mihoyo/companion.ts
var companion_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const text = e.MessageText ?? "";
	const game = resolveGame(text);
	if (game === "bh3") return;
	const prefix = gamePrefix[game];
	const help = gameHelp(game);
	const userId = event.UserId;
	const rules = rulesByGame[game];
	const body = text.replace(gameCommand, "").trim();
	if (rules.calendar.test(text)) {
		const all = await fetchCalendar(game);
		const buttons = [
			["活动", prefix + "活动"],
			["公告", prefix + "公告"],
			help
		];
		if (!all) return sendCard(event, false, [buttons], "活动日历暂时无法加载，请稍后重试。");
		const page = paginate(all, text, 6);
		await prepareIcons(page.items, "banner");
		const active = all.filter((a) => a.actual && a.active).length;
		const pending = all.filter((a) => a.actual && !a.active).length;
		return sendCard(event, renderComponentIsHtmlToBuffer(CalendarCard, { data: {
			game,
			...page,
			active,
			pending,
			pools: all.filter((a) => a.pool).length
		} }), [paging(prefix + "日历", page), buttons]);
	}
	if ("materials" in rules && rules.materials.test(text)) {
		const data = materials(body);
		await prepareIcons(data.domains.flatMap((row) => [...row.books, ...row.ores]), "material");
		return sendCard(event, renderComponentIsHtmlToBuffer(MaterialCard, { data }), [
			[
				["今日", "/原神今日素材"],
				["明日", "/原神明日素材"],
				["周日", "/原神周日素材"],
				help
			],
			[
				"一",
				"二",
				"三",
				"四"
			].map((day) => ["周" + day, "/原神周" + day + "素材"]),
			[
				["周五", "/原神周五素材"],
				["周六", "/原神周六素材"],
				["树脂", "/原神树脂"]
			]
		]);
	}
	const hard = "hardChallenge" in rules && rules.hardChallenge.test(text);
	const result = await queryMihoyoApi({
		userId,
		game,
		api: hard ? "hardChallenge" : "character",
		query: hard ? { need_detail: true } : void 0,
		body: !hard && game === "gs" ? {} : void 0
	});
	if (!result.success) return sendCard(event, false, [[["登录教程", "/米游社ck帮助"], help]], result.message);
	const uid = result.uid ?? "";
	if (hard) {
		const data = challenge(result.data, text);
		const missing = data.fights.flatMap((f) => f.team).filter((m) => !m.icon && m.id);
		if (missing.length && uid) {
			const list = await queryMihoyoApi({
				userId,
				game,
				api: "character",
				body: {}
			}).catch(() => null);
			if (list?.success && list.uid === uid) {
				const portraits = new Map(roster(list.data, game).map((m) => [m.id, m.icon]));
				for (const member of missing) member.icon = portraits.get(member.id) ?? "";
			}
		}
		await Promise.all([prepareIcons(data.fights, "monster"), prepareIcons(data.fights.flatMap((f) => f.team), "gs")]);
		const base = data.previous ? "/原神上期幽境" : "/原神幽境";
		return sendCard(event, renderComponentIsHtmlToBuffer(ChallengeCard, { data: {
			...data,
			uid
		} }), [
			[
				["单人", base + "单人"],
				["合作", base + "合作"],
				["最佳", base + "最佳"]
			],
			[["上期", "/原神上期幽境" + data.mode], ["本期", "/原神幽境" + data.mode]],
			[
				["深渊", "/原神深渊"],
				["剧诗", "/原神剧诗"],
				help
			]
		]);
	}
	const members = roster(result.data, game);
	const agent = game === "zzz";
	const name = agent ? "代理人" : "角色";
	const list = prefix + name + "列表";
	const high = agent ? "S级" : "五星";
	const standard = agent ? "A级" : "四星";
	const filter = /^(五星|5星|S级)/i.test(body) ? high : /^(四星|4星|A级)/i.test(body) ? standard : "";
	if (rules.training.test(text)) {
		const selected = members.filter((m) => !filter || m.rarity === (filter === high ? 5 : 4));
		const stats = training(selected, game);
		await prepareIcons(selected.slice(0, 5), game);
		return sendCard(event, renderComponentIsHtmlToBuffer(TrainingCard, { data: {
			game,
			uid,
			stats,
			filter,
			top: selected.slice(0, 5)
		} }), [[
			["全部" + name, list],
			["总览", prefix + "角色"],
			help
		], [
			["全部", prefix + "练度"],
			[high, prefix + high + "练度"],
			[standard, prefix + standard + "练度"]
		]]);
	}
	const page = paginate(members.filter((m) => !filter || m.rarity === (filter === high ? 5 : 4)), text);
	await prepareIcons(page.items, game);
	const cmd = filter ? prefix + filter + name : list;
	const stats = training(members, game);
	return sendCard(event, renderComponentIsHtmlToBuffer(RosterCard, { data: {
		game,
		uid,
		...page,
		filter,
		total: stats.total,
		high: stats.high,
		standard: stats.standard
	} }), [paging(cmd, page), [
		["全部", list],
		[high, prefix + high + name],
		[standard, prefix + standard + name],
		["练度", prefix + "练度"],
		help
	]]);
};

export { companion_default as default };