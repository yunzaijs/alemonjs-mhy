import { sendCard, gameHelp, gamePrefix, type CardButton } from './cardReply';
import { rulesByGame } from '@src/constants/mihoyo';
import { resolveGame } from '@src/model/mw';
/**
 * 绑定UID 响应处理
 * 命令: #绑定uid123456789 / #原神绑定uid / #星铁绑定uid / #绝区零绑定uid
 */
import { addUserUid, getUserUids, validGameUid } from '@src/model/mihoyo/account';
import { accountGameName } from '@src/constants/gameDirectory';
import { createEvent, EventsEnum } from 'alemonjs';

export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const userId = event.UserId;
  const text = e.MessageText ?? '';

  // 识别游戏类型
  const game = resolveGame(text);
  const uid = rulesByGame[game].bindUid.exec(text)?.[1] ?? '';

  const base = gamePrefix[game];
  const buttons: CardButton[][] = [[['账号列表', base + 'uid'], gameHelp(game)]];

  if (!validGameUid(game, uid)) return sendCard(event, false, buttons, '请输入正确的' + accountGameName(game) + ' UID，例如 ' + base + '绑定uid 100000001');
  await addUserUid(userId, game, uid);
  const list = await getUserUids(userId, game);

  if (list[0] !== uid) buttons.unshift([['设为当前', base + '切换uid ' + uid]]);

  return sendCard(
    event,
    false,
    buttons,
    accountGameName(game) + ' UID 已绑定\n\nUID ' + uid + (list[0] === uid ? '' : '\n当前 UID ' + list[0]) + '\n绑定 UID 不会自动登录米游社。'
  );
};
