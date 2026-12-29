/**
 * Stoken 管理服务
 * 存储、获取、删除 stoken，以及从 login_ticket / 通行证扫码 获取 stoken
 */
import { mihoyoConstants } from '@src/constants/mihoyo';
import { getIoRedis } from '@alemonjs/db';
import md5 from 'md5';
import { mihoyoKeys } from '../keys';
import { syncAccountUids } from './account';
import { extractGameUids } from './cookie';
import { fetchGameRoles } from './mysApi';
import type { AccountUids } from './types';

// ─── 常量 ────────────────────────────────────────────

const STOKEN_EXPIRY_SECONDS = 86400 * 90; // 90 天
const MHY_WEB_API = 'https://api-takumi.mihoyo.com';
const MHY_PASS_API = 'https://passport-api.mihoyo.com';
const MHY_APP_VERSION = '2.70.1';
const MHY_PASS_SALT = 'JwYDpKvLj6MrMqqYU6jTKF17KNO2PXoS';
const VALID_GAME_BIZ = ['hyg_cn', 'bh3_cn', 'bh2_cn', 'hk4e_cn', 'hk4e_global', 'hkrpg_cn', 'hkrpg_global', 'nap_cn', 'nap_global'];

// ─── 存储类型 ────────────────────────────────────────

export interface StokenData {
  device?: string;
  stuid: string;
  stoken: string;
  ltoken: string;
  mid?: string;
  uid: string;
  userId: string;
}

// ─── DS 签名 ────────────────────────────────────────

const generateDs2 = (q: string, b: string, salt: string): string => {
  const t = Math.floor(Date.now() / 1000);
  const r = Math.floor(Math.random() * 100000 + 100001);
  const c = md5(`salt=${salt}&t=${t}&r=${r}&b=${b}&q=${q}`);

  return `${t},${r},${c}`;
};

// ─── 通用 Fetch ─────────────────────────────────────

interface RawApiResponse {
  retcode: number;
  message: string;
  data?: any;
}

const fetchMhyApi = async (
  url: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  }
): Promise<RawApiResponse | null> => {
  try {
    const res = await fetch(url, {
      method: options.method ?? 'GET',
      headers: options.headers ?? {},
      body: options.body,
      signal: AbortSignal.timeout(mihoyoConstants.requestTimeoutMs)
    });

    if (!res.ok) {
      return null;
    }

    return (await res.json()) as RawApiResponse;
  } catch {
    return null;
  }
};

// ─── Stoken CRUD ────────────────────────────────────

export const getUserStoken = async (userId: string): Promise<StokenData | null> => {
  const redis = getIoRedis();
  const key = mihoyoKeys.stokenByUser(userId);
  const raw = await redis.get(key);

  if (!raw) {
    return null;
  }

  return JSON.parse(raw) as StokenData;
};

export const saveUserStoken = async (userId: string, data: StokenData): Promise<void> => {
  const redis = getIoRedis();
  const key = mihoyoKeys.stokenByUser(userId);

  await redis.setex(key, STOKEN_EXPIRY_SECONDS, JSON.stringify(data));
};

export const deleteUserStoken = async (userId: string): Promise<boolean> => {
  const redis = getIoRedis();
  const key = mihoyoKeys.stokenByUser(userId);

  return (await redis.del(key)) > 0;
};

// ─── 构建 stoken cookie ─────────────────────────────

export const buildStokenCookie = (data: StokenData): string => {
  if (data.mid) {
    return `stuid=${data.stuid};stoken=${data.stoken};mid=${data.mid};`;
  }

  return `stuid=${data.stuid};stoken=${data.stoken};ltoken=${data.ltoken};`;
};

// ─── 从 login_ticket 获取 stoken ────────────────────

export const fetchStokenByLoginTicket = async (loginTicket: string, loginUid: string): Promise<{ stoken: string; ltoken: string } | null> => {
  const base = `${MHY_WEB_API}/auth/api/getMultiTokenByLoginTicket`;
  const params = `login_ticket=${encodeURIComponent(loginTicket)}&token_types=3&uid=${encodeURIComponent(loginUid)}`;
  const url = `${base}?${params}`;

  const res = await fetchMhyApi(url, {
    headers: {
      'x-rpc-device_id': 'zxcvbnmasadfghjk123456',
      'Content-Type': 'application/json;charset=UTF-8',
      'User-Agent': `Mozilla/5.0 (iPhone; CPU iPhone OS 14_0_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) miHoYoBBS/${MHY_APP_VERSION}`,
      Referer: 'cors',
      'x-rpc-channel': 'appstore'
    }
  });

  if (!res?.data?.list || res.retcode !== 0) {
    return null;
  }

  const list = res.data.list as Array<{ name: string; token: string }>;
  const stokenEntry = list.find(i => i.name === 'stoken');
  const ltokenEntry = list.find(i => i.name === 'ltoken');

  if (!stokenEntry?.token || !ltokenEntry?.token) {
    return null;
  }

  return { stoken: stokenEntry.token, ltoken: ltokenEntry.token };
};

// ─── 通过 stoken 获取 cookie_token ──────────────────

export const fetchCookieTokenByStoken = async (stokenCookie: string): Promise<string | null> => {
  const url = `${MHY_WEB_API}/auth/api/getCookieAccountInfoBySToken?game_biz=hk4e_cn&${stokenCookie.replace(/;/g, '&')}`;

  const res = await fetchMhyApi(url, {
    headers: {
      Cookie: stokenCookie,
      'User-Agent': 'okhttp/4.8.0'
    }
  });

  return res?.data?.cookie_token ?? null;
};

// ─── 通过 stoken 获取 ltoken ────────────────────────

export const fetchLtokenByStoken = async (stokenCookie: string): Promise<string | null> => {
  const url = `${MHY_PASS_API}/account/auth/api/getLTokenBySToken?${stokenCookie.replace(/;/g, '&')}`;

  const res = await fetchMhyApi(url, {
    headers: {
      'User-Agent': 'okhttp/4.8.0'
    }
  });

  return res?.data?.ltoken ?? null;
};

// ─── 通过 stoken 获取绑定的游戏 UID ─────────────────

export const fetchGameUidsByStoken = async (
  stokenCookie: string
): Promise<{
  uids: AccountUids;
  roles: Array<{ game_uid: string; game_biz: string; region: string; region_name: string; nickname: string }>;
} | null> => {
  // 通过 stoken 获取 cookie_token 再获取角色
  const cookieToken = await fetchCookieTokenByStoken(stokenCookie);

  if (!cookieToken) {
    return null;
  }

  // 从 stokenCookie 中提取 stuid
  const stuidMatch = stokenCookie.match(/stuid=([^;]+)/);
  const stuid = stuidMatch?.[1] ?? '';
  const fullCk = `ltoken=${stokenCookie.match(/ltoken=([^;]+)/)?.[1] ?? ''};ltuid=${stuid};cookie_token=${cookieToken};account_id=${stuid};`;

  const roleResult = await fetchGameRoles(fullCk);

  if (!roleResult.success) {
    return null;
  }

  const filtered = roleResult.roles.filter(r => VALID_GAME_BIZ.includes(r.game_biz));
  const uids = extractGameUids(filtered);

  return {
    uids,
    roles: filtered.map(r => ({
      game_uid: r.game_uid,
      game_biz: r.game_biz,
      region: r.region,
      region_name: r.nickname,
      nickname: r.nickname
    }))
  };
};

// ─── 绑定 stoken（从原始 stoken 字符串） ────────────

export interface BindStokenResult {
  success: boolean;
  message: string;
  uids?: AccountUids;
}

const parseCookieMap = (raw: string): Map<string, string> => {
  const map = new Map<string, string>();

  raw
    .replace(/\s/g, '')
    .split(';')
    .forEach(seg => {
      const eq = seg.indexOf('=');

      if (eq > 0) {
        map.set(seg.slice(0, eq), seg.slice(eq + 1));
      }
    });

  return map;
};

export const bindStoken = async (userId: string, rawStoken: string): Promise<BindStokenResult> => {
  const ckMap = parseCookieMap(rawStoken);
  const stoken = ckMap.get('stoken');
  const stuid = ckMap.get('stuid') ?? ckMap.get('uid');
  const ltoken = ckMap.get('ltoken') ?? '';
  const mid = ckMap.get('mid');

  if (!stoken || !stuid) {
    return { success: false, message: 'stoken格式不正确，需包含 stoken 和 stuid 字段' };
  }

  // 构建 stoken cookie 用于后续请求
  let stCookie = `stuid=${stuid};stoken=${stoken};`;

  if (ltoken) {
    stCookie += `ltoken=${ltoken};`;
  }

  if (mid) {
    stCookie += `mid=${mid};`;
  }

  // 验证 stoken 有效性并获取绑定的游戏 UID
  const result = await fetchGameUidsByStoken(stCookie);

  if (!result) {
    // 尝试先获取 ltoken
    const fetchedLtoken = ltoken || (await fetchLtokenByStoken(stCookie));

    if (!fetchedLtoken) {
      return { success: false, message: 'stoken已失效或格式不正确，请重新获取' };
    }

    stCookie = `stuid=${stuid};stoken=${stoken};ltoken=${fetchedLtoken};`;

    if (mid) {
      stCookie += `mid=${mid};`;
    }

    const retryResult = await fetchGameUidsByStoken(stCookie);

    if (!retryResult) {
      return { success: false, message: 'stoken验证失败，请重新获取' };
    }

    // 取第一个 UID 作为主 UID
    const mainUid = retryResult.roles[0]?.game_uid ?? '';

    const data: StokenData = { stuid, stoken, ltoken: fetchedLtoken, mid, uid: mainUid, userId };

    await saveUserStoken(userId, data);

    // 同步 UID 到绑定列表
    await syncAccountUids(userId, retryResult.uids);

    return { success: true, message: 'stoken绑定成功', uids: retryResult.uids };
  }

  const mainUid = result.roles[0]?.game_uid ?? '';

  const finalLtoken = ltoken ?? (await fetchLtokenByStoken(stCookie)) ?? '';
  const data: StokenData = { stuid, stoken, ltoken: finalLtoken, mid, uid: mainUid, userId };

  await saveUserStoken(userId, data);

  await syncAccountUids(userId, result.uids);

  return { success: true, message: 'stoken绑定成功', uids: result.uids };
};

// ─── 二维码登录 ─────────────────────────────────────

const passportQr = (action: 'createQRLogin' | 'queryQRLoginStatus', device: string, params: { ticket?: string }) => {
  const body = JSON.stringify(params);

  return fetchMhyApi(`${MHY_PASS_API}/account/ma-cn-passport/app/${action}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-rpc-app_id': 'bll8iq97cem8',
      'x-rpc-client_type': '2',
      'x-rpc-device_id': device,
      'x-rpc-device_name': device.slice(0, 8),
      'x-rpc-device_model': device.slice(0, 16),
      'x-rpc-app_version': MHY_APP_VERSION,
      'x-rpc-game_biz': 'bbs_cn',
      'x-rpc-sys_version': '11',
      'x-rpc-sdk_version': '1.3.1.2',
      DS: generateDs2('', body, MHY_PASS_SALT),
      'User-Agent': 'okhttp/4.8.0'
    },
    body
  });
};

export const qrCodeFetch = async (device: string): Promise<{ url: string; ticket: string } | null> => {
  const res = await passportQr('createQRLogin', device, {});
  const url = res?.data?.url;

  if (res?.retcode !== 0 || typeof url !== 'string' || !url) return null;
  const ticket = res.data.ticket || URL.parse(url)?.searchParams.get('ticket');

  return typeof ticket === 'string' && ticket ? { url, ticket } : null;
};

export type QrCodeStatus = 'Init' | 'Scanned' | 'Confirmed' | 'Expired';

type QrCredentials = Required<Pick<StokenData, 'stuid' | 'stoken' | 'mid'>>;

export const qrCodeQuery = async (device: string, ticket: string): Promise<{ stat: QrCodeStatus; credentials?: QrCredentials } | null> => {
  const res = await passportQr('queryQRLoginStatus', device, { ticket });

  if (!res) return null;
  const stat = res.data?.status;

  if (stat === 'Expired') return { stat };
  if (res.retcode !== 0) return null;
  if (stat === 'Created') return { stat: 'Init' };
  if (stat === 'Init' || stat === 'Scanned') return { stat };
  if (stat !== 'Confirmed') return null;

  const user = res.data.user_info;
  const stuid = String(user?.aid || user?.uid || user?.account_id || '');
  const mid = user?.mid;
  const tokens: { name?: string; token?: string }[] = Array.isArray(res.data.tokens) ? res.data.tokens : [];
  const findToken = (name: string) => tokens.find(item => item?.name === name && typeof item.token === 'string' && item.token)?.token;
  // 部分响应只给出未命名的首项，仍需用它换取有效 Cookie 后才能绑定。
  const first = tokens[0];
  const stoken = findToken('stoken_v2') || findToken('stoken') || (!first?.name && typeof first?.token === 'string' ? first.token : '');

  if (!/^\d+$/.test(stuid) || typeof mid !== 'string' || !mid || !stoken) return { stat };

  return { stat, credentials: { stuid, mid, stoken } };
};

// 通行证会话接口使用同一个扫码设备，分别换取 LToken 和 CookieToken。
export const exchangeQrCredentials = async ({ stuid, mid, stoken }: QrCredentials, device: string) => {
  const exchange = async (type: 2 | 4) => {
    const body = JSON.stringify({ dst_token_type: type, src_token: { token: stoken, token_type: 1 }, mid });
    const res = await fetchMhyApi(`${MHY_PASS_API}/account/ma-cn-session/app/exchange`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-rpc-app_id': 'bll8iq97cem8',
        'x-rpc-client_type': '2',
        'x-rpc-device_id': device,
        'x-rpc-device_name': device.slice(0, 8),
        'x-rpc-device_model': device.slice(0, 16),
        'x-rpc-app_version': '2.106.2',
        'x-rpc-game_biz': 'bbs_cn',
        'x-rpc-sdk_version': '2.44.0',
        'x-rpc-account_version': '2.44.0',
        'x-rpc-lifecycle_id': device.slice(-10).toLowerCase(),
        DS: generateDs2('', body, MHY_PASS_SALT),
        'User-Agent': 'Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Mobile Safari/537.36 miHoYoBBS/2.106.2'
      },
      body
    });
    const token = res?.data?.token?.token;

    if (res?.retcode === 0 && typeof token === 'string' && token) return { token } as const;
    const reason = !res ? '网络请求失败' : res.retcode === 0 ? '未返回凭据' : '错误码 ' + Number(res.retcode);

    return { message: `获取${type === 2 ? '登录凭据' : 'Cookie'}失败（${reason}）` } as const;
  };
  const lt = await exchange(2);

  if (lt.message !== undefined) return lt;
  const ct = await exchange(4);

  if (ct.message !== undefined) return ct;
  const cookie = [
    lt.token.startsWith('v2_') ? `ltoken_v2=${lt.token};ltuid_v2=${stuid};ltmid_v2=${mid}` : `ltoken=${lt.token};ltuid=${stuid}`,
    ct.token.startsWith('v2_') ? `cookie_token_v2=${ct.token};account_id_v2=${stuid};account_mid_v2=${mid}` : `cookie_token=${ct.token};account_id=${stuid}`
  ].join(';');

  return { stuid, mid, stoken, ltoken: lt.token, cookie };
};

// ─── QR 登录会话 ───────────────────────────────────

export const QR_SESSION_SECONDS = 300; // 5 分钟

export interface QrSession {
  /** 仅用于识别旧按钮，和登录设备、票据及凭据相互独立。 */
  cancelId?: string;
  device: string;
  ticket: string;
  qrDataUrl: string;
  expiresAt?: number;
  phase?: 'starting' | 'scanned' | 'confirming';
}

export const getQrSession = async (userId: string): Promise<QrSession | null> => {
  const redis = getIoRedis();
  const raw = await redis.get(mihoyoKeys.qrLoginLock(userId));

  if (!raw) {
    return null;
  }

  return JSON.parse(raw) as QrSession;
};

// 单键比较后更新。旧请求不能覆盖新会话，已扫码时保留原先的过期时间。
const updateQrScript = `
if (redis.call('GET',KEYS[1]) or '') ~= ARGV[1] then return 0 end
if ARGV[2] == '' then
  redis.call('DEL',KEYS[1])
elseif ARGV[3] == '0' then
  local ttl = redis.call('PTTL',KEYS[1])
  if ttl <= 0 then return 0 end
  redis.call('PSETEX',KEYS[1],ttl,ARGV[2])
else
  redis.call('SETEX',KEYS[1],ARGV[3],ARGV[2])
end
return 1
`;

export async function replaceQrSession(userId: string, previous: QrSession | null, next: QrSession | null) {
  const ttl = !next || next.phase === 'scanned' ? 0 : next.phase ? 90 : QR_SESSION_SECONDS;

  return (
    (await getIoRedis().eval(
      updateQrScript,
      1,
      mihoyoKeys.qrLoginLock(userId),
      previous ? JSON.stringify(previous) : '',
      next ? JSON.stringify(next) : '',
      String(ttl)
    )) === 1
  );
}
