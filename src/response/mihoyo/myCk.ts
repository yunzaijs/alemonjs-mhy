import { askAccount } from './confirmAccount';
import { createEvent, EventsEnum } from 'alemonjs';
import { accountReply } from './accountReply';
import { getUserCookie } from '@src/model/mihoyo/account';
export default async (e: EventsEnum) => {
  const event = createEvent({ event: e, selects: ['message.create', 'private.message.create'] });

  if (event.name !== 'private.message.create') return accountReply(event, '');
  if (/删除|解绑/.test(e.MessageText ?? '')) {
    return askAccount(event, { cookie: 'mhy', back: '/米游社帮助' });
  }
  const cookie = await getUserCookie(event.UserId);

  return accountReply(event, cookie ? '已绑定 Cookie。可通过「检查登录」验证当前角色。' : '当前未绑定 Cookie，请扫码登录。', false, !!cookie);
};
