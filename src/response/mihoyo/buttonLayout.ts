import type { CardButton } from './cardReply';

const shortNames = new Map(
  Object.entries({
    查看缓存: '缓存',
    社区帮助: '社区',
    账号帮助: '账号',
    资料帮助: '资料',
    查看备份: '备份',
    查看变化: '变化',
    备份配装: '配装',
    舰长面板: '面板',
    体力便笺: '体力',
    角色装备: '装备',
    量子奇点: '量子',
    记忆战场: '战场',
    往世乐土: '乐土',
    乐土攻略: '攻略',
    角色图鉴: '图鉴',
    伤害估算: '伤害',
    我的角色: '角色',
    星穹铁道: '星铁',
    崩坏3: '崩三',
    崩坏学园2: '崩二',
    米游社原文: '原文',
    游戏签到: '签到',
    登录教程: '登录',
    充值教程: '充值',
    游戏公告: '公告',
    官方资讯: '资讯',
    活动速览: '活动',
    首条公告: '公告1',
    首条资讯: '资讯1',
    首条活动: '活动1',
    律师面板: '面板',
    账号列表: '列表',
    角色状态: '状态',
    未定事件簿: '未定',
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

  const numbered = /^(使用|删除|绑定|切换|选择|第)(\d+)(?:页)?$/.exec(text);

  if (numbered && numbered[2].length <= 3) {
    const verb: Record<string, string> = { 使用: '用', 删除: '删', 绑定: '绑', 切换: '切', 选择: '选', 第: '第' };

    return numbered[1] === '第' ? numbered[2] + '页' : verb[numbered[1]] + numbered[2];
  }

  return (
    Array.from(shortNames.get(text) ?? text)
      .slice(0, 4)
      .join('') || '查看'
  );
}

// 按原顺序分行。每行以六字为目标，最多八字，始终保留完整的指令和参数。
export function buttonLayout(actions: CardButton[][]): CardButton[][] {
  const ends = new Set<number>();
  const originals = new Map<string, string>();
  const items: CardButton[] = [];

  for (const row of actions) {
    for (const [label, data] of row) {
      if (!data.trim() || items.some(item => item[1] === data)) continue;
      originals.set(data, label.trim());
      items.push([compact(label), data]);
    }
    ends.add(items.length);
  }
  if (items.length > 25) throw new RangeError('按钮超过 25 个，请分页发送');
  const size = items.map(([label]) => Array.from(label).length);
  const floor = items.map(([label], i) => (/^(确认|取消)|\d|^(?:上|下)(?:一)?(?:页|篇|期)$/.test(label) ? size[i] : 1));
  // 同时考虑 QQ 的五行限制。只有保留全名无法排下时才缩短标签。
  const best = Array.from({ length: 6 }, () => Array<number>(items.length + 1).fill(Infinity));
  const next = Array.from({ length: 6 }, () => Array<number>(items.length));

  for (let left = 0; left <= 5; left++) best[left][items.length] = 0;
  for (let left = 1; left <= 5; left++) {
    for (let i = items.length - 1; i >= 0; i--) {
      let width = 0;

      for (let j = i; j < Math.min(i + 5, items.length); j++) {
        width += size[j];
        const protectedWidth = floor.slice(i, j + 1).reduce((a, b) => a + b, 0);
        const cost =
          Math.max(0, protectedWidth - 8) * 10000 +
          best[left - 1][j + 1] +
          (6 - Math.min(width, 8)) ** 2 +
          Math.max(0, width - 8) * 200 +
          (ends.has(j + 1) ? 0 : 4);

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

    while (lengths.reduce((a, b) => a + b, 0) > 8) {
      const room = lengths.map((n, k) => n - floor[i + k]);
      const candidates = Math.max(...room) > 0 ? room : lengths;

      lengths[candidates.indexOf(Math.max(...candidates))]--;
    }
    rows.push(items.slice(i, end).map(([label, data], j) => [Array.from(label).slice(0, lengths[j]).join(''), data]));
    i = end;
  }

  // 长角色名、相同前缀和压缩后的标签必须仍能指向不同操作。
  const used = new Set<string>();

  const suffixes = Array.from('①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳㉑㉒㉓㉔㉕');
  const labels = rows.flat().map(([label]) => label);

  for (const row of rows) {
    for (const [i, [label, data]] of row.entries()) {
      let text = label;
      const chars = Array.from(label);

      const prefix = chars.slice(0, -1).join('');
      const original = Array.from(originals.get(data)!);

      if (labels.indexOf(label) !== labels.lastIndexOf(label) && original.length > chars.length) {
        text = prefix + original[original.length - 1];
      }
      for (let n = 1; used.has(text); n++) {
        text = prefix + suffixes[n];
      }
      used.add(text);
      row[i] = [text, data];
    }
  }

  return rows;
}
