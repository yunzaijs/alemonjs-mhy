import { accountReply } from './accountReply';
import { accountRouteRules } from '@src/constants/mihoyo';
/**
 * 绑定Cookie 响应处理
 * 命令: #绑定cookie / 私聊直接发送cookie
 */
import { bindUserCookie } from '@src/model/mihoyo/account';
import { isCookieLike } from '@src/model/mihoyo/cookie';
import type { MihoyoGame } from '@src/model/mihoyo/types';
import { createEvent, EventsEnum } from 'alemonjs';

const gameNames: Record<MihoyoGame, string> = {
  gs: '原神',
  sr: '星穹铁道',
  zzz: '绝区零'
};

export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const userId = event.UserId;

  if (event.name !== 'private.message.create') return accountReply(event, '');

  // 提取 cookie：可能来自消息文本
  const rawCk = e.MessageText ?? '';

  if (accountRouteRules.bindCk.test(rawCk)) return accountReply(event, '建议使用扫码登录。手动绑定请仅在私聊中发送自己的 Cookie。');
  if (!isCookieLike(rawCk)) return accountReply(event, '未识别到有效 Cookie，请使用扫码登录。');
  const result = await bindUserCookie(userId, rawCk);

  const lines = [result.message];

  if (result.success && result.uids) {
    for (const game of ['gs', 'sr', 'zzz'] as const) {
      const uids = result.uids[game];

      if (uids?.length) lines.push(gameNames[game] + ' · ' + uids.join(', '));
    }
  }

  return accountReply(event, lines.join('\n'));
};
