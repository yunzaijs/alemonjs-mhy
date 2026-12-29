import { createEvent, EventsEnum } from 'alemonjs';
import { sendCard, type CardButton } from './cardReply';
import { renderComponentIsHtmlToBuffer } from 'jsxp';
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

  if (!result.success) return sendCard(event, false, [[['登录教程', '/米游社ck帮助']], ...actions], result.message.replace('#扫码登录', '/米游社扫码登录'));

  await prepareIcons(result.details.filter(role => role.icon));
  const games = (key ? [key] : Object.keys(SIGN_GAMES)).map(id => ({
    id,
    unavailable: result.unavailable?.includes(id),
    name: SIGN_GAMES[id].name,
    roles: result.details.filter(role => role.gameName === SIGN_GAMES[id].name)
  }));

  return sendCard(event, renderComponentIsHtmlToBuffer(SignCard, { data: { game: key ?? 'mhy', games } }), actions, result.message);
};
