import { buttonLayout } from './buttonLayout';
import { games } from '@src/constants/gameDirectory';
import { Format, ResultCode, useMedia, useMessage, type MediaResource } from 'alemonjs';
import type { RecordGame } from '@src/model/mihoyo/types';

export type CardButton = readonly [label: string, data: string];
export type CardEvent = Parameters<typeof useMedia>[0] & { name: string };
export const gameRows: CardButton[][] = [games.slice(0, 3), games.slice(3)].map(row => row.map(g => [g.name, g.command] as const));
export const gamePrefix = { bh3: '/崩三', gs: '/原神', sr: '/星铁', zzz: '/绝区零' };
export const gameHelp = (game: RecordGame): CardButton => ['帮助', gamePrefix[game] + '帮助'];
// 按钮固定指向生成卡片时的 UID，列表重排后仍指向同一个角色。
export function switchButtons(base: string, uids: string[]): CardButton[] {
  return uids.slice(1, 5).map((uid, i) => ['切换至 ' + (i + 2), base + '切换uid ' + uid]);
}
export function paging(command: string, { page, pages }: { page: number; pages: number }): CardButton[] {
  const row: CardButton[] = [];

  if (page > 1) row.push(['上一页', command + (page - 1)]);
  if (page < pages) row.push(['下一页', command + (page + 1)]);

  return row;
}
export async function sendCard(
  event: CardEvent,
  rendered: Promise<Buffer | boolean> | Buffer | boolean,
  actions: CardButton[][],
  fallback = '图片暂时无法加载，请稍后重试。',
  beforeSend?: () => Promise<boolean>
) {
  const [message] = useMessage(event);
  const value = await Promise.resolve(rendered).catch(() => false);
  const qq = event.Platform === 'qq-bot';
  const rows = buttonLayout(actions);
  const group = Format.createButtonGroup();

  rows.forEach((row, index) => {
    group.addRow();
    for (const [label, data] of row) {
      const type = data.startsWith('https://') ? 'link' : 'command';

      group.addButton(label, data, { type, autoEnter: type === 'command', style: index === 0 ? 'blue' : 'gray', rawData: {} });
    }
  });

  let image: Buffer | MediaResource | undefined = Buffer.isBuffer(value) && value.length ? value : undefined;

  // 扫码卡片必须在上传完成后复核会话，避免发送已被替换的二维码。
  if (qq && beforeSend && image) {
    const [media] = useMedia(event);
    const uploaded = await media.upload({ type: 'image', usage: 'message', data: image.toString('base64') }).catch(() => null);

    image = uploaded?.code === ResultCode.Ok ? uploaded.data : undefined;
  }

  const send = async (format: Format) => {
    if (rows.length) format.addButtonGroup(group);
    if (beforeSend && !(await beforeSend())) return;

    // QQ 只发原生组合。禁止自动把登录二维码或查询图片转为 Markdown 素材。
    return message.send({ format, replyId: event.MessageId, ...(qq && rows.length ? { strategy: 'strict' as const } : {}) });
  };

  if (image) {
    const results = await send(Format.create().addImage(image));
    const result = results?.length === 1 ? results[0] : undefined;

    // 仅在确定消息未投递时回退。超时或未知回执不得重复发送。
    if (!qq || !result || result.code === ResultCode.Ok) return;
    const media = result.media;
    const rejected = media && 'rejectedBeforeDelivery' in media && media.rejectedBeforeDelivery === true;

    if (media?.stage !== 'prepare' && !rejected && result.message !== '媒体上传失败') return;
  }
  await send(Format.create().addText(fallback));
}
