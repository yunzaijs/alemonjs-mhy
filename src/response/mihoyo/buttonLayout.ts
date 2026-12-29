import type { CardButton } from './cardReply';

const shortNames = new Map(
  Object.entries({
    星穹铁道: '星铁',
    崩坏3: '崩三',
    崩坏学园2: '崩二',
    星布谷地: '星布',
    我的UID: 'UID',
    设为当前角色: '设为当前',
    代理人列表: '列表',
    角色列表: '列表',
    幻想真境剧诗: '剧诗',
    账号中心: '账号',
    游戏导航: '导航',
    完整帮助: '更多',
    树脂便笺: '树脂',
    角色总览: '角色',
    今日素材: '素材',
    幽境危战: '幽境',
    原石收支: '原石',
    忘却之庭: '忘却',
    虚构叙事: '虚构',
    开拓档案: '档案',
    星琼收支: '星琼'
  })
);

function compact(label: string) {
  const text = label
    .replace(/\s+/gu, '')
    .replace(/^(\d+\.\d+)详情$/, '$1')
    .replace(/^切换至(\d+)$/, '切换$1');

  return (
    Array.from(shortNames.get(text) ?? text)
      .slice(0, 4)
      .join('') || '查看'
  );
}

// 按原顺序分行。每行以六字为目标，最多八字，始终保留完整的指令和参数。
export function buttonLayout(actions: CardButton[][]): CardButton[][] {
  const ends = new Set<number>();
  const items: CardButton[] = [];

  for (const row of actions) {
    for (const [label, data] of row) items.push([compact(label), data]);
    ends.add(items.length);
  }
  if (items.length > 25) throw new RangeError('按钮超过 25 个，请分页发送');
  const size = items.map(([label]) => Array.from(label).length);
  // 同时考虑 QQ 的五行限制。只有保留全名无法排下时才缩短标签。
  const best = Array.from({ length: 6 }, () => Array<number>(items.length + 1).fill(Infinity));
  const next = Array.from({ length: 6 }, () => Array<number>(items.length));

  for (let left = 0; left <= 5; left++) best[left][items.length] = 0;
  for (let left = 1; left <= 5; left++) {
    for (let i = items.length - 1; i >= 0; i--) {
      let width = 0;

      for (let j = i; j < Math.min(i + 5, items.length); j++) {
        width += size[j];
        const cost = best[left - 1][j + 1] + (6 - Math.min(width, 8)) ** 2 + Math.max(0, width - 8) * 200 + (ends.has(j + 1) ? 0 : 2);

        if (cost < best[left][i]) {
          best[left][i] = cost;
          next[left][i] = j + 1;
        }
      }
    }
  }
  const rows: CardButton[][] = [];

  for (let i = 0; i < items.length;) {
    const end = next[5 - rows.length][i];
    const lengths = size.slice(i, end);

    while (lengths.reduce((a, b) => a + b, 0) > 8) lengths[lengths.indexOf(Math.max(...lengths))]--;
    rows.push(items.slice(i, end).map(([label, data], j) => [Array.from(label).slice(0, lengths[j]).join(''), data]));
    i = end;
  }

  return rows;
}
