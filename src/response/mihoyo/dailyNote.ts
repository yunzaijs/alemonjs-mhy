import { sendCard, gameHelp, type CardButton, gamePrefix } from './cardReply';
import { resolveGame } from '@src/model/mw';
/**
 * 体力查询
 * 命令: #体力 / #原神体力 / #星铁体力 / #绝区零体力 / #树脂 / #查询体力
 */
import DailyNoteCard, { type DailyNoteData } from '@src/img/views/DailyNoteCard.js';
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
    api: 'dailyNote',
    cached: false
  });

  if (!result.success) return sendCard(event, false, [[['登录教程', '/米游社ck帮助'], gameHelp(game)]], `[${GAME_NAMES[game]}体力] ${result.message}`);

  const noteData = { ...result.data, game, uid: result.uid ?? '' } as DailyNoteData;
  const base = gamePrefix[game];
  const third: CardButton = game === 'sr' ? ['星琼', base + '星琼'] : [game === 'zzz' ? '绳匠档案' : '探索', base + '探索'];
  const rows: CardButton[][] = [[['刷新', base + '体力'], [game === 'zzz' ? '代理人' : '角色', base + '角色'], third, gameHelp(game)]];

  await sendCard(event, renderComponentIsHtmlToBuffer(DailyNoteCard, { data: noteData }), rows);
};
