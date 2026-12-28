import { sendCard, gamePrefix, gameHelp, type CardButton } from './cardReply';
import { resolveGame } from '@src/model/mw';
/**
 * 删除UID
 * 命令: #删除uid / #解绑uid / #原神删除uid / #星铁删除uid / #绝区零删除uid
 */
import { getUserUids, removeSelectedUid } from '@src/model/mihoyo/account';
import type { RecordGame } from '@src/model/mihoyo/types';
import { createEvent, EventsEnum } from 'alemonjs';

const GAME_NAMES: Record<RecordGame, string> = {
  gs: '原神',
  sr: '星穹铁道',
  zzz: '绝区零',
  bh3: '崩坏3'
};

export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const userId = event.UserId;
  const text = e.MessageText ?? '';
  const game = resolveGame(text);

  const index = text.match(/(\d+)$/)?.[1];
  const uids = await getUserUids(userId, game);
  const base = gamePrefix[game];
  const actions: CardButton[][] = [[['查看编号', base + 'uid'], gameHelp(game)]];

  if (!uids.length) return sendCard(event, false, actions, '暂无绑定的' + GAME_NAMES[game] + ' UID');
  if (!index && uids.length > 1) return sendCard(event, false, actions, '当前有多个角色，请先查看编号，再发送 ' + base + '删除uid 序号。');
  const target = uids[Number(index ?? 1) - 1];

  if (!target) return sendCard(event, false, actions, 'UID 序号不存在，当前共 ' + uids.length + ' 个角色。');
  const ok = await removeSelectedUid(userId, game, uids, index ? Number(index) : undefined);
  const remaining = await getUserUids(userId, game);

  return sendCard(
    event,
    false,
    actions,
    ok ? '已解绑 ' + GAME_NAMES[game] + ' UID ' + target + (remaining.length ? '，当前角色 ' + remaining[0] : '') : '解绑失败，请重新查看编号。'
  );
};
