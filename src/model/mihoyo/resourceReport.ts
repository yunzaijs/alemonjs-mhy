import { getUserCookie, getUserMainUid } from './account';
import { resolveMihoyoRegion } from './region';
import { requestRecord } from './recordRequest';
import { generateDs } from './mysApi';

export type ResourceRow = { name: string; count: number; max?: number };
type Fields = Record<string, unknown>;
const natural = (n: unknown) =>
  (typeof n === 'number' || typeof n === 'string') && /^\d+$/.test(String(n)) && Number.isSafeInteger(Number(n)) ? Number(n) : undefined;
const obj = (v: unknown): Fields => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Fields) : {});

// Only report explicit counters; no inference from account level, achievements or play time.
export function resourceRows(...records: Fields[]): ResourceRow[] {
  const rows: ResourceRow[] = [];
  const sources = records.flatMap(r => [
    r,
    ...['role', 'role_info', 'basic_info', 'profile', 'resources', 'stats', 'statistics', 'daily_note'].map(k => obj(r[k]))
  ]);

  for (const [name, key] of [
    ['体力', 'stamina'],
    ['体力', 'ap'],
    ['精力', 'energy'],
    ['水晶', 'crystal'],
    ['金币', 'gold'],
    ['星币', 'star_coin']
  ]) {
    if (rows.some(x => x.name === name)) continue;
    for (const source of sources) {
      const field = obj(source[key]);
      const count = natural(source['current_' + key] ?? source[key + '_current'] ?? field.current ?? field.cur ?? source[key]);

      if (count === undefined) continue;
      const max = natural(source['max_' + key] ?? source[key + '_max'] ?? field.max);

      rows.push({ name, count, ...(max ? { max } : {}) });
      break;
    }
  }

  return rows;
}
const resources: Record<string, string> = { PolychromesData: '菲林', MatserTapeData: '母带', MasterTapeData: '母带', BooponsData: '邦布券' };

export function parseNapLedger(data: Fields, uid: string, month: string) {
  const role = obj(data.role_info);
  const returned = role.game_role_id ?? role.game_uid ?? role.role_id ?? role.uid ?? data.uid;

  if (typeof returned !== 'undefined' && returned !== null && String(returned) !== uid) return { error: '月报角色不匹配，请刷新。' };
  const period = String(data.data_month ?? '');

  if (!/^\d{4}[-/]?(0[1-9]|1[0-2])$/.test(period) || (month && month.replace(/\D/g, '') !== period.replace(/\D/g, '')))
    return { error: '未取得指定月份的绳网月报。' };
  const list = obj(data.month_data).list;
  const items: ResourceRow[] = [];

  if (Array.isArray(list))
    for (const entry of list) {
      const count = natural(entry?.count);
      const name = typeof entry?.data_name === 'string' && entry.data_name.trim() ? entry.data_name.trim().slice(0, 20) : resources[entry?.data_type];

      if (typeof name === 'string' && count !== undefined) items.push({ name, count });
    }
  if (!items.length) return { error: '米游社未返回本月收入明细。' };
  const months = Array.isArray(data.optional_month)
    ? data.optional_month
        .map(String)
        .filter(m => /^\d{4}[-/]?(0[1-9]|1[0-2])$/.test(m) && m !== period)
        .slice(0, 3)
    : [];

  return { items, period, months };
}
export async function napLedger(user: string, month: string) {
  const cookie = await getUserCookie(user);
  const uid = await getUserMainUid(user, 'zzz');

  if (!cookie?.ck || !uid || !cookie.uids?.zzz?.includes(uid)) return { error: '请私聊扫码登录并选择本人绝区零角色。' };
  const region = resolveMihoyoRegion(uid, 'zzz');

  if (region.type !== 'cn') return { error: '绳网月报目前仅接入国服。' };
  const q = new URLSearchParams({ uid, region: region.server, month }).toString();
  const response = await requestRecord('https://api-takumi.mihoyo.com/event/nap_ledger/month_info?' + q, cookie.ck, generateDs(q, '', 'cn'));

  if ('error' in response) return response;
  if ((await getUserCookie(user))?.ck !== cookie.ck || (await getUserMainUid(user, 'zzz')) !== uid) return { error: '账号或角色已切换，请刷新。' };

  return { ...parseNapLedger(response.data, uid, month), uid };
}
