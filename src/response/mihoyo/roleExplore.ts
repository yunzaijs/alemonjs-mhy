import { sendCard, gameHelp, type CardButton, gamePrefix } from './cardReply';
import { resolveGame } from '@src/model/mw';
/**
 * 探索 / 宝箱 / 成就 查询
 * 命令: #探索 / #宝箱 / #成就 / #尘歌壶
 */
import RoleExploreCard, { type RoleExploreData } from '@src/img/views/RoleExploreCard.js';
import { queryMihoyoApi } from '@src/model/mihoyo/query';
import type { MihoyoGame } from '@src/model/mihoyo/types';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from 'jsxp';

const GAME_NAMES: Record<MihoyoGame, string> = {
  gs: '原神',
  sr: '星穹铁道',
  zzz: '绝区零'
};

// ─── 入口 ────────────────────────────────────────────

export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const userId = event.UserId;
  const text = e.MessageText ?? '';
  const game = resolveGame(text);

  const result = await queryMihoyoApi({
    userId,
    game,
    api: 'index'
  });

  if (!result.success) return sendCard(event, false, [[['登录教程', '/米游社ck帮助'], gameHelp(game)]], `[${GAME_NAMES[game]}探索] ${result.message}`);

  const cardData = { ...result.data, game, uid: result.uid ?? '' } as RoleExploreData;
  const base = gamePrefix[game];
  const rows: CardButton[][] = [[[game === 'zzz' ? '代理人' : '角色', base + '角色'], ['体力', base + '体力'], gameHelp(game)]];

  await sendCard(event, renderComponentIsHtmlToBuffer(RoleExploreCard, { data: cardData }), rows);
};
