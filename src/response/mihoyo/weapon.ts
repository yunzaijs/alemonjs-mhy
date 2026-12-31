import { prepareIcons } from '@src/model/mihoyo/artwork';
import { queryFailure, sendCard, gameHelp, type CardButton, paging } from './cardReply';
/**
 * 武器查询
 * 命令: #武器 / #五星武器 / #四星武器
 */
import WeaponCard, { weaponPage, type WeaponCardData } from '@src/img/views/WeaponCard.js';
import { queryMihoyoApi } from '@src/model/mihoyo/query';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';

export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const userId = event.UserId;
  const text = e.MessageText ?? '';

  const result = await queryMihoyoApi({
    userId,
    game: 'gs',
    api: 'character',
    body: {}
  });

  if (!result.success) return queryFailure(event, 'gs', e.MessageText.trim(), `[武器] ${result.message}`);

  const cardData: WeaponCardData = { uid: result.uid ?? '', avatars: result.data.avatars ?? [], filterText: text };
  const page = weaponPage(cardData);

  await prepareIcons(
    page.items.map(a => a.weapon),
    'weapon'
  );
  const command = '/原神' + (page.rarity === 5 ? '五星' : page.rarity === 4 ? '四星' : '') + '武器';
  const rows: CardButton[][] = [
    paging(command, page),
    [['全部', '/原神武器'], ['五星', '/原神五星武器'], ['四星', '/原神四星武器'], ['角色', '/原神角色'], gameHelp('gs')]
  ];

  await sendCard(
    event,
    renderComponentIsHtmlToBuffer(WeaponCard, { data: cardData }),
    rows,
    ['武器 · 第 ' + page.page + ' 页', ...page.items.map(({ weapon: w, name }) => w.name + ' Lv.' + w.level + ' 精炼' + w.affix_level + ' · ' + name)].join(
      '\n'
    )
  );
};
