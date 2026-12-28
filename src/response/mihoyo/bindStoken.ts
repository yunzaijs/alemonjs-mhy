import { takeSensitiveInput } from './sensitiveInput';
import { createEvent, EventsEnum } from 'alemonjs';
import { accountReply } from './accountReply';
import { accountRouteRules } from '@src/constants/mihoyo';
import { bindStoken, deleteUserStoken, getUserStoken } from '@src/model/mihoyo/stoken';
export default async (e: EventsEnum) => {
  const text = accountRouteRules.stokenAccept.test(e.MessageText ?? '') ? takeSensitiveInput(e, 'Stoken') : (e.MessageText ?? '');
  const event = createEvent({ event: e, selects: ['message.create', 'private.message.create'] });

  if (event.name !== 'private.message.create') return accountReply(event, '');

  if (accountRouteRules.bindStoken.test(text)) return accountReply(event, '建议使用扫码登录。手动绑定请仅在私聊中发送自己的 Stoken。');
  if (accountRouteRules.myStoken.test(text)) {
    const stored = await getUserStoken(event.UserId);

    return accountReply(event, stored ? '已绑定 Stoken，凭据内容不显示。' : '未绑定 Stoken。');
  }
  if (accountRouteRules.delStoken.test(text)) {
    const deleted = await deleteUserStoken(event.UserId);

    return accountReply(event, deleted ? '已删除 Stoken。' : '未绑定 Stoken，无需删除。');
  }
  const result = await bindStoken(event.UserId, text);

  return accountReply(event, result.success ? 'Stoken 绑定成功。可发送 /米游社签到。' : result.message);
};
