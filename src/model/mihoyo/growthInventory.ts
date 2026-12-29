import { getUserCookie, getUserMainUid } from './account';
import { resolveMihoyoRegion } from './region';
import { mysApiFetch } from './mysApi';

interface GrowthRequest {
  userId: string;
  uid: string;
  avatarId: number;
  from: number[];
  to: number[];
}

const validLevels = (levels: number[]) => levels.length === 4 && levels.every((v, i) => Number.isInteger(v) && v >= 1 && v <= (i ? 10 : 90));

/** 仅为当前登录角色计算缺口，不向调用方返回凭据或原始背包。 */
export async function getGsGrowthInventory({ userId, uid, avatarId, from, to }: GrowthRequest) {
  if (!/^[1-5]\d{8}$/.test(uid) || !/^1\d{7}$/.test(String(avatarId)) || !validLevels(from) || !validLevels(to) || from.some((x, i) => x > to[i])) return;
  const account = await getUserCookie(userId);

  if (!account?.ck || !account.uids?.gs?.includes(uid) || (await getUserMainUid(userId, 'gs')) !== uid) return;

  const request = { game: 'gs' as const, uid, userId, cookie: account.ck, cached: false };
  const unavailable = { status: 'unavailable' as const };
  const item: Record<string, unknown> = { avatar_id: avatarId, avatar_level_current: from[0], avatar_level_target: to[0] };
  const changed = [1, 2, 3].filter(i => to[i] > from[i]);

  if (changed.length) {
    const skills = await mysApiFetch({ ...request, api: 'avatarSkill', query: { avatar_id: avatarId } });

    if (skills?.retcode !== 0 || !Array.isArray(skills.data?.list)) return unavailable;
    const ids = skills.data.list.filter((x: { max_level: number }) => Number(x?.max_level) > 1).map((x: { group_id: number }) => Number(x.group_id));

    if (ids.length < 3 || new Set(ids.slice(0, 3)).size !== 3 || ids.slice(0, 3).some((id: number) => !Number.isSafeInteger(id) || id <= 0)) return unavailable;
    item.skill_list = changed.map(i => ({ id: ids[i - 1], level_current: from[i], level_target: to[i] }));
  }
  const region = resolveMihoyoRegion(uid, 'gs').server;
  const res = await mysApiFetch({ ...request, api: 'compute', body: { uid, region, items: [item] } });
  const consume = res?.data?.overall_consume;

  if (res?.retcode !== 0 || res.data?.has_user_info !== true || !Array.isArray(consume) || !consume.length) return unavailable;
  const rows: { name: string; count: number }[] = [];

  for (const x of consume) {
    if (typeof x?.name !== 'string' || !x.name.trim() || !Number.isSafeInteger(x.lack_num) || x.lack_num < 0) return unavailable;
    if (x.lack_num > 0) rows.push({ name: x.name, count: x.lack_num });
  }
  const current = await getUserCookie(userId);

  if (current?.ck !== account.ck || current.sessionId !== account.sessionId || (await getUserMainUid(userId, 'gs')) !== uid) return;

  return { status: 'ok' as const, rows };
}
