import { getUserCookie, getUserMainUid } from './account';
import { queryMihoyoApi } from './query';
import { resolveMihoyoRegion } from './region';

type Item = { id?: number; num: number; name: string; icon?: string; icon_url?: string };
function items(data: unknown, furniture: boolean) {
  if (!Array.isArray(data) || !data.length || data.length > 500) return [];
  const list = (data as Item[]).filter(
    x =>
      x &&
      typeof x.name === 'string' &&
      x.name.length <= 80 &&
      (!furniture || (Number.isSafeInteger(+String(x.id)) && Number(x.id) > 0)) &&
      Number.isSafeInteger(+x.num) &&
      +x.num > 0 &&
      +x.num <= 99999
  );

  return list.length === data.length ? list.map(a => ({ id: Number(a.id) || 0, name: a.name, num: Number(a.num), icon: a.icon_url ?? a.icon ?? '' })) : [];
}
export async function queryBlueprint(userId: string, code: string) {
  if (!/^\d{10,15}$/.test(code)) return { error: '请输入 10 至 15 位洞天摹数。' };
  const uid = await getUserMainUid(userId, 'gs'),
    cookie = await getUserCookie(userId);

  if (!uid || !cookie?.ltuid || !cookie.uids.gs?.includes(uid)) return { error: '请先私聊扫码登录，选择本人绑定的原神角色。' };
  const region = resolveMihoyoRegion(uid, 'gs');
  const lang: Record<string, string> = region.type === 'cn' ? {} : { lang: 'zh-cn' };
  const read = async () => {
    const c = await getUserCookie(userId);

    return c?.ltuid === cookie.ltuid && c.uids.gs?.includes(uid) && (await getUserMainUid(userId, 'gs')) === uid;
  };
  const params = { userId, game: 'gs' as const };
  const r = await queryMihoyoApi({ ...params, api: 'blueprint', query: { share_code: code, region: region.server, ...lang } });
  const furniture = items(r.data?.list, true);

  if (!r.success || r.uid !== uid || !furniture.length || !(await read())) return { error: '未取得摆设清单，请检查摹数、区服和分享状态。' };
  const cost = await queryMihoyoApi({ ...params, api: 'blueprintCompute', body: { list: furniture.map(x => ({ id: x.id, cnt: x.num })), ...lang } });

  if (cost.uid !== uid || !(await read())) return { error: '账号或角色已切换，请重新查询。' };

  return { uid, furniture, materials: cost.success ? items(cost.data?.list, false) : [] };
}
