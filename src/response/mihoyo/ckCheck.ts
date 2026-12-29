import { createEvent, EventsEnum } from 'alemonjs';
import { accountReply } from './accountReply';
import { checkCurrentRoles, expiredLogin, getUserCookie } from '@src/model/mihoyo/account';
import { getUserStoken } from '@src/model/mihoyo/stoken';
import { canRenew, renewSession } from '@src/model/mihoyo/sessionMaintenance';
import { mihoyoConstants } from '@src/constants/mihoyo';

export default async (e: EventsEnum) => {
  const event = createEvent({ event: e, selects: ['message.create', 'private.message.create'] });

  if (event.name !== 'private.message.create') return accountReply(event, '');
  const userId = event.UserId;
  const [cookie, token] = await Promise.all([getUserCookie(userId), getUserStoken(userId)]);
  const stoken = !token
    ? '未绑定'
    : cookie && token.stuid !== cookie.ltuid
      ? '与当前账号不匹配'
      : cookie && canRenew(cookie, token, userId)
        ? '已绑定，可尝试续期'
        : '已绑定，未验证';

  if (!cookie) return accountReply(event, '米哈游账号状态\nCookie · 未绑定 Cookie，请私聊发送 /米游社扫码登录。\nStoken · ' + stoken);
  let result = await checkCurrentRoles(userId);
  let current = cookie,
    renewed = false;

  if (result.bound && result.checks.some(x => expiredLogin(x.retcode))) {
    const next = await renewSession(userId, cookie);

    if (next) {
      current = next;
      renewed = true;
      result = await checkCurrentRoles(userId);
    }
  }
  const latest = await getUserCookie(userId);

  if (!result.bound || !latest || latest.sessionId !== current.sessionId || latest.ck !== current.ck)
    return accountReply(event, '登录账号已变化，请重新检查。');
  const expired = result.checks.some(x => expiredLogin(x.retcode));
  const state = expired ? '登录已失效，请发送 /米游社扫码登录' : result.checks.some(x => x.message === '正常') ? '可用' : '已绑定，暂未验证通过';
  const lines = result.checks.map(({ game, uid, message }) => [mihoyoConstants.games[game].name, uid, message ?? '未选择角色'].filter(Boolean).join(' · '));

  return accountReply(
    event,
    ['米哈游账号状态', 'Cookie · ' + state, 'Stoken · ' + (renewed ? '已验证并完成换票' : stoken), '当前角色登录状态', ...lines].join('\n')
  );
};
