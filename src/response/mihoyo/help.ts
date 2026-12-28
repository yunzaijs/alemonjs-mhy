import { resolveGame } from '@src/model/mw';
import { sendHelp } from './helpReply';
import MihoyoHelp from '@src/img/views/MihoyoHelp';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from 'jsxp';

export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const text = e.MessageText ?? '';
  const game = text === '/米哈游帮助' ? 'hub' : text.startsWith('/米游社') ? 'mhy' : resolveGame(text);
  const img = await renderComponentIsHtmlToBuffer(MihoyoHelp, {
    data: { game, full: text.endsWith('原神完整帮助') }
  }).catch(() => false);

  await sendHelp(event, text.endsWith('原神完整帮助') ? 'full' : game, img);
};
