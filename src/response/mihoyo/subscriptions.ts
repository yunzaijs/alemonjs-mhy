import { createEvent, type EventsEnum } from 'alemonjs';
import { getUserMainUid } from '@src/model/mihoyo/account';
import { changeSubscription, type Subscription } from '@src/model/mihoyo/subscriptions';
import { gameCommand, subscriptionCommand } from '@src/constants/mihoyo';
import { resolveGame } from '@src/model/mw';
import { sendCard, gameHelp } from './cardReply';

export default async (e: EventsEnum) => {
  const event = createEvent({ event: e, selects: ['private.message.create', 'message.create'] });
  const text = e.MessageText ?? '';
  const game = resolveGame(text);
  const match = subscriptionCommand.exec(text);

  if (!match || game === 'bh3') return;
  const privateChat = event.name === 'private.message.create';
  const reply = (s: string) => sendCard(event, false, [[gameHelp(game)]], s);
  const action = text.replace(gameCommand, '').slice(0, 2);
  const topic = text.includes('公告') ? '公告' : text.includes('活动') ? '活动' : '体力';

  if (topic === '体力' && !privateChat) return reply('体力提醒仅限本人私聊管理。');
  if (!privateChat && !event.IsMaster && action !== '预览' && action !== '查看') return reply('群订阅仅限机器人主人管理。');
  const scope = event.Target?.scope ?? (event.Platform === 'qq-bot' ? (privateChat ? 'c2c' : 'group') : privateChat ? 'direct' : 'channel');
  const targetId = event.Target?.targetId ?? (privateChat ? event.UserId : event.Platform === 'qq-bot' ? event.GuildId : event.SpaceId);
  const BotId = event.BotId ?? event.Target?.BotId;

  if (!BotId || !targetId || privateChat !== ['direct', 'c2c'].includes(scope)) return reply('无法确认当前机器人与会话，未更改订阅。');
  const job: Subscription = { game, topic, platform: event.Platform, target: { scope, targetId, BotId }, seen: [] };

  if (topic === '体力') {
    job.userId = event.UserId;
    job.uid = (await getUserMainUid(event.UserId, game)) ?? undefined;
    const threshold = text.match(/\d+$/);

    if (threshold) job.threshold = Number(threshold[0]);
  }

  return reply(await changeSubscription(job, action));
};
