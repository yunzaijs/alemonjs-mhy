import { queryFailure, sendCard, gameHelp, type CardButton, gamePrefix } from './cardReply';
import { resolveGame } from '@src/model/mw';
/**
 * 探索 / 宝箱 / 成就 查询
 * 命令: /探索 / /宝箱 / /成就 / /尘歌壶
 */
import RoleExploreCard, { type RoleExploreData } from '@src/img/views/RoleExploreCard.js';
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

  if (!result.success) return queryFailure(event, game, e.MessageText.trim(), `[${GAME_NAMES[game]}探索] ${result.message}`);

  const cardData = { ...result.data, game, uid: result.uid ?? '' } as RoleExploreData;
  const base = gamePrefix[game];
  const rows: CardButton[][] = [[[game === 'zzz' ? '代理人' : '角色', base + '角色'], ['体力', base + '体力'], gameHelp(game)]];

  await sendCard(
    event,
    renderComponentIsHtmlToBuffer(RoleExploreCard, { data: cardData }),
    rows,
    cardData.game === 'gs'
      ? [
          '世界探索',
          '成就 ' + (cardData.stats?.achievement_number ?? '—'),
          '华丽宝箱 ' + (cardData.stats?.luxurious_chest_number ?? '—') + ' · 珍贵宝箱 ' + (cardData.stats?.precious_chest_number ?? '—'),
          '风神瞳 ' + (cardData.stats?.anemoculus_number ?? '—') + ' · 岩神瞳 ' + (cardData.stats?.geoculus_number ?? '—'),
          ...(cardData.world_explorations ?? []).map(w => w.name + ' ' + w.exploration_percentage / 10 + '%')
        ].join('\n')
      : cardData.game === 'sr'
        ? '活跃 ' +
          (cardData.stats?.active_days ?? '—') +
          ' 天 · 角色 ' +
          (cardData.stats?.avatar_num ?? '—') +
          '\n宝箱 ' +
          cardData.stats?.chest_num +
          ' · 成就 ' +
          cardData.stats?.achievement_num
        : '成就 ' +
          (cardData.stats?.achievement_count ?? '—') +
          ' · 本期进度 ' +
          (cardData.stats?.cur_period_zone_layer_count ?? '—') +
          ' 层\n代理人 ' +
          cardData.stats?.avatar_num +
          ' · 邦布 ' +
          cardData.stats?.buddy_num
  );
};
