import { accountReply } from './accountReply';
import { accountRouteRules, bh3RouteRules } from '@src/constants/mihoyo';
/**
 * 绑定Cookie 响应处理
 * 命令: #绑定cookie / 私聊直接发送cookie
 */
import { bindUserCookie } from '@src/model/mihoyo/account';
import { isCookieLike } from '@src/model/mihoyo/cookie';
import type { AccountGame } from '@src/model/mihoyo/types';
import { createEvent, EventsEnum } from 'alemonjs';

const gameNames: Record<AccountGame, string> = {
  gs: '原神',
  sr: '星穹铁道',
  zzz: '绝区零',
  bh3: '崩坏3',
  hyg: '星布谷地',
  bh2: '崩坏学园2'
};

export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const userId = event.UserId;

  if (event.name !== 'private.message.create') return accountReply(event, '');

  // 提取 cookie：可能来自消息文本
  const text = e.MessageText ?? '';
  const rawCk = bh3RouteRules.cookie.test(text) ? text.replace(/^\S+?cookie\s*(?:\d{5,12}\s+)?/i, '') : text;

  if (!rawCk) return accountReply(event, '请私聊发送 /米游社扫码登录，或发送自己的完整 Cookie。');

  if (accountRouteRules.bindCk.test(rawCk)) return accountReply(event, '建议使用扫码登录。手动绑定请仅在私聊中发送自己的 Cookie。');
  if (!isCookieLike(rawCk)) return accountReply(event, '未识别到有效 Cookie，请使用扫码登录。');
  const result = await bindUserCookie(userId, rawCk);

  const lines = [result.message];

  if (result.success && result.uids) {
    for (const game of ['gs', 'sr', 'zzz', 'bh2', 'bh3', 'hyg'] as const) {
      const uids = result.uids[game];

      if (uids?.length) lines.push(gameNames[game] + ' · ' + uids.join(', '));
    }
  }

  return accountReply(event, lines.join('\n'));
};
