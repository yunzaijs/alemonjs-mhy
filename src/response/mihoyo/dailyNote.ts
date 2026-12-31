import { getIoRedis } from '@alemonjs/db';
import { pokeChoice, preferenceKey } from '@src/model/mihoyo/preferences';
import { getUserUids } from '@src/model/mihoyo/account';
import NoteOverview, { noteText, type NoteEntry } from '@src/img/views/NoteOverview.js';
import { getUserCookie, getUserMainUid } from '@src/model/mihoyo/account';
import { queryFailure, sendCard, gameHelp, type CardButton, gamePrefix } from './cardReply';
import { resolveGame } from '@src/model/mw';
/**
 * 体力查询
 * 命令: /体力 / /原神体力 / /星铁体力 / /绝区零体力 / /树脂 / /查询体力
 */
import DailyNoteCard, { type DailyNoteData } from '@src/img/views/DailyNoteCard.js';
import { queryMihoyoApi } from '@src/model/mihoyo/query';
import type { MihoyoGame } from '@src/model/mihoyo/types';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';

const GAME_NAMES: Record<MihoyoGame, string> = {
  gs: '原神',
  sr: '星穹铁道',
  zzz: '绝区零'
};

// ─── 入口 ────────────────────────────────────────────

export default async (e: EventsEnum, next: () => void) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create', 'notice.create', 'private.notice.create']
  });

  const userId = event.UserId;
  let text = e.MessageText ?? '';

  if (e.name === 'notice.create' || e.name === 'private.notice.create') {
    if (e.value?.sub_type !== 'poke' || !e.BotId || String(e.value.target_id) !== String(e.BotId) || String(userId) === String(e.BotId)) return next();
    const choice = await pokeChoice(userId);

    if (!choice.endsWith('体力')) return next();
    text = '/' + choice;
  }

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

    if (!cookie?.ck) return sendCard(event, false, [[['登录教程', '/米游社ck帮助']]], '请先私聊机器人扫码登录并绑定游戏角色。');
    if (!games.length) {
      return sendCard(
        event,
        false,
        [
          [
            ['账号状态', '/米游社检查ck'],
            ['登录教程', '/米游社ck帮助'],
            ['游戏导航', '/米哈游帮助']
          ]
        ],
        '当前账号没有可显示的便签角色。总便签支持原神、星穹铁道、绝区零和崩坏3。'
      );
    }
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

    return sendCard(event, renderComponentIsHtmlToBuffer(NoteOverview, { data }), actions, noteText(data));
  }
  const game = resolveGame(text);

  if (text.includes('多账号体力') && game !== 'bh3') {
    const help = [[gameHelp(game)]];

    if (event.name !== 'private.message.create') return sendCard(event, false, help, '多账号体力仅限本人私聊。');
    const cookie = await getUserCookie(userId);
    const uids = [...new Set((await getUserUids(userId, game)).filter(uid => cookie?.uids?.[game]?.includes(uid)))];

    if (!uids.length)
      return sendCard(
        event,
        false,
        [
          [
            ['账号列表', gamePrefix[game] + 'uid'],
            ['扫码登录', '/米游社扫码登录']
          ]
        ],
        '请先扫码登录并绑定对应角色。'
      );
    const pages = Math.ceil(uids.length / 4);
    const page = Math.max(1, Math.min(pages, Number(text.match(/第(\d+)页/)?.[1] ?? 1)));
    const visible = uids.slice((page - 1) * 4, page * 4);
    const data = await Promise.all(
      visible.map(async (uid): Promise<NoteEntry> => {
        const r = await queryMihoyoApi({ userId, game, api: 'dailyNote', noteUid: uid, cached: false }).catch(() => undefined);
        const nickname = 'UID ' + uid;

        return r?.success && r.uid === uid ? { game, nickname, note: { ...r.data, game } } : { game, nickname, error: '未获取，请稍后重试' };
      })
    );
    const now = await getUserCookie(userId);
    const current = await getUserUids(userId, game);

    if (!now || now.ltuid !== cookie?.ltuid || visible.some(uid => !now.uids[game]?.includes(uid) || !current.includes(uid)))
      return sendCard(event, false, help, '绑定已变化，请重试。');
    const nav: CardButton[] = [];
    const cmd = gamePrefix[game] + '多账号体力 第';

    if (page > 1) nav.push(['上页', cmd + (page - 1) + '页']);
    nav.push(['刷新', cmd + page + '页']);
    if (page < pages) nav.push(['下页', cmd + (page + 1) + '页']);

    return sendCard(event, renderComponentIsHtmlToBuffer(NoteOverview, { data }), [nav], noteText(data));
  }
  const result = await queryMihoyoApi({
    userId,
    game,
    api: 'dailyNote',
    cached: false
  });

  if (!result.success) return queryFailure(event, game, e.MessageText.trim(), `[${GAME_NAMES[game]}体力] ${result.message}`);

  const noteData = { ...result.data, game, uid: result.uid ?? '' } as DailyNoteData;
  const base = gamePrefix[game];
  const third: CardButton = game === 'sr' ? ['星琼', base + '星琼'] : [game === 'zzz' ? '绳匠档案' : '探索', base + '探索'];
  const rows: CardButton[][] = [[['刷新', base + '体力'], [game === 'zzz' ? '代理人' : '角色', base + '角色'], third, gameHelp(game)]];

  if ((await getUserUids(userId, game)).length > 1)
    rows.push([['切换账号', base + 'uid'], ...(event.name.includes('private') ? [['多账号', base + '多账号体力'] as CardButton] : [])]);
  if ((await getIoRedis().get(preferenceKey(userId, 'note'))) === '精简')
    return sendCard(event, renderComponentIsHtmlToBuffer(NoteOverview, { data: [{ game, note: noteData }] }), rows, noteText([{ game, note: noteData }]));
  await sendCard(event, renderComponentIsHtmlToBuffer(DailyNoteCard, { data: noteData }), rows, noteText([{ game, note: noteData }]));
};
