import NoteOverview, { type NoteEntry } from '@src/img/views/NoteOverview.js';
import { getUserCookie, getUserMainUid } from '@src/model/mihoyo/account';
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

  if (/米哈游|全部体力/.test(text)) {
    const cookie = await getUserCookie(userId);
    const actions: CardButton[][] = [
      [
        ['原神', '/原神体力'],
        ['星铁', '/星铁体力'],
        ['绝区零', '/绝区零体力']
      ],
      [
        ['崩三', '/崩三体力'],
        ['签到', '/全部签到'],
        ['刷新', '/米哈游便签']
      ]
    ];
    const games = (['gs', 'sr', 'zzz', 'bh3'] as const).filter(game => cookie?.uids?.[game]?.length);

    if (!games.length) return sendCard(event, false, [[['登录教程', '/米游社ck帮助']]], '请先私聊机器人扫码登录并绑定游戏角色。');
    const data = await Promise.all(
      games.map(async (game): Promise<NoteEntry> => {
        try {
          const uid = await getUserMainUid(userId, game);

          if (!uid || !cookie?.uids?.[game]?.includes(uid)) return { game, error: '请切换至已登录角色' };
          const result = await queryMihoyoApi({ userId, game, api: 'dailyNote', cached: false });

          if (!result.success || result.uid !== uid) return { game, error: result.success ? '角色已切换，请刷新' : result.message };

          return { game, note: { ...result.data, game } as NoteEntry['note'] };
        } catch {
          return { game, error: '查询失败，请稍后重试' };
        }
      })
    );

    return sendCard(event, renderComponentIsHtmlToBuffer(NoteOverview, { data }), actions);
  }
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
