import type { CardButton } from './cardReply';

const shortNames = new Map(
  Object.entries({
    星穹铁道: '星铁',
    崩坏学园2: '崩坏2',
    星布谷地: '星布',
    我的UID: 'UID',
    设为当前角色: '设为当前',
    代理人列表: '列表',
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

// 按原顺序分行。优先保持业务分组，其次接近八字，始终保留完整的指令和参数。
export function buttonLayout(actions: CardButton[][]): CardButton[][] {
  const ends = new Set<number>();
  const items: CardButton[] = [];

  for (const row of actions) {
    for (const [label, data] of row) items.push([compact(label), data]);
    ends.add(items.length);
  }
  if (items.length > 25) throw new RangeError('按钮超过 25 个，请分页发送');
  const size = items.map(([label]) => Array.from(label).length);
  const best = Array<number>(items.length + 1).fill(Infinity);
  const next = Array<number>(items.length);

  best[items.length] = 0;
  for (let i = items.length - 1; i >= 0; i--) {
    let width = 0;

    for (let j = i; j < Math.min(i + 5, items.length); j++) {
      width += size[j];
      if (width > 10) break;
      const cost = best[j + 1] + (8 - width) ** 2 + (ends.has(j + 1) ? 0 : 5);

      if (cost < best[i]) {
        best[i] = cost;
        next[i] = j + 1;
      }
    }
  }
  const rows: CardButton[][] = [];

  for (let i = 0; i < items.length; i = next[i]) rows.push(items.slice(i, next[i]));
  if (rows.length <= 5) return rows;
  // 极密集菜单按每行最多五项均分，优先缩短最长的标签。
  const dense: CardButton[][] = [];

  for (let i = 0; i < items.length;) {
    const count = Math.ceil((items.length - i) / (5 - dense.length));
    const row = items.slice(i, i + count);
    const lengths = size.slice(i, i + count);

    while (lengths.reduce((a, b) => a + b, 0) > 10) lengths[lengths.indexOf(Math.max(...lengths))]--;
    dense.push(row.map(([label, data], j) => [Array.from(label).slice(0, lengths[j]).join(''), data]));
    i += count;
  }

  return dense;
}
