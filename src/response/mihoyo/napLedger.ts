import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';
import { napLedger } from '@src/model/mihoyo/resourceReport';
import ResourceReport from '@src/img/views/ResourceReport';
import { sendCard, type CardButton } from './cardReply';
export default async (e: EventsEnum) => {
  const event = createEvent({ event: e, selects: ['message.create', 'private.message.create'] });
  const month = e.MessageText?.match(/\d{4}[-/]?\d{2}$/)?.[0] ?? '';
  const report = await napLedger(event.UserId, month);
  const buttons: CardButton[][] = [
    [
      ['本月', '/绝区零绳网月报'],
      ['电量', '/绝区零电量'],
      ['帮助', '/绝区零帮助']
    ]
  ];

  if ('error' in report) return sendCard(event, false, buttons, report.error);
  if (report.months.length) buttons.unshift(report.months.map(m => [m.slice(-2) + '月', '/绝区零绳网月报 ' + m]));

  return sendCard(
    event,
    renderComponentIsHtmlToBuffer(ResourceReport, {
      data: {
        game: 'zzz',
        uid: report.uid,
        title: '绳网月报',
        subtitle: report.period.slice(0, 4) + ' 年 ' + report.period.slice(-2) + ' 月 · 仅统计获取量，不含支出与余额',
        items: report.items
      }
    }),
    buttons,
    report.items.map(x => x.name + ' ' + x.count).join(' · ')
  );
};
