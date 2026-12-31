import { battlePeriod, battleQuery } from '@src/model/mihoyo/battle';
import { prepareIcons } from '@src/model/mihoyo/artwork';
import { queryFailure, sendCard, gameHelp, type CardButton } from './cardReply';
/**
 * 幻想真境剧诗
 * 命令: #剧诗 / #幻想真境剧诗
 */
import RoleCombatCard, { type RoleCombatData } from '@src/img/views/RoleCombatCard.js';
import { queryMihoyoApi } from '@src/model/mihoyo/query';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';

// ─── 入口 ────────────────────────────────────────────

export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const userId = event.UserId;

  const result = await queryMihoyoApi({
    userId,
    game: 'gs',
    api: 'roleCombat',
    query: { need_detail: true }
  });

  if (!result.success) return queryFailure(event, 'gs', e.MessageText.trim(), `[剧诗] ${result.message}`);

  const { previous } = battleQuery(e.MessageText ?? '');
  const source = result.data as unknown as RoleCombatData;
  const run = battlePeriod(source.data, previous);
  const cardData: RoleCombatData = {
    previous,
    uid: result.uid ?? '',
    data: run ? [run] : [],
    has_data: !!run?.stat && (run.has_data ?? source.has_data ?? true),
    has_detail_data: run?.has_detail_data ?? source.has_detail_data ?? !!run?.detail?.rounds_data?.length
  };

  if (cardData.has_data && cardData.has_detail_data) await prepareIcons(cardData.data?.[0]?.detail?.rounds_data?.flatMap(r => r.avatars ?? []) ?? [], 'gs');
  const rows: CardButton[][] = [
    [
      ['本期', '/原神剧诗'],
      ['上期', '/原神上期剧诗']
    ],
    [['深境螺旋', '/原神深渊'], ['角色', '/原神角色'], gameHelp('gs')]
  ];

  await sendCard(
    event,
    renderComponentIsHtmlToBuffer(RoleCombatCard, { data: cardData }),
    rows,
    (cardData.previous ? '上期' : '本期') +
      ' · 幻想真境剧诗\n' +
      (run?.stat ? '第 ' + run.stat.max_round_id + ' 幕\n助战 ' + (run.stat.rent_cnt ?? '—') + ' 次 · 金币 ' + (run.stat.coin_num ?? '—') : '暂无记录')
  );
};
