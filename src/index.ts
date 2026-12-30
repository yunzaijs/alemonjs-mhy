import { archiveDue } from './model/mihoyo/monthlyArchive';
import { remindersDue } from './model/mihoyo/subscriptions';
import { GAME_ICONS, UI_ICONS, SR_ICONS } from './assets/img/index';
import { mhyExpose } from './expose';
import router from './response/router';

// ─── 导出供其他插件使用的 API ────────────────────────

export const mihoyoGuideIcons = Object.freeze({
  gs: GAME_ICONS.gs,
  sr: GAME_ICONS.sr,
  hyg: GAME_ICONS.hyg,
  role: UI_ICONS.role,
  jade: SR_ICONS.jade,
  abyss: UI_ICONS.abyss,
  profile: UI_ICONS.stats,
  wiki: UI_ICONS.guide,
  community: UI_ICONS.team,
  settings: UI_ICONS.help
});
export { RecordFrame as MihoyoRecordFrame } from './img/views/RecordFrame';
export { characterEntry as mihoyoCharacterEntry } from './model/mihoyo/artworkIndex';
export { prepareIcons as prepareMihoyoIcons } from './model/mihoyo/artwork';
export { sendCard as sendMihoyoCard, sendPreview as sendMihoyoPreview } from './response/mihoyo/cardReply';
export { queryPlanet } from './model/mihoyo/planet';
export type { Planet } from './model/mihoyo/planet';
export { mhyExpose } from './expose';

// 类型
export type { BindCookieResult, StoredCookieData } from '@src/model/mihoyo/account';
export type { GameRoleInfo, MysApiResponse } from '@src/model/mihoyo/mysApi';
export type { QueryResult } from '@src/model/mihoyo/query';
export type { BbsSignResult, SignResult, SignRoleResult } from '@src/model/mihoyo/sign';
export type { BindStokenResult, QrCodeStatus, QrSession, StokenData } from '@src/model/mihoyo/stoken';
export type { AccountGame, RecordGame, MihoyoGame, MihoyoRegionProfile, MihoyoRegionType } from '@src/model/mihoyo/types';
export type { MihoyoContext } from '@src/model/mw.js';

// 游戏类型检测
export { resolveGame } from '@src/model/mw.js';

// 区服识别
export { resolveMihoyoRegion } from '@src/model/mihoyo/region';

// 账号 & Cookie
export { addUserUid, bindUserCookie, deleteUserCookie, getUserCookie, getUserMainUid, getUserUids, removeUserUid } from '@src/model/mihoyo/account';

// Stoken
export { bindStoken, buildStokenCookie, deleteUserStoken, getUserStoken, saveUserStoken } from '@src/model/mihoyo/stoken';

// 签到
export { performBbsSign, performGameSign, resolveSignGameKey } from '@src/model/mihoyo/sign';

// 统一查询
export { queryMihoyoApi } from '@src/model/mihoyo/query';
export { getGsGrowthInventory } from '@src/model/mihoyo/growthInventory';

// 底层 API
export { fetchGameRoles, fetchUserFullInfo, mysApiFetch } from '@src/model/mihoyo/mysApi';

// ─── 模块注册 ────────────────────────────────────────

let timer: ReturnType<typeof setInterval> | undefined;
let polling = false;

async function poll() {
  if (polling) return;
  polling = true;
  try {
    await Promise.allSettled([archiveDue(), remindersDue()]);
  } finally {
    polling = false;
  }
}
export default defineChildren({
  register() {
    return {
      responseRouter: router,
      expose: mhyExpose
    };
  },
  onDispose() {
    clearInterval(timer);
    timer = undefined;
  },
  onCreated() {
    timer ??= setInterval(() => void poll(), 60000).unref();
    logger.info('Mihoyo API Server Done');
  }
});
export { materials as genshinMaterialSchedule } from './model/mihoyo/companion';
export { refreshOwnCharacters } from './model/mihoyo/ownCharacters';
export { pokeChoice } from './model/mihoyo/preferences';
export { queryBlueprint } from './model/mihoyo/blueprint';

export * as mihoyoMaterials from './model/materials/materials';
export { default as handleMihoyoMaterials } from './response/mihoyo/materials';
