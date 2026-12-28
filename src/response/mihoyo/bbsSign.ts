import { createEvent, EventsEnum } from 'alemonjs';
import { sendCard, type CardButton } from './cardReply';
import { sendResult } from './resultReply';
import { performBbsSign } from '@src/model/mihoyo/sign';
export default async (e: EventsEnum) => {
  const event = createEvent({ event: e, selects: ['message.create', 'private.message.create'] });
  const result = await performBbsSign(event.UserId);
  const actions: CardButton[][] = [
    [
      ['账号中心', '/米游社帮助'],
      ['游戏导航', '/米哈游帮助']
    ]
  ];

  if (!result.success) return sendCard(event, false, [[['登录教程', '/米游社ck帮助']], ...actions], result.message.replace('#扫码登录', '/米游社扫码登录'));

  return sendResult(event, 'mhy', '米游社签到', result.message, actions);
};
