import { sendHelp } from './helpReply';
/**
 * CK帮助 / Cookie教程
 * 命令: /米游社ck帮助 / /米游社cookie帮助
 */
import CkHelpCard from '@src/img/views/CkHelpCard';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';

// ─── 入口 ────────────────────────────────────────────

export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const img = await renderComponentIsHtmlToBuffer(CkHelpCard, {}).catch(() => false);

  await sendHelp(event, 'cookie', img);
};
