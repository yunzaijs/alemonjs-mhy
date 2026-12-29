import type { NxxMetric } from './nxx';

export function recordSection(command: string, record: { items: NxxMetric[]; notice?: string }) {
  if (command !== '体力' && command !== '思绪') return record;

  const stamina = command === '体力';
  const pattern = stamina ? /^(?:当前|剩余)?体力(?:值|上限|恢复时间|回满时间)?$/u : /思绪/u;
  const items = record.items.filter(([name]) => pattern.test(name.replace(/\s/g, '')));

  return {
    section: stamina ? '体力 · 战绩卡' : '思绪 · 战绩卡',
    items,
    notice:
      record.notice ??
      (items.length
        ? stamina
          ? '战绩卡数据可能有延迟，当前体力以游戏内为准。'
          : '仅展示战绩卡统计，完整收藏请在游戏内查看。'
        : '米游社战绩卡未提供' + command + '数据，请在游戏内查看。')
  };
}
