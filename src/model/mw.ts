import { gameCommand, gameNames } from '@src/constants/mihoyo';
import type { MihoyoGame } from '@src/model/mihoyo/types';

// ─── 游戏类型检测 ────────────────────────────────────

const sr = new RegExp('^' + gameNames.sr + '$', 'i');
const zzz = new RegExp('^' + gameNames.zzz + '$', 'i');

export const resolveGame = (text: string): MihoyoGame => {
  const name = gameCommand.exec(text)?.[1] ?? text;

  return sr.test(name) ? 'sr' : zzz.test(name) ? 'zzz' : 'gs';
};

// ─── Mihoyo 挂载数据（纯可序列化对象） ──────────────

export interface MihoyoContext {
  /** 当前消息推断的游戏类型 */
  game: MihoyoGame;
  /** 是否原神 */
  isGs: boolean;
  /** 是否星穹铁道 */
  isSr: boolean;
  /** 是否绝区零 */
  isZzz: boolean;
}
