import { resolveGame } from '@src/model/mw';
import { sendCard, gameHelp, type CardButton, gamePrefix } from './cardReply';
/**
 * 深渊 / 忘却之庭 / 虚构叙事查询
 * 命令: #深渊 / #上期深渊 / #星铁深渊 / #忘却之庭
 */
import SpiralAbyssCard, { type SpiralAbyssData } from '@src/img/views/SpiralAbyssCard.js';
import { queryMihoyoApi } from '@src/model/mihoyo/query';
import type { MihoyoGame } from '@src/model/mihoyo/types';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from 'jsxp';

const ABYSS_NAMES: Record<MihoyoGame, string> = {
  gs: '深境螺旋',
  sr: '忘却之庭',
  zzz: '式舆防卫战'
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

  // ZZZ 暂无深渊接口
  if (game === 'zzz') return sendCard(event, false, [[gameHelp(game)]], '绝区零暂不支持此查询。');

  // 上期 / 本期
  const isLast = /上期|往期/.test(text);
  const fiction = text.includes('虚构叙事');
  const scheduleType = isLast ? 2 : 1;

  const result = await queryMihoyoApi({
    userId,
    game,
    api: fiction ? 'pureFiction' : 'spiralAbyss',
    cached: false,
    query: { schedule_type: scheduleType, ...(game === 'sr' ? { need_all: true } : {}) }
  });

  if (!result.success)
    return sendCard(event, false, [[['登录教程', '/米游社ck帮助'], gameHelp(game)]], `[${fiction ? '虚构叙事' : ABYSS_NAMES[game]}] ${result.message}`);

  const cardData = { ...result.data, game, fiction, previous: isLast, uid: result.uid ?? '' } as SpiralAbyssData;
  const cmd = gamePrefix[game] + (fiction ? '虚构叙事' : '深渊');
  const rows: CardButton[][] = [[['上期', cmd + '上期'], ['本期', cmd + '本期'], ['角色', gamePrefix[game] + '角色'], gameHelp(game)]];

  await sendCard(event, renderComponentIsHtmlToBuffer(SpiralAbyssCard, { data: cardData }), rows);
};
