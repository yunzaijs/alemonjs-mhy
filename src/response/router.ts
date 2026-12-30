import {
  incomeCommand,
  publishedCalendar,
  nxxCommand,
  communityNews,
  userSettings,
  multipleNotes,
  subscriptionCommand,
  planetCommand,
  bh3RouteRules,
  bh2Command,
  accountRouteRules,
  gsRouteRules,
  mihoyoRouteRules,
  srRouteRules
} from '@src/constants/mihoyo';
import { defineRouter, lazy } from 'alemonjs';

export default defineRouter([
  {
    // 局部中间件
    // 仅限消息和交互事件处理
    selects: ['private.message.create', 'message.create', 'interaction.create', 'private.interaction.create'],
    handler: lazy(() => import('@src/response/mw')),
    children: [
      { regular: /^[/!！#＃]米游社(?:确认|取消) (?:gs:|sr:|zzz:|bh3:|bh2:|hyg:|nxx:)?[a-f0-9]{20}$/, handler: lazy(() => import('./mihoyo/confirmAccount')) },
      {
        regular: /^[!！/#＃](?:米游社?|米哈游)(?:(?:安装|更新|检查|修复|卸载|缺失)?素材)(?:\s*[\u4e00-\u9fff0-9a-zA-Z：:]{0,32})$/,
        handler: lazy(() => import('@src/response/mihoyo/materials'))
      },
      { regular: userSettings, handler: lazy(() => import('@src/response/mihoyo/preferences')) },
      { regular: multipleNotes, handler: lazy(() => import('@src/response/mihoyo/dailyNote')) },
      { regular: gsRouteRules.talentRefresh, handler: lazy(() => import('@src/response/mihoyo/talentRefresh')) },
      { regular: subscriptionCommand, handler: lazy(() => import('@src/response/mihoyo/subscriptions')) },
      { regular: incomeCommand, handler: lazy(() => import('@src/response/mihoyo/napLedger')) },
      { regular: publishedCalendar, handler: lazy(() => import('@src/response/mihoyo/mysNews')) },
      { regular: nxxCommand, handler: lazy(() => import('@src/response/mihoyo/nxx')) },
      { regular: planetCommand, handler: lazy(() => import('@src/response/mihoyo/planet')) },
      {
        regular: communityNews,
        handler: lazy(() => import('@src/response/mihoyo/mysNews'))
      },
      { regular: bh3RouteRules.bindUid, handler: lazy(() => import('@src/response/mihoyo/bindUid')) },
      { regular: bh3RouteRules.switchUid, handler: lazy(() => import('@src/response/mihoyo/showUid')) },
      { regular: bh3RouteRules.showUid, handler: lazy(() => import('@src/response/mihoyo/showUid')) },
      { regular: bh3RouteRules.delUid, handler: lazy(() => import('@src/response/mihoyo/delUid')) },
      { regular: bh3RouteRules.archive, handler: lazy(() => import('@src/response/mihoyo/bh3Archive')) },
      { regular: bh3RouteRules.cookie, handler: lazy(() => import('@src/response/mihoyo/bindCk')) },
      { regular: bh3RouteRules.record, handler: lazy(() => import('@src/response/mihoyo/bh3')) },
      { regular: bh3RouteRules.guide, handler: lazy(() => import('@src/response/mihoyo/bh3Guide')) },
      { regular: bh2Command, handler: lazy(() => import('@src/response/mihoyo/bh2')) },
      // ─── 原神统一入口 ────────────────────────────
      {
        regular: gsRouteRules.calendar,
        handler: lazy(() => import('@src/response/mihoyo/companion'))
      },
      {
        regular: gsRouteRules.roster,
        handler: lazy(() => import('@src/response/mihoyo/companion'))
      },
      {
        regular: gsRouteRules.training,
        handler: lazy(() => import('@src/response/mihoyo/companion'))
      },
      {
        regular: gsRouteRules.hardChallenge,
        handler: lazy(() => import('@src/response/mihoyo/companion'))
      },
      {
        regular: gsRouteRules.materials,
        handler: lazy(() => import('@src/response/mihoyo/companion'))
      },
      {
        regular: gsRouteRules.help,
        handler: lazy(() => import('@src/response/mihoyo/help'))
      },
      {
        regular: gsRouteRules.bindUid,
        handler: lazy(() => import('@src/response/mihoyo/bindUid'))
      },
      {
        regular: gsRouteRules.switchUid,
        handler: lazy(() => import('@src/response/mihoyo/showUid'))
      },
      {
        regular: gsRouteRules.showUid,
        handler: lazy(() => import('@src/response/mihoyo/showUid'))
      },
      {
        regular: gsRouteRules.delUid,
        handler: lazy(() => import('@src/response/mihoyo/delUid'))
      },
      {
        regular: gsRouteRules.dailyNote,
        handler: lazy(() => import('@src/response/mihoyo/dailyNote'))
      },
      {
        regular: gsRouteRules.playerIndex,
        handler: lazy(() => import('@src/response/mihoyo/playerIndex'))
      },
      {
        regular: gsRouteRules.spiralAbyss,
        handler: lazy(() => import('@src/response/mihoyo/spiralAbyss'))
      },
      {
        regular: gsRouteRules.roleExplore,
        handler: lazy(() => import('@src/response/mihoyo/roleExplore'))
      },
      {
        regular: gsRouteRules.weapon,
        handler: lazy(() => import('@src/response/mihoyo/weapon'))
      },
      {
        regular: gsRouteRules.roleCombat,
        handler: lazy(() => import('@src/response/mihoyo/roleCombat'))
      },
      {
        regular: gsRouteRules.ledger,
        handler: lazy(() => import('@src/response/mihoyo/ledger'))
      },
      {
        regular: gsRouteRules.exchange,
        handler: lazy(() => import('@src/response/mihoyo/exchange'))
      },
      {
        regular: gsRouteRules.useCode,
        handler: lazy(() => import('@src/response/mihoyo/useCode'))
      },
      {
        regular: gsRouteRules.mysNews,
        handler: lazy(() => import('@src/response/mihoyo/mysNews'))
      },
      {
        regular: gsRouteRules.gameSign,
        handler: lazy(() => import('@src/response/mihoyo/gameSign'))
      },
      {
        regular: gsRouteRules.sevenSaints,
        handler: lazy(() => import('@src/response/mihoyo/sevenSaints'))
      },
      {
        regular: gsRouteRules.birthday,
        handler: lazy(() => import('@src/response/mihoyo/birthday'))
      },
      // ─── 星铁统一入口 ────────────────────────────
      {
        regular: srRouteRules.calendar,
        handler: lazy(() => import('@src/response/mihoyo/companion'))
      },
      {
        regular: srRouteRules.roster,
        handler: lazy(() => import('@src/response/mihoyo/companion'))
      },
      {
        regular: srRouteRules.training,
        handler: lazy(() => import('@src/response/mihoyo/companion'))
      },
      {
        regular: srRouteRules.help,
        handler: lazy(() => import('@src/response/mihoyo/help'))
      },
      {
        regular: srRouteRules.bindUid,
        handler: lazy(() => import('@src/response/mihoyo/bindUid'))
      },
      {
        regular: srRouteRules.switchUid,
        handler: lazy(() => import('@src/response/mihoyo/showUid'))
      },
      {
        regular: srRouteRules.showUid,
        handler: lazy(() => import('@src/response/mihoyo/showUid'))
      },
      {
        regular: srRouteRules.delUid,
        handler: lazy(() => import('@src/response/mihoyo/delUid'))
      },
      {
        regular: srRouteRules.dailyNote,
        handler: lazy(() => import('@src/response/mihoyo/dailyNote'))
      },
      {
        regular: srRouteRules.playerIndex,
        handler: lazy(() => import('@src/response/mihoyo/playerIndex'))
      },
      {
        regular: srRouteRules.spiralAbyss,
        handler: lazy(() => import('@src/response/mihoyo/spiralAbyss'))
      },
      {
        regular: srRouteRules.ledger,
        handler: lazy(() => import('@src/response/mihoyo/ledger'))
      },
      {
        regular: srRouteRules.exchange,
        handler: lazy(() => import('@src/response/mihoyo/exchange'))
      },
      {
        regular: srRouteRules.useCode,
        handler: lazy(() => import('@src/response/mihoyo/useCode'))
      },
      {
        regular: srRouteRules.roleExplore,
        handler: lazy(() => import('@src/response/mihoyo/roleExplore'))
      },
      {
        regular: srRouteRules.mysNews,
        handler: lazy(() => import('@src/response/mihoyo/mysNews'))
      },
      {
        regular: srRouteRules.gameSign,
        handler: lazy(() => import('@src/response/mihoyo/gameSign'))
      },
      // ─── 账号 ────────────────────────────────────
      {
        regular: accountRouteRules.help,
        handler: lazy(() => import('@src/response/mihoyo/help'))
      },
      {
        regular: accountRouteRules.bindCk,
        handler: lazy(() => import('@src/response/mihoyo/bindCk'))
      },
      {
        regular: accountRouteRules.cookieAccept,
        handler: lazy(() => import('@src/response/mihoyo/bindCk'))
      },
      {
        regular: accountRouteRules.myCk,
        handler: lazy(() => import('@src/response/mihoyo/myCk'))
      },
      {
        regular: accountRouteRules.ckHelp,
        handler: lazy(() => import('@src/response/mihoyo/ckHelp'))
      },
      {
        regular: accountRouteRules.ckCheck,
        handler: lazy(() => import('@src/response/mihoyo/ckCheck'))
      },
      // ─── 其他游戏 ────────────────────────────────
      {
        regular: mihoyoRouteRules.calendar,
        handler: lazy(() => import('@src/response/mihoyo/companion'))
      },
      {
        regular: mihoyoRouteRules.roster,
        handler: lazy(() => import('@src/response/mihoyo/companion'))
      },
      {
        regular: mihoyoRouteRules.training,
        handler: lazy(() => import('@src/response/mihoyo/companion'))
      },
      {
        regular: mihoyoRouteRules.help,
        handler: lazy(() => import('@src/response/mihoyo/help'))
      },
      {
        regular: mihoyoRouteRules.bindUid,
        handler: lazy(() => import('@src/response/mihoyo/bindUid'))
      },
      {
        regular: mihoyoRouteRules.switchUid,
        handler: lazy(() => import('@src/response/mihoyo/showUid'))
      },
      {
        regular: mihoyoRouteRules.showUid,
        handler: lazy(() => import('@src/response/mihoyo/showUid'))
      },
      {
        regular: mihoyoRouteRules.delUid,
        handler: lazy(() => import('@src/response/mihoyo/delUid'))
      },
      {
        regular: mihoyoRouteRules.dailyNote,
        handler: lazy(() => import('@src/response/mihoyo/dailyNote'))
      },
      {
        regular: mihoyoRouteRules.playerIndex,
        handler: lazy(() => import('@src/response/mihoyo/playerIndex'))
      },
      {
        regular: mihoyoRouteRules.roleExplore,
        handler: lazy(() => import('@src/response/mihoyo/roleExplore'))
      },
      {
        regular: mihoyoRouteRules.buddy,
        handler: lazy(() => import('@src/response/mihoyo/buddy'))
      },
      {
        regular: mihoyoRouteRules.exchange,
        handler: lazy(() => import('@src/response/mihoyo/exchange'))
      },
      {
        regular: mihoyoRouteRules.bh3News,
        handler: lazy(() => import('@src/response/mihoyo/mysNews'))
      },
      {
        regular: mihoyoRouteRules.mysNews,
        handler: lazy(() => import('@src/response/mihoyo/mysNews'))
      },
      // ─── stoken ──────────────────────────────────
      {
        regular: accountRouteRules.bindStoken,
        handler: lazy(() => import('@src/response/mihoyo/bindStoken'))
      },
      {
        regular: accountRouteRules.stokenAccept,
        handler: lazy(() => import('@src/response/mihoyo/bindStoken'))
      },
      {
        regular: accountRouteRules.myStoken,
        handler: lazy(() => import('@src/response/mihoyo/bindStoken'))
      },
      {
        regular: accountRouteRules.delStoken,
        handler: lazy(() => import('@src/response/mihoyo/bindStoken'))
      },
      // ─── 签到 ────────────────────────────────────
      {
        regular: mihoyoRouteRules.gameSign,
        handler: lazy(() => import('@src/response/mihoyo/gameSign'))
      },
      {
        regular: accountRouteRules.bbsSign,
        handler: lazy(() => import('@src/response/mihoyo/bbsSign'))
      },
      // ─── 扫码登录 ────────────────────────────────
      {
        regular: accountRouteRules.qrLogin,
        handler: lazy(() => import('@src/response/mihoyo/qrLogin'))
      },
      // ─── 兑换码使用 ──────────────────────────────
      {
        regular: mihoyoRouteRules.useCode,
        handler: lazy(() => import('@src/response/mihoyo/useCode'))
      },
      // ─── 充值记录 ────────────────────────────────
      {
        regular: accountRouteRules.payLog,
        handler: lazy(() => import('@src/response/mihoyo/payLog'))
      },
      {
        regular: accountRouteRules.payLogAuth,
        handler: lazy(() => import('@src/response/mihoyo/payLog'))
      }
    ]
  },
  { selects: ['notice.create', 'private.notice.create'], handler: lazy(() => import('@src/response/mihoyo/dailyNote')) }
]);
