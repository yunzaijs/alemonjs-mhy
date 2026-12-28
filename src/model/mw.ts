import { gameCommand, gameNames } from '@src/constants/mihoyo';
import type { RecordGame } from '@src/model/mihoyo/types';

// ─── 游戏类型检测 ────────────────────────────────────

const bh3 = new RegExp('^' + gameNames.bh3, 'i');
const sr = new RegExp('^' + gameNames.sr + '$', 'i');
const zzz = new RegExp('^' + gameNames.zzz + '$', 'i');

export const resolveGame = (text: string): RecordGame => {
  const name = gameCommand.exec(text)?.[1] ?? text;

  return bh3.test(name) ? 'bh3' : sr.test(name) ? 'sr' : zzz.test(name) ? 'zzz' : 'gs';
};

// ─── Mihoyo 挂载数据（纯可序列化对象） ──────────────

export interface MihoyoContext {
  /** 当前消息推断的游戏类型 */
  game: RecordGame;
  /** 是否原神 */
  isGs: boolean;
  /** 是否星穹铁道 */
  isSr: boolean;
  /** 是否绝区零 */
  isZzz: boolean;
  /** 是否崩坏3 */
  isBh3?: boolean;
}
