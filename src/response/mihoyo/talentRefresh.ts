import { createEvent, type EventsEnum } from 'alemonjs';
import { refreshOwnCharacters } from '@src/model/mihoyo/ownCharacters';
import { sendCard, gameHelp } from './cardReply';
export default async (e: EventsEnum) => {
  const event = createEvent({ event: e, selects: ['private.message.create', 'message.create'] });
  const reply = (s: string) => sendCard(event, false, [[['练度', '/原神练度'], ['角色', '/原神角色列表'], gameHelp('gs')]], s);

  if (event.name !== 'private.message.create') return reply('请在私聊刷新本人的角色天赋。');
  const name = e.MessageText.trim().split(/\s+/)[1] ?? '';
  const result = await refreshOwnCharacters(event.UserId, name);

  if (!result.list) return reply(result.message ?? '天赋刷新失败。');
  const time = new Date((result.at ?? Date.now()) + 28800000).toISOString().slice(5, 16).replace('T', ' ');
  const levels = name
    ? result.list[0]?.skills
        ?.filter((x: { skill_type: number }) => x?.skill_type === 1)
        .slice(0, 3)
        .map((x: { level: number }) => x.level)
        .join(' / ')
    : '';

  return reply('天赋刷新 · ' + time + ' 北京时间\n' + (name ? name + ' · ' + (levels || '未提供天赋等级') : result.list.length + ' 名角色已更新'));
};
