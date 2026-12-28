import { games } from '@src/constants/gameDirectory';
import { Format, ResultCode, useMedia, useMessage } from 'alemonjs';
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
  const image = Buffer.isBuffer(value) && value.length ? value : false;
  const rows = actions.filter(row => row.length);
  const buttons = rows.map((row, i) =>
    row.map(([label, data], j) => {
      const type = data.startsWith('https://') ? ('link' as const) : ('command' as const);

      return { id: `card-${i}-${j}`, label, style: i === 0 ? 1 : 0, action: { type, data, autoSend: type === 'command' } };
    })
  );

  // QQ 的 Format 富媒体分支会把按钮转为文字。通过消息图片资源和原生键盘一次发送。
  const scope = event.Target?.scope ?? (event.SpaceId?.startsWith('GROUP:') ? 'group' : event.IsPrivate ? 'c2c' : undefined);

  if (event.Platform === 'qq-bot' && (scope === 'group' || scope === 'c2c')) {
    const [media] = useMedia(event);
    const uploaded = Buffer.isBuffer(image) ? await media.upload({ type: 'image', usage: 'message', data: image.toString('base64') }).catch(() => null) : null;
    const fileId = uploaded?.code === ResultCode.Ok ? uploaded.data?.reference : undefined;
    const body = fileId ? { media: { fileId } } : { text: fallback };

    if (beforeSend && !(await beforeSend())) return;
    await message.send({ replyId: event.MessageId, content: { ...body, keyboard: { rows: buttons } } });

    return;
  }

  const format = Format.create();
  const group = Format.createButtonGroup();

  for (const row of buttons) {
    group.addRow();
    for (const { label, style, action } of row) {
      group.addButton(label, action.data, { type: action.type, autoEnter: action.autoSend, style: style ? 'blue' : 'gray', rawData: {} });
    }
  }
  if (Buffer.isBuffer(image)) {
    format.addImage(image);
  } else {
    format.addText(fallback);
  }
  format.addButtonGroup(group);
  if (beforeSend && !(await beforeSend())) return;
  await message.send({ format });
}
