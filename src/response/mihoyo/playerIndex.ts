import { prepareIcons } from '@src/model/mihoyo/artwork';
import { queryFailure, sendCard, gameHelp, type CardButton, gamePrefix } from './cardReply';
import { resolveGame } from '@src/model/mw';
/**
 * 账号角色概览
 * 命令: #角色 / #原神角色 / #星铁角色 / #绝区零角色
 */
import PlayerIndexCard, { featured, type PlayerIndexCardProps } from '@src/img/views/PlayerIndexCard.js';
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

  if (game === 'bh3') return;

  const result = await queryMihoyoApi({
    userId,
    game,
    api: 'index'
  });

  if (!result.success) return queryFailure(event, game, e.MessageText.trim(), `[${GAME_NAMES[game]}角色] ${result.message}`);

  const cardData = { ...result.data, game, uid: result.uid ?? '' } as PlayerIndexCardProps['data'];
  const top = featured(cardData);
  const lead = top[0];
  const avatar = { icon: cardData.role?.avatar };

  await Promise.all([prepareIcons(top, game), prepareIcons([avatar]), lead && 'weapon' in lead && lead.weapon && prepareIcons([lead.weapon], 'weapon')]);
  if (cardData.role) cardData.role = { ...cardData.role, avatar: avatar.icon };
  const base = gamePrefix[game];
  const rows: CardButton[][] = [
    [
      ['体力', base + '体力'],
      game === 'zzz' ? ['邦布', '/邦布'] : ['战绩', base + '深渊'],
      game === 'gs' ? ['武器', '/原神武器'] : game === 'sr' ? ['虚构叙事', '/星铁虚构叙事'] : ['绳匠档案', '/绝区零探索'],
      gameHelp(game)
    ]
  ];

  await sendCard(
    event,
    renderComponentIsHtmlToBuffer(PlayerIndexCard, { data: cardData }),
    rows,
    [
      'UID ' + cardData.uid,
      cardData.game === 'gs'
        ? '活跃 ' + cardData.stats?.active_day_number + ' 天 · 成就 ' + cardData.stats?.achievement_number + ' · 角色 ' + cardData.stats?.avatar_number
        : '活跃 ' +
          cardData.stats?.active_days +
          ' 天 · 成就 ' +
          (cardData.game === 'sr' ? cardData.stats?.achievement_num : cardData.stats?.achievement_count) +
          ' · 角色 ' +
          cardData.stats?.avatar_num,
      ...top.map(a => ('name' in a ? a.name : a.name_mi18n) + ' Lv.' + a.level)
    ].join('\n')
  );
};
