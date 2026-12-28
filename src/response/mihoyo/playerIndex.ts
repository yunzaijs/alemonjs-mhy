import { sendCard, gameHelp, type CardButton, gamePrefix } from './cardReply';
import { resolveGame } from '@src/model/mw';
/**
 * 角色面板查询
 * 命令: #角色 / #原神角色 / #星铁角色 / #绝区零角色
 */
import PlayerIndexCard, { type PlayerIndexData } from '@src/img/views/PlayerIndexCard.js';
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

  if (!result.success) return sendCard(event, false, [[['登录教程', '/米游社ck帮助'], gameHelp(game)]], `[${GAME_NAMES[game]}角色] ${result.message}`);

  const cardData = { ...result.data, game, uid: result.uid ?? '' } as PlayerIndexData;
  const base = gamePrefix[game];
  const rows: CardButton[][] = [
    [
      ['体力', base + '体力'],
      game === 'zzz' ? ['邦布', '/邦布'] : ['战绩', base + '深渊'],
      game === 'gs' ? ['武器', '/原神武器'] : game === 'sr' ? ['虚构叙事', '/星铁虚构叙事'] : ['绳匠档案', '/绝区零探索'],
      gameHelp(game)
    ]
  ];

  await sendCard(event, renderComponentIsHtmlToBuffer(PlayerIndexCard, { data: cardData }), rows);
};
