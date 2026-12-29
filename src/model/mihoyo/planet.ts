import { resourceRows } from './resourceReport';
import { getUserCookie, getUserMainUid } from './account';

type Fields = Record<string, unknown>;
const fields = (value: unknown): Fields => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Fields) : {});
const count = (value: unknown) => (/^\d+$/.test(String(value)) && Number.isSafeInteger(Number(value)) ? Number(value) : null);
const label = (value: unknown) => (typeof value === 'string' ? value.trim().slice(0, 40) : '');
const categories = ['', '生物', '植物', '菜肴', '家具', '服饰', '杂物'];

export function normalizePlanet(uid: string, basic: Fields, index: Fields, npc?: Fields) {
  const role = { ...basic, ...fields(basic.role ?? basic.role_info ?? basic.basic_info ?? basic.base_info) };
  const codex = fields(index.codex);
  const progress = fields(codex.total_progress);
  const raw = npc?.nap_list ?? npc?.npc_list;
  const list = Array.isArray(raw) && raw.length ? raw : (index.npc_list ?? raw);
  const neighbors = Array.isArray(list)
    ? list.map(fields).map(item => ({
        name: label(item.name) || '友邻',
        icon: [item.icon, item.avatar_icon, item.image_url, item.avatar].find((u): u is string => typeof u === 'string' && u.startsWith('https://')),
        favor: count(item.favor)
      }))
    : null;
  const items = Object.entries(Array.isArray(codex.list) ? codex.list : fields(codex.list)).map(([key, value]) => {
    const item = fields(value);
    const id = Number(item.codex_type ?? item.type ?? item.id ?? (Array.isArray(codex.list) ? Number(key) + 1 : key));

    return { name: categories[id] || label(item.name) || '其他', current: count(item.cur ?? item.current), total: count(item.total) };
  });
  const percent = /^\d+(?:\.\d+)?$/.test(String(progress.percent)) ? Math.min(100, Number(progress.percent)) : null;
  const current = count(progress.cur ?? progress.current);
  const total = count(progress.total);

  return {
    uid,
    resources: resourceRows(role, index),
    at: Date.now(),
    name: label(role.nickname ?? role.nick_name) || '种星人',
    galaxy: label(role.galaxy_name ?? role.galaxy),
    land: label(role.main_land_name ?? role.main_land ?? role.land_name),
    days: count(role.cumulative_login_days ?? role.login_days),
    tree: count(role.planet_tree_level ?? role.tree_level),
    house: count(fields(index.achievement).most_recent_score ?? index.house_score ?? role.house_score),
    current,
    total,
    percent: percent ?? (total && current !== null ? Math.min(100, Number(((100 * current) / total).toFixed(2))) : null),
    items,
    neighbors
  };
}
export type Planet = ReturnType<typeof normalizePlanet>;
type Result = { data: Planet } | { error: string };
const pending = new Map<string, Promise<Result>>();
const cache = new Map<string, Planet>();

async function planetReader(uid: string, ck: string, known: boolean) {
  if (!/^\d{5,12}$/.test(uid)) return { error: '请发送 /星布绑定 UID' };
  // 老登录会话没有新游戏的 UID，先向米游社核对归属再请求个人记录。
  if (!known) {
    try {
      const response = await fetch('https://api-takumi.mihoyo.com/binding/api/getUserGameRolesByCookieToken?game_biz=hyg_cn', {
        headers: { Cookie: ck, Referer: 'https://act.mihoyo.com/' },
        signal: AbortSignal.timeout(10000),
        redirect: 'error'
      });
      const json = fields(await response.json());
      const roles = fields(json.data).list;

      if (!response.ok || json.retcode !== 0 || !Array.isArray(roles)) return { error: '请重新扫码同步星布角色。' };
      if (!roles.some(role => String(fields(role).game_uid) === uid)) return { error: '请切换到当前登录账号的星布角色。' };
    } catch {
      return { error: '角色核验暂不可用，请稍后重试。' };
    }
  }
  async function read(path: string) {
    const response = await fetch('https://api-takumi.mihoyo.com/event/game_record_hyg/api/hyg/' + path + '?uid=' + uid + '&region=prod_gf_cn&t=0', {
      headers: { Cookie: ck, Referer: 'https://act.mihoyo.com/', Origin: 'https://act.mihoyo.com' },
      signal: AbortSignal.timeout(10000),
      redirect: 'error'
    });

    if (!response.ok) throw new Error();
    const json = fields(await response.json());

    if (json.retcode !== 0) throw json.retcode;
    const data = fields(json.data);

    if (!Object.keys(data).length) throw new Error();

    return data;
  }

  return { read };
}
function planetError(code: unknown) {
  return code === -100 || code === -101
    ? '登录已失效，请私聊 /米游社扫码登录'
    : code === -20001 || code === 10001
      ? '未找到角色，请检查星布 UID 与登录账号。'
      : code === -403 || code === 1034
        ? '请先在米游社完成验证。'
        : '星球数据暂不可用，请稍后刷新。';
}
// 登录检查只读基础资料，避免缓存掩盖过期登录或因收藏、居邻接口失败而误判。
export async function checkPlanetRole(uid: string, ck: string, known: boolean) {
  const reader = await planetReader(uid, ck, known);

  if (!reader.read) return reader.error;
  try {
    await reader.read('role/basicInfo');
  } catch (code) {
    return planetError(code);
  }
}
async function load(uid: string, ck: string, known: boolean): Promise<Result> {
  const { read, error } = await planetReader(uid, ck, known);

  if (!read) return { error };
  try {
    const [basic, index, npc] = await Promise.all([read('role/basicInfo'), read('index'), read('npc/basic').catch(() => undefined)]);

    return { data: normalizePlanet(uid, basic, index, npc) };
  } catch (code) {
    return { error: planetError(code) };
  }
}
export async function queryPlanet(userId: string, refresh = false): Promise<Result> {
  const [cookie, uid] = await Promise.all([getUserCookie(userId), getUserMainUid(userId, 'hyg')]);

  if (!cookie?.ck) return { error: '请先私聊 /米游社扫码登录' };
  if (!uid || !/^\d{5,12}$/.test(uid)) return { error: '请发送 /星布绑定 UID' };

  const key = JSON.stringify([userId, cookie.sessionId ?? cookie.ltuid, uid]);
  const hit = cache.get(key);

  if (!refresh && hit && Date.now() - hit.at < 180000) return { data: hit };
  const running = pending.get(key);

  if (running) return running;
  const task = load(uid, cookie.ck, !!cookie.uids?.hyg?.includes(uid))
    .then(result => {
      if ('data' in result) {
        if (cache.size >= 500) cache.delete(cache.keys().next().value!);
        cache.set(key, result.data);
      }

      return result;
    })
    .finally(() => pending.delete(key));

  pending.set(key, task);

  return task;
}
