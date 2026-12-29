import { replyText } from '../replyText';
import { getIoRedis } from '@alemonjs/db';
import { Format, MessageDirect, ResultCode } from 'alemonjs';
import { mihoyoConstants } from '@src/constants/mihoyo';
import { mihoyoKeys } from '../keys';
import { getUserCookie, getUserMainUid } from './account';
import { queryMihoyoApi } from './query';
import { fetchCalendar } from './companion';
import { fetchNewsList, newsLink, newsText } from './mysNews';
import type { MihoyoGame } from './types';

type Topic = '体力' | '公告' | '活动';
type Destination = { scope: 'group' | 'c2c' | 'channel' | 'direct'; targetId: string; BotId: string };
export type Subscription = {
  target: Destination;
  platform: string;
  game: MihoyoGame;
  topic: Topic;
  threshold?: number;
  userId?: string;
  uid?: string;
  seen: string[];
};
const queue = mihoyoKeys.reminders;
const minute = 60000;
const idOf = (job: Subscription) => JSON.stringify([job.platform, job.target.BotId, job.target.scope, job.target.targetId, job.game, job.topic]);
const keyOf = (id: string) => queue + ':' + id;
const gid = { gs: 2, sr: 6, zzz: 8 };
const delay = { 体力: 10, 公告: 30, 活动: 60 };
const retain = 86400 * 90;

export function quietUntil(now: number) {
  const local = new Date(now + 8 * 3600000);
  const h = local.getUTCHours();

  if (h >= 8 && h < 23) return 0;

  return Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + (h >= 23 ? 1 : 0));
}
export function energyLevel(game: MihoyoGame, raw: Record<string, unknown>) {
  const energy = raw?.energy as { progress?: { current?: number; max?: number } } | undefined;
  const [value, max] =
    game === 'gs'
      ? [raw.current_resin, raw.max_resin]
      : game === 'sr'
        ? [raw.current_stamina, raw.max_stamina]
        : [energy?.progress?.current, energy?.progress?.max];

  if (typeof value !== 'number' || typeof max !== 'number' || !Number.isInteger(value) || value < 0 || !Number.isInteger(max) || max <= 0) return;

  return { value, max };
}

export function expiring(items: Awaited<ReturnType<typeof fetchCalendar>>, now: number) {
  return (items ?? []).flatMap(item => {
    const end = item.actual ? item.end : item.until;

    if (!end || end <= now || end > now + 86400000 || !item.active) return [];

    return [{ id: item.title + '@' + end, line: item.title + ' · ' + new Date(end + 28800000).toISOString().slice(5, 16).replace('T', ' ') + ' 截止' }];
  });
}

async function headlines(game: MihoyoGame) {
  const posts = await fetchNewsList(gid[game], 1, 10);

  return posts.flatMap(({ post }) => {
    const link = newsLink(gid[game], post?.post_id);

    return link && post.subject ? [{ id: post.post_id, line: newsText(post.subject).slice(0, 62) + ' ' + link }] : [];
  });
}
async function owns(job: Subscription) {
  if (!job.userId || !job.uid || !['c2c', 'direct'].includes(job.target.scope)) return false;

  return (await getUserMainUid(job.userId, job.game)) === job.uid && !!(await getUserCookie(job.userId))?.uids?.[job.game]?.includes(job.uid);
}
export async function changeSubscription(job: Subscription, action: string, now = Date.now()) {
  const db = getIoRedis();
  const id = idOf(job);
  const key = keyOf(id);

  if (action === '关闭') {
    await db.multi().zrem(queue, id).del(key).exec();

    return '已关闭' + job.topic + '提醒。';
  }
  if (action === '查看') {
    const raw = await db.get(key);

    if (!raw) return '尚未开启' + job.topic + '提醒。';
    const saved = JSON.parse(raw) as Subscription;

    return job.topic + '提醒已开启' + (saved.threshold ? ' · 阈值 ' + saved.threshold : '') + '，北京时间 23 时至次日 8 时静默。';
  }
  if (action === '预览') {
    if (job.topic !== '公告') return '仅支持公告增量预览。';
    const raw = await db.get(key);
    const seen: string[] = raw ? JSON.parse(raw).seen : [];
    const posts = await headlines(job.game);

    if (!posts.length) return '暂时没有可读取的公告。';

    return (
      posts
        .filter(p => !seen.includes(p.id))
        .slice(0, 3)
        .map(p => p.line)
        .join('\n') || '暂无新增公告。'
    );
  }
  if (job.topic === '体力') {
    if (!(await owns(job))) return '请先在私聊登录并切换至本人主角色。';
    const result = await queryMihoyoApi({ userId: job.userId!, game: job.game, api: 'dailyNote', cached: false });
    const level = result.success && result.uid === job.uid ? energyLevel(job.game, result.data) : undefined;

    if (!level) return '无法核对体力上限，请先查询实时便签。';
    job.threshold ??= level.max;
    if (job.threshold < 1 || job.threshold > level.max) return '请输入 1 至 ' + level.max + ' 的阈值。';
  } else if (job.topic === '公告') {
    const news = await headlines(job.game);

    if (!news.length) return '未能建立公告基线，请稍后重试。';
    job.seen = news.map(p => p.id);
  }
  await db
    .multi()
    .setex(key, retain, JSON.stringify(job))
    .zadd(queue, now + minute, id)
    .exec();

  return (
    '已开启' + job.topic + '提醒' + (job.threshold ? ' · 阈值 ' + job.threshold : '') + '。北京时间 23 时至次日 8 时静默。实际送达取决于平台主动消息权限。'
  );
}

export async function deliver(target: Destination, text: string) {
  const results = await MessageDirect.create().sendToTarget({ target, format: Format.create().addText(replyText(text)) });

  return results.some(r => r.code === ResultCode.Ok);
}
const finish = `
if redis.call('GET',KEYS[2])~=ARGV[2] or redis.call('ZSCORE',KEYS[1],ARGV[1])~=ARGV[3] then return 0 end
if ARGV[4]=='' then redis.call('ZREM',KEYS[1],ARGV[1]);redis.call('DEL',KEYS[2]);return 1 end
redis.call('SETEX',KEYS[2],ARGV[6],ARGV[4]);redis.call('ZADD',KEYS[1],ARGV[5],ARGV[1]);return 1`;

export async function remindersDue(now = Date.now(), send = deliver) {
  const db = getIoRedis();
  const due = await db.zrangebyscore(queue, 0, now, 'LIMIT', 0, 20);
  const batches = new Map<string, Promise<{ id: string; line: string }[]>>();

  for (const id of due) {
    const key = keyOf(id);
    const lease = now + 15 * minute;
    const raw = await db.eval(
      `
    local s=redis.call('ZSCORE',KEYS[1],ARGV[1])
    if not s or tonumber(s)>tonumber(ARGV[2]) then return nil end
    local v=redis.call('GET',KEYS[2])
    if not v then redis.call('ZREM',KEYS[1],ARGV[1]);return nil end
    redis.call('ZADD',KEYS[1],ARGV[3],ARGV[1]);return v`,
      2,
      queue,
      key,
      id,
      now,
      lease
    );

    if (typeof raw !== 'string') continue;
    try {
      const job = JSON.parse(raw) as Subscription;

      if (id !== idOf(job)) continue;
      const save = (updated: Subscription | null, at: number) =>
        db.eval(finish, 2, queue, key, id, raw, lease, updated ? JSON.stringify(updated) : '', at, retain);
      const quiet = quietUntil(now);

      if (quiet) {
        await save(job, quiet);
        continue;
      }
      const { topic, game, target } = job;
      let updates: { id: string; line: string }[] = [];

      if (topic === '体力') {
        if (!(await owns(job))) {
          await save(null, 0);
          continue;
        }
        const data = await queryMihoyoApi({ userId: job.userId!, game, api: 'dailyNote', cached: false });

        if (!data.success || data.uid !== job.uid) continue;
        const level = energyLevel(game, data.data);

        if (!level || !job.threshold) continue;
        if (level.value < job.threshold) job.seen = [];
        else
          updates = [{ id: 'reached', line: { gs: '原粹树脂', sr: '开拓力', zzz: '电量' }[game] + ' ' + level.value + '/' + level.max + '，已达到提醒阈值。' }];
      } else {
        const batch = game + topic;

        if (!batches.has(batch)) batches.set(batch, topic === '公告' ? headlines(game) : fetchCalendar(game).then(list => expiring(list, now)));
        updates = await batches.get(batch)!;
      }
      const fresh = updates.filter(item => !job.seen.includes(item.id)).slice(0, 3);

      if (fresh.length) {
        if ((await db.get(key)) !== raw || Number(await db.zscore(queue, id)) !== lease) continue;
        if (topic === '体力' && !(await owns(job))) continue;
        const ok = await send(target, '【' + mihoyoConstants.games[game].name + ' · ' + topic + '提醒】\n' + fresh.map(x => x.line).join('\n'));

        if (!ok) continue;
        job.seen = [...fresh.map(f => f.id), ...job.seen].slice(0, 80);
      }
      await save(job, now + delay[topic] * minute);
    } catch {
      // 不消费失败的提醒，下次到期再检查。
    }
  }
}
