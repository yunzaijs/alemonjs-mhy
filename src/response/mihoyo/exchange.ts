import { sendCard, gameHelp, gamePrefix } from './cardReply';
import { sendResult } from './resultReply';
import { resolveGame } from '@src/model/mw';
import { createEvent, EventsEnum } from 'alemonjs';
import { getActIdFromPosts, getActIdFromNav, fetchCodesFromMiyolive } from '@src/model/mihoyo/exchange';
const GAME_NAMES = { gs: '原神', sr: '星穹铁道', zzz: '绝区零' };

export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const text = e.MessageText ?? '';
  const game = resolveGame(text);

  if (game === 'bh3') return;

  // 1. 从帖子获取 act_id
  let actId = await getActIdFromPosts(game);

  // 2. 备选: 从导航栏获取
  actId ??= await getActIdFromNav(game);

  if (!actId) return sendCard(event, false, [[gameHelp(game)]], GAME_NAMES[game] + '暂未获取到直播活动信息');
  // 3. 通过 miyolive API 获取兑换码
  const { codes, title, deadline } = await fetchCodesFromMiyolive(actId);

  if (codes.length === 0) {
    return sendCard(event, false, [[gameHelp(game)]], '暂无可用兑换码，可能尚未发布或已过期');
  } else {
    const lines: string[] = [`【${title || GAME_NAMES[game]}·兑换码】`, '', ...codes.map((code, i) => `${i + 1}. ${code}`)];

    if (deadline) {
      lines.push('', `过期时间: ${deadline}`);
    }

    return sendResult(event, game, '可用兑换码', lines.join('\n'), [[['公告', gamePrefix[game] + '公告'], gameHelp(game)]]);
  }
};
