import { renderComponentIsHtmlToBuffer } from 'jsxp';
import { CoinReport } from '@src/img/views/ServiceReports';
import { createEvent, EventsEnum } from 'alemonjs';
import { sendCard, type CardButton } from './cardReply';
import { sendResult } from './resultReply';
import { coinBalance, performBbsSign } from '@src/model/mihoyo/sign';
export default async (e: EventsEnum) => {
  const event = createEvent({ event: e, selects: ['message.create', 'private.message.create'] });

  const actions: CardButton[][] = [
    [
      ['账号中心', '/米游社帮助'],
      ['游戏导航', '/米哈游帮助']
    ]
  ];

  if (e.MessageText !== '/米游社签到') {
    const d = await coinBalance(event.UserId);

    if (d.balance === undefined) return sendCard(event, false, actions, d.error ?? '查询失败');

    return sendCard(
      event,
      renderComponentIsHtmlToBuffer(CoinReport, { data: d }),
      [
        [
          ['刷新', '/米游币查询'],
          ['账号', '/米游社帮助'],
          ['帮助', '/米哈游帮助']
        ]
      ],
      '米游币 ' + d.balance + '，今日还可获得 ' + d.left
    );
  }
  const result = await performBbsSign(event.UserId);

  if (!result.success) return sendCard(event, false, [[['登录教程', '/米游社ck帮助']], ...actions], result.message.replace('#扫码登录', '/米游社扫码登录'));

  return sendResult(event, 'mhy', '米游社签到', result.message, actions);
};
