import { prepareIcons } from '@src/model/mihoyo/artwork';
import { queryFailure, sendCard, gameHelp, type CardButton, paging } from './cardReply';
/**
 * 邦布查询（绝区零）
 * 命令: /邦布
 */
import BuddyCard, { buddyPage, type BuddyCardData } from '@src/img/views/BuddyCard.js';
import { queryMihoyoApi } from '@src/model/mihoyo/query';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';

export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const userId = event.UserId;

  const result = await queryMihoyoApi({
    userId,
    game: 'zzz',
    api: 'buddy'
  });

  if (!result.success) return queryFailure(event, 'zzz', e.MessageText.trim(), `[邦布] ${result.message}`);

  const cardData: BuddyCardData = { uid: result.uid ?? '', list: result.data.list ?? [], command: e.MessageText };

  await prepareIcons(buddyPage(cardData).items, 'buddy');
  const rows: CardButton[][] = [paging('/邦布', buddyPage(cardData)), [['代理人', '/绝区零角色'], ['电量', '/绝区零电量'], gameHelp('zzz')]];

  await sendCard(
    event,
    renderComponentIsHtmlToBuffer(BuddyCard, { data: cardData }),
    rows,
    ['邦布 · 共 ' + cardData.list.length + ' 只', ...buddyPage(cardData).items.map(b => (b.name || b.name_mi18n) + ' Lv.' + b.level)].join('\n')
  );
};
