import { prepareIcons } from '@src/model/mihoyo/artwork';
import { sendCard, gameHelp, type CardButton, paging } from './cardReply';
/**
 * 邦布查询（绝区零）
 * 命令: #邦布
 */
import BuddyCard, { buddyPage, type BuddyCardData } from '@src/img/views/BuddyCard.js';
import { queryMihoyoApi } from '@src/model/mihoyo/query';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from 'jsxp';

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

  if (!result.success) return sendCard(event, false, [[['登录教程', '/米游社ck帮助'], gameHelp('zzz')]], `[邦布] ${result.message}`);

  const cardData: BuddyCardData = { uid: result.uid ?? '', list: result.data.list ?? [], command: e.MessageText };

  await prepareIcons(buddyPage(cardData).items, 'buddy');
  const rows: CardButton[][] = [paging('/邦布', buddyPage(cardData)), [['代理人', '/绝区零角色'], ['电量', '/绝区零电量'], gameHelp('zzz')]];

  await sendCard(event, renderComponentIsHtmlToBuffer(BuddyCard, { data: cardData }), rows);
};
