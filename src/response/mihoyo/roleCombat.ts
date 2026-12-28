import { prepareIcons } from '@src/model/mihoyo/artwork';
import { sendCard, gameHelp, type CardButton } from './cardReply';
/**
 * 幻想真境剧诗
 * 命令: #剧诗 / #幻想真境剧诗
 */
import RoleCombatCard, { type RoleCombatData } from '@src/img/views/RoleCombatCard.js';
import { queryMihoyoApi } from '@src/model/mihoyo/query';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from 'jsxp';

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

  if (!result.success) return sendCard(event, false, [[['登录教程', '/米游社ck帮助'], gameHelp('gs')]], `[剧诗] ${result.message}`);

  const cardData = { ...result.data, uid: result.uid ?? '' } as RoleCombatData;

  if (cardData.has_data && cardData.has_detail_data) await prepareIcons(cardData.data?.[0]?.detail?.rounds_data?.flatMap(r => r.avatars ?? []) ?? [], 'gs');
  const rows: CardButton[][] = [[['深境螺旋', '/原神深渊'], ['角色', '/原神角色'], gameHelp('gs')]];

  await sendCard(event, renderComponentIsHtmlToBuffer(RoleCombatCard, { data: cardData }), rows);
};
