import { sendCard } from './cardReply';
import { sendResult } from './resultReply';
import { sendHelp } from './helpReply';
import { ServiceGuide } from '@src/img/views/ServiceHelp';
import { renderComponentIsHtmlToBuffer } from 'jsxp';
import { createEvent, EventsEnum } from 'alemonjs';
import { formatPayData, parsePayLink, readPayLog, updatePayLog } from '@src/model/mihoyo/payLog';
import type { PayLogData } from '@src/model/mihoyo/payLog';
export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const userId = event.UserId;
  const text = e.MessageText ?? '';

  // ── 帮助命令 ──
  if (/帮助$/.test(text)) {
    const img = await renderComponentIsHtmlToBuffer(ServiceGuide, { kind: 'pay' }).catch(() => false);

    await sendHelp(event, 'pay', img);

    return;
  }

  if (e.name !== 'private.message.create')
    return sendCard(event, false, [[['充值教程', '/米游社充值记录帮助']]], '充值记录仅支持私聊，请勿在群中发送客服链接。');
  const showBill = (data: PayLogData) =>
    sendResult(event, 'mhy', '充值记录 · 授权链接角色', formatPayData(data), [
      [
        ['更新记录', '/米游社更新充值记录'],
        ['账号中心', '/米游社帮助']
      ]
    ]);
  const hint = (msg: string) =>
    sendCard(
      event,
      false,
      [
        [
          ['充值教程', '/米游社充值记录帮助'],
          ['账号中心', '/米游社帮助']
        ]
      ],
      msg
    );
  const importing = text.includes('authkey=');
  const key = importing ? parsePayLink(text) : undefined;

  if (key === null) return hint('客服链接无效，请重新复制完整链接。');
  if (!importing && !text.includes('更新')) {
    const data = await readPayLog(userId);

    return data ? showBill(data) : hint('暂无充值数据，请先在私聊导入客服链接。');
  }
  const result = await updatePayLog(userId, key);

  if ('message' in result) return hint(result.message ?? '请重新导入客服链接。');

  return result.data ? showBill(result.data) : hint(result.errors.join('\n') || '暂时无法获取账单，请稍后重试。');
};
