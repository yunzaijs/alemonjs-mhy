import { createEvent, EventsEnum } from 'alemonjs';
import { accountReply } from './accountReply';
import { checkCurrentRoles } from '@src/model/mihoyo/account';
import { mihoyoConstants } from '@src/constants/mihoyo';
export default async (e: EventsEnum) => {
  const event = createEvent({ event: e, selects: ['message.create', 'private.message.create'] });

  if (event.name !== 'private.message.create') return accountReply(event, '');
  const result = await checkCurrentRoles(event.UserId);

  if (!result.bound) return accountReply(event, '未绑定 Cookie，请私聊发送 /米游社扫码登录。');
  const lines = result.checks.map(({ game, uid, message }) => [mihoyoConstants.games[game].name, uid, message ?? '未选择角色'].filter(Boolean).join(' · '));

  return accountReply(event, ['当前角色登录状态', ...lines].join('\n'));
};
