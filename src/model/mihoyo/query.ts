import { recordFailure } from './preferences';
/**
 * 通用查询服务
 * 根据用户 ID 获取 Cookie + UID，发起米游社 API 请求
 */
import { renewSession } from './sessionMaintenance';
import { mihoyoConstants } from '@src/constants/mihoyo';
import { expiredLogin, getUserCookie, getUserMainUid, getUserUids } from './account';
import { type MysApiResponse, mysApiFetch } from './mysApi';
import type { RecordGame } from './types';

export interface QueryResult {
  fetchedAt?: number;
  success: boolean;
  message: string;
  data?: any;
  uid?: string;
  api?: string;
}

const RETCODE_MESSAGES: Record<number, string> = {
  [-51]: '未找到该 UID 的角色，请检查区服或重新扫码登录',
  [-1]: '请求异常，请稍后重试',
  [-100]: 'Cookie已失效，请重新绑定',
  [-10001]: 'Cookie已失效，请重新绑定',
  [10001]: '绑定的Cookie已过期',
  [10101]: '查询已达今日上限',
  [10102]: '米游社数据未公开，请前往米游社开启数据展示',
  [10103]: 'Cookie无效，请重新绑定',
  [10104]: '暂无该角色数据，请前往米游社开启数据展示',
  [1034]: '遇到验证码，请稍后再试或前往米游社App完成验证',
  [10035]: '遇到验证码，请稍后再试或前往米游社App完成验证',
  [5003]: '接口数据异常，请稍后重试',
  [10041]: '米游社账号异常，暂时无法查询',
  [12118]: '请先前往米游社开启数据展示'
};

const formatRetcode = (res: MysApiResponse): string => {
  const known = RETCODE_MESSAGES[res.retcode];

  if (known) {
    return `${known} (retcode:${res.retcode})`;
  }

  return `接口返回错误 [${res.retcode}] ${res.message}`;
};

/**
 * 执行米游社查询
 */
const execute = async (params: {
  userId: string;
  game: RecordGame;
  api: string;
  query?: Record<string, string | number | boolean>;
  body?: Record<string, unknown>;
  cached?: boolean;
  refresh?: boolean;
  bh3Uid?: string;
  noteUid?: string;
}): Promise<QueryResult> => {
  const { userId, game, api, query, body, cached } = params;

  // 1. 获取 Cookie
  const cookieData = await getUserCookie(userId);

  if (!cookieData) {
    return {
      success: false,
      message: '尚未绑定 Cookie，请私聊发送 /米游社扫码登录。'
    };
  }

  // 2. 获取 UID
  const requested = game === 'bh3' ? params.bh3Uid : undefined;

  if (requested && (!cookieData.uids?.bh3?.includes(requested) || !(await getUserUids(userId, 'bh3')).includes(requested)))
    return { success: false, message: '只能查询本次登录且已绑定的崩坏3角色，请查看 /崩三uid。' };
  const noteUid = api === 'dailyNote' ? params.noteUid : undefined;

  if (noteUid && (!cookieData.uids[game]?.includes(noteUid) || !(await getUserUids(userId, game)).includes(noteUid)))
    return { success: false, message: '仅可读取当前登录的绑定角色。' };
  const uid = noteUid ?? requested ?? (await getUserMainUid(userId, game));

  if (!uid) {
    return {
      success: false,
      message: `尚未绑定${mihoyoConstants.games[game].name}UID`
    };
  }

  // 3. 请求 API
  const request = {
    uid,
    cookie: cookieData.ck,
    userId,
    sessionId: cookieData.sessionId,
    api,
    game,
    query: game === 'bh3' && cookieData.bh3Servers?.[uid] ? { ...query, server: cookieData.bh3Servers[uid] } : query,
    body,
    refresh: params.refresh,
    cached: cached ?? true
  };
  let res = await mysApiFetch(request);

  if (expiredLogin(res?.retcode)) {
    const renewed = await renewSession(userId, cookieData);

    if (!renewed) return { success: false, uid, message: '登录已失效，请私聊发送 /米游社扫码登录。' };
    if (!renewed.uids[game]?.includes(uid) || (!noteUid && !requested && (await getUserMainUid(userId, game)) !== uid))
      return { success: false, message: '当前角色已变化，请私聊发送 /米哈游状态。' };
    res = await mysApiFetch({ ...request, cookie: renewed.ck, sessionId: renewed.sessionId, cached: false });
    if (expiredLogin(res?.retcode)) return { success: false, uid, message: '登录仍不可用，请私聊发送 /米游社扫码登录。' };
  }

  if (!res) {
    return {
      success: false,
      message: '请求米游社接口失败，请稍后重试',
      uid
    };
  }

  if (res.retcode !== 0) {
    return {
      success: false,
      message: formatRetcode(res),
      uid
    };
  }

  return {
    success: true,
    message: 'ok',
    data: res.data,
    uid,
    ...(res.fetchedAt ? { fetchedAt: res.fetchedAt } : {}),
    api: res.api
  };
};

export async function queryMihoyoApi(params: Parameters<typeof execute>[0]) {
  const result = await execute(params);

  if (!result.success && result.uid) await recordFailure(/登录已失效|登录仍不可用/.test(result.message)).catch(() => undefined);

  return result;
}
