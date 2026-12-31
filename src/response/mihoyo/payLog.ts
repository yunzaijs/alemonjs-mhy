import { ResultCode } from 'alemonjs';
import { takeSensitiveInput } from './sensitiveInput';
import { sendCard } from './cardReply';
import PayLogCard from '@src/img/views/PayLogCard';
import { sendHelp } from './helpReply';
import { ServiceGuide } from '@src/img/views/ServiceHelp';
import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';
import { createEvent, EventsEnum, Format, useMessage } from 'alemonjs';
import { exportPayLog, formatPayData, parsePayLink, readPayLog, updatePayLog } from '@src/model/mihoyo/payLog';
import type { PayLogData } from '@src/model/mihoyo/payLog';
export default async (e: EventsEnum) => {
  const text = (e.MessageText ?? '').includes('authkey=') ? takeSensitiveInput(e, '充值授权') : (e.MessageText ?? '');
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const userId = event.UserId;

  // ── 帮助命令 ──
  if (/帮助$/.test(text)) {
    const img = await renderComponentIsHtmlToBuffer(ServiceGuide, { kind: 'pay' }).catch(() => false);

    await sendHelp(event, 'pay', img);

    return;
  }

  if (e.name !== 'private.message.create')
    return sendCard(event, false, [[['充值教程', '/米游社充值记录帮助']]], '充值记录仅支持私聊，请勿在群中发送客服链接。');
  const showBill = (data: PayLogData) =>
    sendCard(
      event,
      renderComponentIsHtmlToBuffer(PayLogCard, { data }),
      [
        [
          ['更新', '/米游社更新充值记录'],
          ['导出', '/米游社导出充值记录'],
          ['账号中心', '/米游社帮助']
        ]
      ],
      formatPayData(data)
    );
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

  if (text.startsWith('/米游社导出充值记录') && !text.includes('authkey=')) {
    const month = text.split(/\s+/)[1];
    const data = await exportPayLog(userId, month);

    if (!data.csv) return hint(data.message ?? '没有可导出数据。');
    const [message] = useMessage(event);
    const format = Format.create().addAttachment('base64://' + Buffer.from(data.csv).toString('base64'), { filename: 'crystal-' + (month ?? 'all') + '.csv' });

    try {
      const result = await message.send({ format });

      if (!result?.length || result.some(item => item.code !== ResultCode.Ok)) return hint('当前平台无法发送附件。');
    } catch {
      return hint('附件发送失败，请稍后重试。');
    }
    const omitted = data.omitted ? '\n另有 ' + data.omitted + ' 条未知日期的记录未计入。省略月份可导出全部。' : '';

    return sendCard(
      event,
      false,
      [
        [
          ['查记录', '/米游社充值记录'],
          ['教程', '/米游社充值记录帮助']
        ]
      ],
      '已提交充值记录 CSV 文件。\n请妥善保管个人充值记录。' + omitted
    );
  }
  const importing = text.includes('authkey=');
  const key = importing ? parsePayLink(text) : undefined;

  if (key === null) return hint('客服链接无效，请重新复制完整链接。');
  if (!importing && !text.includes('更新')) {
    const data = await readPayLog(userId);

    return data ? showBill(data) : hint('暂无充值数据，请先在私聊导入客服链接。');
  }
  const result = await updatePayLog(userId, key);

  if ('message' in result) return hint(result.message ?? '请重新导入客服链接。');

  return showBill(result.data);
};
