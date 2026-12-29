import { mihoyoConstants } from '@src/constants/mihoyo';
import { getIoRedis } from '@alemonjs/db';
import { mihoyoKeys } from '@src/model/keys';

const AUTHKEY_EXPIRY = 86400; // 1 天
const PAYDATA_EXPIRY = 86400 * 30; // 30 天

export interface PayLogData {
  uid: string;
  crystal: number;
  totalRmb: number;
  records: number;
  unmatchedRecords?: number;
}

const BASE_URL = 'https://hk4e-api.mihoyo.com/common/hk4e_self_help_query/User';

const HEADERS: Record<string, string> = {
  accept: 'application/json, text/plain, */*',
  'accept-language': 'zh-CN,zh;q=0.9',
  'sec-fetch-dest': 'empty',
  'sec-fetch-mode': 'cors',
  'sec-fetch-site': 'same-site'
};

const buildQueryUrl = (api: string, authkey: string, endId = ''): string => {
  const pathMap: Record<string, string> = {
    getUserInfo: '/GetUserInfo',
    getCrystalLog: '/GetCrystalLog'
  };
  const path = pathMap[api] ?? '/GetCrystalLog';
  const params = new URLSearchParams({
    selfquery_type: '1',
    sign_type: '2',
    auth_appid: 'csc',
    authkey_ver: '1',
    game_biz: 'hk4e_cn',
    win_direction: 'portrait',
    bbs_auth_required: 'true',
    bbs_game_role_required: 'hk4e_cn',
    app_client: 'bbs',
    lang: 'zh-cn',
    csc_authkey_required: 'true',
    authkey
  });

  if (api !== 'getUserInfo') {
    params.set('add_type', 'produce');
    params.set('size', '20');
    params.set('end_id', endId);
    params.set('page_id', '1');
  }

  return `${BASE_URL}${path}?${params.toString()}`;
};

const request = async (api: 'getUserInfo' | 'getCrystalLog', key: string, cursor = '') => {
  const response = await fetch(buildQueryUrl(api, key, cursor), {
    headers: HEADERS,
    redirect: 'error',
    signal: AbortSignal.timeout(mihoyoConstants.requestTimeoutMs)
  });

  if (!response.ok) return { error: '客服接口暂时无法访问' };
  const json = (await response.json()) as { retcode: number; message?: string; data?: { uid?: unknown; list?: unknown } };

  if (json.retcode === -101) return { error: '链接已过期，请重新导入' };
  if (json.retcode === -100) return { error: '链接不正确，请重新获取' };
  if (/unknown auth appid/i.test(json.message ?? '')) return { error: '请使用客服页面链接' };
  if (json.retcode !== 0 || !json.data) return { error: '客服接口未返回有效数据' };

  return { data: json.data };
};

const priceMap: Record<number, number> = { 8080: 648, 3880: 328, 2240: 198, 1090: 98, 330: 30, 60: 6, 300: 30, 680: 68 };
const digits = (value: unknown) => (typeof value === 'string' ? /^[0-9]+$/.test(value) : Number.isSafeInteger(value) && Number(value) >= 0);

type ExportRow = { day: string; amount: number; estimate: number | null };
async function fetchSummary(key: string, expectedUid?: string, rows?: ExportRow[]) {
  const info = await request('getUserInfo', key);

  if (!info.data) return { error: info.error };
  const uid = String(info.data.uid);

  if (!digits(info.data.uid) || Number(uid) === 0) return { error: '无法确认授权角色' };
  if (expectedUid && uid !== expectedUid) return { error: '授权角色有变，请重新导入客服链接' };
  const amounts = new Map<string, number>();
  const cursors = new Set<string>();
  let cursor = '';
  const data: PayLogData & { unmatchedRecords: number } = { uid, crystal: 0, totalRmb: 0, records: 0, unmatchedRecords: 0 };

  // 允许第 51 次请求确认恰好 1000 条记录后的空页。
  for (let page = 0; page <= 50; page++) {
    const response = await request('getCrystalLog', key, cursor);

    if (!response.data) return { error: response.error };
    const list = response.data.list;

    if (!Array.isArray(list) || list.length > 20) return { error: '结晶记录页不完整' };
    if (page === 50 && list.length) break;
    for (const row of list) {
      if (!digits(row?.id) || !digits(row?.add_num)) return { error: '结晶记录格式异常' };
      const id = String(row.id);
      const amount = Number(row.add_num);

      if (amounts.has(id)) {
        if (amounts.get(id) !== amount) return { error: '同一条结晶记录的数量不一致' };
        continue;
      }
      amounts.set(id, amount);
      if (!amount) continue;
      data.crystal += amount;
      if (!Number.isSafeInteger(data.crystal)) return { error: '结晶数量异常' };
      data.records++;
      const price = priceMap[amount];

      if (rows) {
        const date = String(row.datetime ?? row.time ?? '').slice(0, 10);
        const valid = /^20\d\d-\d\d-\d\d$/.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;

        rows.push({ day: valid ? date : '日期未知', amount, estimate: price ?? null });
      }
      if (price === undefined) data.unmatchedRecords++;
      else data.totalRmb += price;
    }
    if (list.length < 20) return { data };
    cursor = String(list[list.length - 1].id);
    if (cursors.has(cursor)) return { error: '结晶记录分页重复' };
    cursors.add(cursor);
  }

  return { error: '记录超过分页上限，无法完整统计' };
}

export const estimateNote = (data: PayLogData) => {
  if (data.unmatchedRecords === undefined) return '旧统计未标记未匹配记录，请更新后核对';
  if (!data.records) return '查询范围内暂无结晶收入';

  return data.unmatchedRecords ? data.unmatchedRecords + ' 条未匹配档位，结晶已计入，金额未计入' : '按结晶档位估算，实际金额以支付账单为准';
};
export const estimateValue = (data: PayLogData) => (data.records === data.unmatchedRecords ? '—' : '￥' + data.totalRmb);
export const formatPayData = (data: PayLogData) =>
  [
    '原神充值记录 · UID ' + data.uid,
    '创世结晶 ' + data.crystal,
    '收入记录 ' + data.records + ' 条',
    '估算金额 ' + estimateValue(data),
    estimateNote(data)
  ].join('\n');

export function parsePayLink(link: string) {
  const match = link.match(/authkey=([^&#\s\u4e00-\u9fa5]+)/);

  if (!match) return null;
  try {
    return decodeURIComponent(match[1]).trim() || null;
  } catch {
    return null;
  }
}

function parseSummary(raw: string | null): PayLogData | null {
  if (!raw) return null;
  try {
    const item = JSON.parse(raw);

    if (!digits(item?.uid) || ![item.crystal, item.records, item.totalRmb].every(value => Number.isSafeInteger(value) && value >= 0)) return null;
    if (
      item.unmatchedRecords !== undefined &&
      (!Number.isSafeInteger(item.unmatchedRecords) || item.unmatchedRecords < 0 || item.unmatchedRecords > item.records)
    )
      return null;

    const { crystal, records, totalRmb, unmatchedRecords } = item;

    return { uid: String(item.uid), crystal, records, totalRmb, unmatchedRecords };
  } catch {
    return null;
  }
}
export async function readPayLog(userId: string) {
  return parseSummary(await getIoRedis().get(mihoyoKeys.payLogByUser(userId)));
}

// 刷新期间重新导入、凭据过期或统计变化时，丢弃过时响应。刷新不延长授权。
const saveSummary = `
if (redis.call('GET',KEYS[1]) or '') ~= ARGV[1] or (redis.call('GET',KEYS[2]) or '') ~= ARGV[2] then return 0 end
if ARGV[3] ~= '' then redis.call('SETEX',KEYS[1],ARGV[4],ARGV[3]) end
redis.call('SETEX',KEYS[2],ARGV[6],ARGV[5])
return 1`;

export async function updatePayLog(userId: string, importKey?: string) {
  const redis = getIoRedis();
  const auth = mihoyoKeys.authKeyByUser(userId);
  const bill = mihoyoKeys.payLogByUser(userId);
  const [previous, raw] = await redis.mget(auth, bill);
  const saved = parseSummary(raw);

  if (!importKey && !saved) return { message: '请先导入客服链接' };
  const key = importKey ?? previous;

  if (!key) return { message: '链接已过期，请重新导入' };
  const result = await fetchSummary(key, importKey ? undefined : saved?.uid).catch(() => ({ error: '请求失败，请稍后重试' }));

  if (!('data' in result) || !result.data) return { message: result.error + (saved ? '，未覆盖上次统计' : '') };
  const committed = await redis.eval(
    saveSummary,
    2,
    auth,
    bill,
    previous ?? '',
    raw ?? '',
    importKey ?? '',
    AUTHKEY_EXPIRY,
    JSON.stringify(result.data),
    PAYDATA_EXPIRY
  );

  if (!committed) return { message: '授权或记录已变化，请重新查看充值记录' };

  return { data: result.data, errors: [] };
}

// 导出时重新校验客服角色。明细只在本次请求内使用，不写 Redis。
export async function exportPayLog(userId: string, month?: string) {
  const db = getIoRedis();
  const keys = [mihoyoKeys.authKeyByUser(userId), mihoyoKeys.payLogByUser(userId)];
  const [key, raw] = await db.mget(...keys);
  const saved = parseSummary(raw);

  if (!key || !saved) return { message: '请先在私聊重新导入客服链接。' };
  if (month && !/^20\d{2}-(?:0[1-9]|1[0-2])$/.test(month)) return { message: '请用 YYYY-MM 指定月份。' };
  const rows: ExportRow[] = [];
  const result = await fetchSummary(key, saved.uid, rows).catch(() => null);

  if (!result?.data) return { message: result?.error ?? '客服查询暂时不可用。' };
  const [current, latest] = await db.mget(...keys);

  if (key !== current || raw !== latest) return { message: '充值授权或统计已变化，请重新导出。' };
  const filtered = rows.filter(r => !month || r.day.startsWith(month + '-'));
  const omitted = month ? rows.filter(r => r.day === '日期未知').length : 0;

  if (!filtered.length) return { message: omitted ? '记录缺少日期，请省略月份导出全部。' : '查询范围内没有符合条件的结晶收入。' };
  const csv = ['日期,创世结晶,档位估算人民币（非实付）', ...filtered.map(r => [r.day, r.amount, r.estimate ?? '未匹配'].join(','))].join('\r\n');

  return { csv: '\uFEFF' + csv, omitted };
}
