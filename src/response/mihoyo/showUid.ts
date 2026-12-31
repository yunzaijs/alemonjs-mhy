import { createEvent, EventsEnum } from 'alemonjs';
import { resolveGame } from '@src/model/mw';
import { rulesByGame } from '@src/constants/mihoyo';
import { getUserUids, switchUserUid, getUserCookie } from '@src/model/mihoyo/account';
import { accountPage, sendCard, gameHelp, gamePrefix, type CardButton } from './cardReply';
import { renderComponentIsHtmlToBuffer as render } from '@src/model/renderCard';
import AccountPicker from '@src/img/views/AccountPicker';

export default async (e: EventsEnum) => {
  const event = createEvent({ event: e, selects: ['message.create', 'private.message.create'] });
  const text = e.MessageText ?? '';
  const game = resolveGame(text);
  const base = gamePrefix[game];
  const uids = await getUserUids(event.UserId, game);
  const pick = rulesByGame[game].switchUid.exec(text)?.[1];
  const index = pick ?? text.match(/\d+$/)?.[0];
  const id = index && index.length > 2 ? index : uids[Number(index ?? 1) - 1];
  const actions: CardButton[][] = [[['角色', base + '角色'], ['体力', base + '体力'], gameHelp(game)]];

  if (!uids.length) return sendCard(event, false, [[gameHelp(game), ['登录教程', '/米游社ck帮助']]], '暂无绑定的 UID，请发送 ' + base + '绑定uid <UID>');
  if (!id || !uids.includes(id) || (pick && !(await switchUserUid(event.UserId, game, id))))
    return sendCard(event, false, [[['账号列表', base + 'uid']]], '该角色不在当前绑定列表中，请重新选择。');
  const list = pick ? await getUserUids(event.UserId, game) : uids;

  if (pick && list[0] !== id) return sendCard(event, false, [[['账号列表', base + 'uid']]], '角色列表已更新，请重新选择。');
  if (pick) return sendCard(event, false, [[['账号', base + 'uid'], ...actions[0].slice(0, 2)]], '已切换' + base.slice(1) + '角色\n\nUID ' + id);
  const { page, pages, rows, switches, nav, summary } = accountPage(
    base,
    list,
    Number(text.match(/第(\d+)页$/)?.[1] ?? Math.floor(list.indexOf(id) / 5) + 1),
    id
  );

  actions.unshift(switches, nav);
  const login = (await getUserCookie(event.UserId)) ? '已绑定 Cookie' : '未绑定 Cookie';
  const title = '账号列表';
  const lines = [
    title + ' · ' + page + '/' + pages,
    ...(summary ? [summary] : []),
    ...rows.map(r => r.index + ' · ' + r.uid + (r.index === 1 ? ' · 当前' : r.selected ? ' · 已选序号' : '')),
    login
  ];

  if (list.length > 1) lines.push('切换角色请发送\n' + base + '切换uid 序号');

  return sendCard(event, render(AccountPicker, { data: { title, game, rows, login, page, pages, summary } }), actions, lines.join('\n'));
};
