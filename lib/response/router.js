import { accountRouteRules, bh2Command, bh3RouteRules, communityNews, gsRouteRules, incomeCommand, mihoyoRouteRules, multipleNotes, nxxCommand, planetCommand, publishedCalendar, srRouteRules, subscriptionCommand, userSettings } from "../constants/mihoyo.js";
import { defineRouter, lazy } from "alemonjs";

// src/response/router.ts
var router_default = defineRouter([{
	selects: [
		"private.message.create",
		"message.create",
		"interaction.create",
		"private.interaction.create"
	],
	handler: lazy(() => import("./mw.js")),
	children: [
		{
			regular: /^[/!！#＃]米游社(?:确认|取消) (?:gs:|sr:|zzz:|bh3:|bh2:|hyg:|nxx:)?[a-f0-9]{20}$/,
			handler: lazy(() => import("./mihoyo/confirmAccount.js"))
		},
		{
			regular: /^[!！/#＃](?:米游社?|米哈游)(?:(?:安装|更新|检查|修复|卸载|缺失)?素材)(?:\s*[\u4e00-\u9fff0-9a-zA-Z：:]{0,32})$/,
			handler: lazy(() => import("./mihoyo/materials.js"))
		},
		{
			regular: userSettings,
			handler: lazy(() => import("./mihoyo/preferences.js"))
		},
		{
			regular: multipleNotes,
			handler: lazy(() => import("./mihoyo/dailyNote.js"))
		},
		{
			regular: gsRouteRules.talentRefresh,
			handler: lazy(() => import("./mihoyo/talentRefresh.js"))
		},
		{
			regular: subscriptionCommand,
			handler: lazy(() => import("./mihoyo/subscriptions.js"))
		},
		{
			regular: incomeCommand,
			handler: lazy(() => import("./mihoyo/napLedger.js"))
		},
		{
			regular: publishedCalendar,
			handler: lazy(() => import("./mihoyo/mysNews.js"))
		},
		{
			regular: nxxCommand,
			handler: lazy(() => import("./mihoyo/nxx.js"))
		},
		{
			regular: planetCommand,
			handler: lazy(() => import("./mihoyo/planet.js"))
		},
		{
			regular: communityNews,
			handler: lazy(() => import("./mihoyo/mysNews.js"))
		},
		{
			regular: bh3RouteRules.bindUid,
			handler: lazy(() => import("./mihoyo/bindUid.js"))
		},
		{
			regular: bh3RouteRules.switchUid,
			handler: lazy(() => import("./mihoyo/showUid.js"))
		},
		{
			regular: bh3RouteRules.showUid,
			handler: lazy(() => import("./mihoyo/showUid.js"))
		},
		{
			regular: bh3RouteRules.delUid,
			handler: lazy(() => import("./mihoyo/delUid.js"))
		},
		{
			regular: bh3RouteRules.archive,
			handler: lazy(() => import("./mihoyo/bh3Archive.js"))
		},
		{
			regular: bh3RouteRules.cookie,
			handler: lazy(() => import("./mihoyo/bindCk.js"))
		},
		{
			regular: bh3RouteRules.record,
			handler: lazy(() => import("./mihoyo/bh3.js"))
		},
		{
			regular: bh3RouteRules.guide,
			handler: lazy(() => import("./mihoyo/bh3Guide.js"))
		},
		{
			regular: bh2Command,
			handler: lazy(() => import("./mihoyo/bh2.js"))
		},
		{
			regular: gsRouteRules.calendar,
			handler: lazy(() => import("./mihoyo/companion.js"))
		},
		{
			regular: gsRouteRules.roster,
			handler: lazy(() => import("./mihoyo/companion.js"))
		},
		{
			regular: gsRouteRules.training,
			handler: lazy(() => import("./mihoyo/companion.js"))
		},
		{
			regular: gsRouteRules.hardChallenge,
			handler: lazy(() => import("./mihoyo/companion.js"))
		},
		{
			regular: gsRouteRules.materials,
			handler: lazy(() => import("./mihoyo/companion.js"))
		},
		{
			regular: gsRouteRules.help,
			handler: lazy(() => import("./mihoyo/help.js"))
		},
		{
			regular: gsRouteRules.bindUid,
			handler: lazy(() => import("./mihoyo/bindUid.js"))
		},
		{
			regular: gsRouteRules.switchUid,
			handler: lazy(() => import("./mihoyo/showUid.js"))
		},
		{
			regular: gsRouteRules.showUid,
			handler: lazy(() => import("./mihoyo/showUid.js"))
		},
		{
			regular: gsRouteRules.delUid,
			handler: lazy(() => import("./mihoyo/delUid.js"))
		},
		{
			regular: gsRouteRules.dailyNote,
			handler: lazy(() => import("./mihoyo/dailyNote.js"))
		},
		{
			regular: gsRouteRules.playerIndex,
			handler: lazy(() => import("./mihoyo/playerIndex.js"))
		},
		{
			regular: gsRouteRules.spiralAbyss,
			handler: lazy(() => import("./mihoyo/spiralAbyss.js"))
		},
		{
			regular: gsRouteRules.roleExplore,
			handler: lazy(() => import("./mihoyo/roleExplore.js"))
		},
		{
			regular: gsRouteRules.weapon,
			handler: lazy(() => import("./mihoyo/weapon.js"))
		},
		{
			regular: gsRouteRules.roleCombat,
			handler: lazy(() => import("./mihoyo/roleCombat.js"))
		},
		{
			regular: gsRouteRules.ledger,
			handler: lazy(() => import("./mihoyo/ledger.js"))
		},
		{
			regular: gsRouteRules.exchange,
			handler: lazy(() => import("./mihoyo/exchange.js"))
		},
		{
			regular: gsRouteRules.useCode,
			handler: lazy(() => import("./mihoyo/useCode.js"))
		},
		{
			regular: gsRouteRules.mysNews,
			handler: lazy(() => import("./mihoyo/mysNews.js"))
		},
		{
			regular: gsRouteRules.gameSign,
			handler: lazy(() => import("./mihoyo/gameSign.js"))
		},
		{
			regular: gsRouteRules.sevenSaints,
			handler: lazy(() => import("./mihoyo/sevenSaints.js"))
		},
		{
			regular: gsRouteRules.birthday,
			handler: lazy(() => import("./mihoyo/birthday.js"))
		},
		{
			regular: srRouteRules.calendar,
			handler: lazy(() => import("./mihoyo/companion.js"))
		},
		{
			regular: srRouteRules.roster,
			handler: lazy(() => import("./mihoyo/companion.js"))
		},
		{
			regular: srRouteRules.training,
			handler: lazy(() => import("./mihoyo/companion.js"))
		},
		{
			regular: srRouteRules.help,
			handler: lazy(() => import("./mihoyo/help.js"))
		},
		{
			regular: srRouteRules.bindUid,
			handler: lazy(() => import("./mihoyo/bindUid.js"))
		},
		{
			regular: srRouteRules.switchUid,
			handler: lazy(() => import("./mihoyo/showUid.js"))
		},
		{
			regular: srRouteRules.showUid,
			handler: lazy(() => import("./mihoyo/showUid.js"))
		},
		{
			regular: srRouteRules.delUid,
			handler: lazy(() => import("./mihoyo/delUid.js"))
		},
		{
			regular: srRouteRules.dailyNote,
			handler: lazy(() => import("./mihoyo/dailyNote.js"))
		},
		{
			regular: srRouteRules.playerIndex,
			handler: lazy(() => import("./mihoyo/playerIndex.js"))
		},
		{
			regular: srRouteRules.spiralAbyss,
			handler: lazy(() => import("./mihoyo/spiralAbyss.js"))
		},
		{
			regular: srRouteRules.ledger,
			handler: lazy(() => import("./mihoyo/ledger.js"))
		},
		{
			regular: srRouteRules.exchange,
			handler: lazy(() => import("./mihoyo/exchange.js"))
		},
		{
			regular: srRouteRules.useCode,
			handler: lazy(() => import("./mihoyo/useCode.js"))
		},
		{
			regular: srRouteRules.roleExplore,
			handler: lazy(() => import("./mihoyo/roleExplore.js"))
		},
		{
			regular: srRouteRules.mysNews,
			handler: lazy(() => import("./mihoyo/mysNews.js"))
		},
		{
			regular: srRouteRules.gameSign,
			handler: lazy(() => import("./mihoyo/gameSign.js"))
		},
		{
			regular: accountRouteRules.help,
			handler: lazy(() => import("./mihoyo/help.js"))
		},
		{
			regular: accountRouteRules.bindCk,
			handler: lazy(() => import("./mihoyo/bindCk.js"))
		},
		{
			regular: accountRouteRules.cookieAccept,
			handler: lazy(() => import("./mihoyo/bindCk.js"))
		},
		{
			regular: accountRouteRules.myCk,
			handler: lazy(() => import("./mihoyo/myCk.js"))
		},
		{
			regular: accountRouteRules.ckHelp,
			handler: lazy(() => import("./mihoyo/ckHelp.js"))
		},
		{
			regular: accountRouteRules.ckCheck,
			handler: lazy(() => import("./mihoyo/ckCheck.js"))
		},
		{
			regular: mihoyoRouteRules.calendar,
			handler: lazy(() => import("./mihoyo/companion.js"))
		},
		{
			regular: mihoyoRouteRules.roster,
			handler: lazy(() => import("./mihoyo/companion.js"))
		},
		{
			regular: mihoyoRouteRules.training,
			handler: lazy(() => import("./mihoyo/companion.js"))
		},
		{
			regular: mihoyoRouteRules.help,
			handler: lazy(() => import("./mihoyo/help.js"))
		},
		{
			regular: mihoyoRouteRules.bindUid,
			handler: lazy(() => import("./mihoyo/bindUid.js"))
		},
		{
			regular: mihoyoRouteRules.switchUid,
			handler: lazy(() => import("./mihoyo/showUid.js"))
		},
		{
			regular: mihoyoRouteRules.showUid,
			handler: lazy(() => import("./mihoyo/showUid.js"))
		},
		{
			regular: mihoyoRouteRules.delUid,
			handler: lazy(() => import("./mihoyo/delUid.js"))
		},
		{
			regular: mihoyoRouteRules.dailyNote,
			handler: lazy(() => import("./mihoyo/dailyNote.js"))
		},
		{
			regular: mihoyoRouteRules.playerIndex,
			handler: lazy(() => import("./mihoyo/playerIndex.js"))
		},
		{
			regular: mihoyoRouteRules.roleExplore,
			handler: lazy(() => import("./mihoyo/roleExplore.js"))
		},
		{
			regular: mihoyoRouteRules.buddy,
			handler: lazy(() => import("./mihoyo/buddy.js"))
		},
		{
			regular: mihoyoRouteRules.exchange,
			handler: lazy(() => import("./mihoyo/exchange.js"))
		},
		{
			regular: mihoyoRouteRules.bh3News,
			handler: lazy(() => import("./mihoyo/mysNews.js"))
		},
		{
			regular: mihoyoRouteRules.mysNews,
			handler: lazy(() => import("./mihoyo/mysNews.js"))
		},
		{
			regular: accountRouteRules.bindStoken,
			handler: lazy(() => import("./mihoyo/bindStoken.js"))
		},
		{
			regular: accountRouteRules.stokenAccept,
			handler: lazy(() => import("./mihoyo/bindStoken.js"))
		},
		{
			regular: accountRouteRules.myStoken,
			handler: lazy(() => import("./mihoyo/bindStoken.js"))
		},
		{
			regular: accountRouteRules.delStoken,
			handler: lazy(() => import("./mihoyo/bindStoken.js"))
		},
		{
			regular: mihoyoRouteRules.gameSign,
			handler: lazy(() => import("./mihoyo/gameSign.js"))
		},
		{
			regular: accountRouteRules.bbsSign,
			handler: lazy(() => import("./mihoyo/bbsSign.js"))
		},
		{
			regular: accountRouteRules.qrLogin,
			handler: lazy(() => import("./mihoyo/qrLogin.js"))
		},
		{
			regular: mihoyoRouteRules.useCode,
			handler: lazy(() => import("./mihoyo/useCode.js"))
		},
		{
			regular: accountRouteRules.payLog,
			handler: lazy(() => import("./mihoyo/payLog.js"))
		},
		{
			regular: accountRouteRules.payLogAuth,
			handler: lazy(() => import("./mihoyo/payLog.js"))
		}
	]
}, {
	selects: ["notice.create", "private.notice.create"],
	handler: lazy(() => import("./mihoyo/dailyNote.js"))
}]);

export { router_default as default };