import { createEvent, EventsEnum } from 'alemonjs';
import { sendCard, type CardButton } from './cardReply';
import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';
import { prepareIcons } from '@src/model/mihoyo/artwork';
import SignCard from '@src/img/views/SignCard.js';
import { SIGN_GAMES, performGameSign, resolveSignGameKey } from '@src/model/mihoyo/sign';
export default async (e: EventsEnum) => {
  const event = createEvent({ event: e, selects: ['message.create', 'private.message.create'] });
  const text = e.MessageText ?? '';
  const key = resolveSignGameKey(text);

  if (!key && !text.includes('全部')) return sendCard(event, false, [[['游戏导航', '/米哈游帮助']]], '暂不支持该游戏签到。');
  const result = await performGameSign(event.UserId, key);
  const actions: CardButton[][] = [
    [
      ['便签', '/米哈游便签'],
      ['账号', '/米游社帮助'],
      ['游戏导航', '/米哈游帮助']
    ]
  ];

  if (!result.success)
    return sendCard(
      event,
      false,
      /登录|绑定|cookie|stoken/i.test(result.message) ? [[['登录教程', '/米游社ck帮助']], ...actions] : actions,
      result.message.replace('#扫码登录', '/米游社扫码登录')
    );

  const commands: Record<string, string> = {
    gs: '/原神签到',
    sr: '/星铁签到',
    zzz: '/绝区零签到',
    bh2: '/崩坏2签到',
    bh3: '/崩三签到',
    hyg: '/星布签到',
    nxx: '/未定签到'
  };
  const failed = Object.keys(commands).filter(
    k => result.unavailable?.includes(k) || result.details.some(r => r.gameName === SIGN_GAMES[k]?.name && !r.signed && !r.alreadySigned)
  );

  if (failed.length) actions.unshift(failed.map(k => [commands[k].slice(1, -2) + '签到', commands[k]]));
  if (key && result.details.length <= 1) {
    const role = result.details[0];

    if (!role) return sendCard(event, false, actions, result.message);
    const lines = [role.gameName + (role.alreadySigned ? '今日已签到' : role.signed ? '签到成功' : '签到失败'), ''];

    if (role.nickname) lines.push(role.nickname + ' · 尾号 ' + role.uid.slice(-4));
    if (role.signed && role.reward) lines.push('奖励　' + role.reward);
    if (role.totalDays > 0) lines.push('累计签到 ' + role.totalDays + ' 天');
    if (!role.signed && !role.alreadySigned && role.error && role.error !== '签到失败') lines.push(role.error);

    return sendCard(event, false, actions, lines.join('\n'));
  }
  await prepareIcons(result.details.filter(role => role.icon));
  const games = (key ? [key] : Object.keys(SIGN_GAMES)).map(id => ({
    id,
    unavailable: result.unavailable?.includes(id),
    name: SIGN_GAMES[id].name,
    roles: result.details.filter(role => role.gameName === SIGN_GAMES[id].name)
  }));

  return sendCard(
    event,
    renderComponentIsHtmlToBuffer(SignCard, { data: { game: key ?? 'mhy', games } }),
    actions,
    [
      '本次成功 ' +
        result.details.filter(r => r.signed && !r.alreadySigned).length +
        ' · 已签 ' +
        result.details.filter(r => r.alreadySigned).length +
        ' · 失败 ' +
        result.details.filter(r => !r.signed && !r.alreadySigned).length,
      result.message
    ].join('\n\n')
  );
};
