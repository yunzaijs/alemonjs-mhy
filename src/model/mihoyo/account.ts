import { games, navigationGames } from '@src/constants/gameDirectory';
import { randomUUID } from 'node:crypto';
/**
 * 米游社账号服务
 * 管理用户 UID ↔ Cookie 绑定关系（基于 Redis）
 */
import { getIoRedis } from '@alemonjs/db';
import { mihoyoKeys } from '../keys';
import { buildCookieString, extractGameUids, parseCookieFields } from './cookie';
import { type GameRoleInfo, fetchGameRoles, fetchUserFullInfo, mysApiFetch } from './mysApi';
import type { AccountGame, AccountUids, RecordGame } from './types';

// ─── 常量 ────────────────────────────────────────────

export const COOKIE_EXPIRY_SECONDS = 86400 * 30; // 30 天
const UID_EXPIRY_SECONDS = 86400 * 90; // 90 天

// ─── UID 管理 ────────────────────────────────────────

/**
 * 获取用户绑定的 UID 列表
 */
export const getUserUids = async (userId: string, game: AccountGame): Promise<string[]> => {
  const redis = getIoRedis();
  const key = mihoyoKeys.uidByUserAndGame(userId, game);
  const raw = await redis.get(key);

  if (!raw) {
    return [];
  }

  return JSON.parse(raw) as string[];
};

/**
 * 获取用户当前游戏的主 UID（列表中的第一个）
 */
export const getUserMainUid = async (userId: string, game: AccountGame): Promise<string | null> => {
  const uids = await getUserUids(userId, game);

  return uids[0] ?? null;
};

// Redis 在同一个脚本里比较并写回，避免多个进程基于同一旧列表互相覆盖。
// 保留原有 JSON 格式。空列表直接删除，只有实际写入才更新 TTL。
const compareAndSetUids = `
if (redis.call('GET', KEYS[1]) or '') ~= ARGV[1] then return 0 end
if ARGV[2] == '' then
  redis.call('DEL', KEYS[1])
else
  redis.call('SETEX', KEYS[1], ARGV[3], ARGV[2])
end
return 1
`;

async function updateUids(userId: string, game: AccountGame, change: (uids: string[]) => string[] | false) {
  const redis = getIoRedis();
  const key = mihoyoKeys.uidByUserAndGame(userId, game);

  for (let attempt = 0; attempt < 32; attempt++) {
    const raw = await redis.get(key);
    const uids: string[] = raw ? JSON.parse(raw) : [];
    const next = change(uids);

    if (next === false) return false;
    if (next === uids) return true;
    const written = await redis.eval(compareAndSetUids, 1, key, raw ?? '', next.length ? JSON.stringify(next) : '', String(UID_EXPIRY_SECONDS));

    if (written === 1) return true;
  }
  throw new Error('角色列表正在更新，请稍后重试');
}

export function validGameUid(game: RecordGame, uid: string) {
  if (game === 'bh3') return /^[1-9]\d{4,11}$/.test(uid);

  return game === 'zzz' ? /^(?:[1-9]\d{7,8}|1\d{9})$/.test(uid) : /^(?:[1-9]\d{8}|1\d{9})$/.test(uid);
}
export async function addUserUid(userId: string, game: AccountGame, uid: string): Promise<void> {
  await updateUids(userId, game, uids => (uids.includes(uid) ? uids : [...uids, uid]));
}

export function removeUserUid(userId: string, game: AccountGame, uid: string) {
  return updateUids(userId, game, uids => (uids.includes(uid) ? uids.filter(id => id !== uid) : false));
}

// 按序号操作必须与用户选择时的列表一致，不能误删重排后的其他角色。
export function removeSelectedUid(userId: string, game: AccountGame, snapshot: string[], index?: number) {
  const target = snapshot[(index ?? 1) - 1];

  if (!target || (index === undefined && snapshot.length !== 1)) return Promise.resolve(false);

  return updateUids(userId, game, uids =>
    uids.length === snapshot.length && uids.every((id, i) => snapshot[i] === id) ? uids.filter(id => id !== target) : false
  );
}

export function switchUserUid(userId: string, game: AccountGame, uid: string) {
  return updateUids(userId, game, uids => {
    if (!uids.includes(uid)) return false;

    return uids[0] === uid ? uids : [uid, ...uids.filter(id => id !== uid)];
  });
}

// ─── Cookie 管理 ─────────────────────────────────────

/** 存储在 Redis 中的 cookie 数据 */
export interface StoredCookieData {
  sessionId?: string;
  qrDevice?: string;
  bh3Servers?: Record<string, string>;
  ck: string;
  ltuid: string;
  isV2: boolean;
  uids: AccountUids;
}

/**
 * 获取用户已存储的 cookie 数据
 */
export const getUserCookie = async (userId: string): Promise<StoredCookieData | null> => {
  const redis = getIoRedis();
  const key = mihoyoKeys.cookieByUser(userId);
  const raw = await redis.get(key);

  if (!raw) {
    return null;
  }

  return JSON.parse(raw) as StoredCookieData;
};

/**
 * 保存用户的 cookie 数据
 */
const saveUserCookie = async (userId: string, data: StoredCookieData): Promise<void> => {
  const redis = getIoRedis();
  const key = mihoyoKeys.cookieByUser(userId);

  await redis.setex(key, COOKIE_EXPIRY_SECONDS, JSON.stringify(data));
};

/**
 * 删除用户的 cookie 数据
 */
export const deleteUserCookie = async (userId: string): Promise<boolean> => {
  const redis = getIoRedis();
  const key = mihoyoKeys.cookieByUser(userId);

  return (await redis.del(key)) > 0;
};

export const expiredLogin = (code?: number) => code !== undefined && [-100, -10001, 10001, 10103].includes(code);

export function sessionRoles(roles: GameRoleInfo[]) {
  return {
    uids: extractGameUids(roles),
    bh3Servers: Object.fromEntries(roles.filter(role => role.game_biz === 'bh3_cn' && role.region).map(role => [role.game_uid, role.region]))
  };
}

export interface CookieCheck {
  game: AccountGame;
  uid?: string;
  bound?: boolean;
  retcode?: number;
  message?: string;
}

// 登录时获取的角色集合仅用于核对归属，实际选中的角色始终由 UID 列表决定。
export async function checkCurrentRoles(userId: string) {
  const cookie = await getUserCookie(userId);

  if (!cookie) return { bound: false as const };
  const checks: CookieCheck[] = [];

  for (const { id: game } of games) {
    const uid = await getUserMainUid(userId, game);

    if (!uid) {
      checks.push({ game, bound: false });
      continue;
    }
    // 老会话可能没有新增游戏的角色快照，走各自的在线归属校验。
    if (game === 'bh2') {
      const { queryBh2 } = await import('./bh2');
      const result = await queryBh2(cookie.ck, uid);

      checks.push({ game, uid, bound: 'role' in result, message: 'error' in result ? result.error : '正常' });
      continue;
    }
    if (game === 'hyg') {
      const { checkPlanetRole } = await import('./planet');
      const error = await checkPlanetRole(uid, cookie.ck, !!cookie.uids?.hyg?.includes(uid));

      checks.push({ game, uid, bound: !error, message: error ?? '正常' });
      continue;
    }
    if (!cookie.uids?.[game]?.includes(uid)) {
      checks.push({ game, uid, bound: false, message: '当前角色不在本次登录的角色列表中，请切换角色或重新登录。' });
      continue;
    }
    const res = await mysApiFetch({
      uid,
      game,
      cookie: cookie.ck,
      api: 'index',
      query: game === 'bh3' && cookie.bh3Servers?.[uid] ? { server: cookie.bh3Servers[uid] } : undefined,
      cached: false
    });
    const code = res?.retcode;
    const message =
      code === 0
        ? '正常'
        : code === undefined
          ? '请求失败'
          : expiredLogin(code)
            ? '登录已失效，请重新登录'
            : code === 10101
              ? '查询次数已用完'
              : code === 1034
                ? '需要验证码'
                : '查询失败（' + code + '）';

    checks.push({ game, uid, bound: true, ...(code === undefined ? {} : { retcode: code }), message });
  }

  // 未定仅核对登录时识别到的角色，不调用战绩接口或执行签到。
  if (cookie.uids?.nxx?.length) {
    const { fetchSignRoles, SIGN_GAMES } = await import('./sign');
    const roles = await fetchSignRoles(cookie.ck, SIGN_GAMES.nxx.biz);

    for (const uid of new Set(cookie.uids.nxx)) {
      const bound = roles?.some(role => role.game_uid === uid);

      checks.push({ game: 'nxx', uid, bound, message: bound === undefined ? '角色查询失败，请稍后重试' : bound ? '正常' : '当前登录账号未找到该角色' });
    }
  }

  return { bound: true as const, checks };
}

// ─── 绑定流程 ────────────────────────────────────────

export async function syncAccountUids(userId: string, gameUids: AccountUids) {
  for (const { id: game } of navigationGames) {
    for (const uid of gameUids[game] ?? []) {
      await addUserUid(userId, game, uid);
    }
  }
}

export interface BindCookieResult {
  success: boolean;
  message: string;
  uids?: AccountUids;
}

/**
 * 绑定 Cookie：解析 → 验证 → 获取角色 → 存储
 */
export const bindUserCookie = async (userId: string, rawCookie: string, qrDevice?: string): Promise<BindCookieResult> => {
  // 1. 解析 cookie 字段
  const fields = parseCookieFields(rawCookie);
  const cookieResult = buildCookieString(fields);

  if (!cookieResult) {
    return {
      success: false,
      message: '发送的Cookie不完整\n请退出米游社【重新登录】，刷新完整Cookie'
    };
  }

  // 2. 使用 cookie 查询绑定的角色
  const roleResult = await fetchGameRoles(cookieResult.ck);

  if (!roleResult.success) {
    return {
      success: false,
      message: `绑定Cookie失败：${roleResult.message}`
    };
  }

  if (roleResult.roles.length === 0) {
    return {
      success: false,
      message: '该账号尚未绑定原神、星穹铁道、绝区零、崩坏3、崩坏学园2或星布谷地角色'
    };
  }

  // 3. v2 格式如果 ltuid 是非数字，尝试获取通行证 uid
  let finalLtuid = cookieResult.ltuid;

  if (cookieResult.isV2 && !/^\d+$/.test(finalLtuid)) {
    const fullInfo = await fetchUserFullInfo(cookieResult.ck);

    if (fullInfo?.uid) {
      finalLtuid = fullInfo.uid;
    } else {
      return {
        success: false,
        message: '绑定Cookie失败：无法获取通行证ID'
      };
    }
  }

  // 4. 提取各游戏 UID
  const { uids: gameUids, bh3Servers } = sessionRoles(roleResult.roles);

  // 5. 存储 cookie 数据
  const storeData: StoredCookieData = {
    sessionId: randomUUID(),
    ...(qrDevice ? { qrDevice } : {}),
    ck: cookieResult.ck,
    ltuid: finalLtuid,
    isV2: cookieResult.isV2,
    uids: gameUids,
    bh3Servers
  };

  await saveUserCookie(userId, storeData);

  // 6. 同步 UID 到用户绑定列表
  await syncAccountUids(userId, gameUids);

  return {
    success: true,
    message: '绑定Cookie成功',
    uids: gameUids
  };
};
