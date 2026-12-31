import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';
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

  const [command, section, task] = e.MessageText.trim().split(/\s+/);

  if (section && event.name !== 'private.message.create') return sendCard(event, false, actions, '分区任务请在私聊逐项指定。');
  if (command !== '/米游社签到' && command !== '/米游社分区任务') {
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
  const result = await performBbsSign(event.UserId, section, task);

  if (!result.success)
    return sendCard(
      event,
      false,
      /登录|绑定|cookie|stoken/i.test(result.message) ? [[['登录教程', '/米游社ck帮助']], ...actions] : actions,
      result.message.replace('#扫码登录', '/米游社扫码登录')
    );

  if (section || result.message.split('\n').filter(Boolean).length <= 2) return sendCard(event, false, actions, result.message);

  return sendResult(event, 'mhy', '米游社签到', result.message, actions);
};
