import test from 'node:test';
import assert from 'node:assert/strict';
import { buttonLayout } from '../lib/response/mihoyo/buttonLayout.js';

test('按钮分行保留指令、参数和顺序，按 Unicode 字符计算宽度', () => {
  const names = ['我的UID', '账号中心', '星穹铁道', '切换至 3', '上一页', '🌟收藏', '代理人列表', '7.3 详情'];
  for (let count = 0; count <= 25; count++) {
    const input = Array.from({ length: count }, (_, i) => [names[i % names.length], '/原神角色 第' + (i + 1) + '页']);
    const rows = buttonLayout([input.slice(0, 5), [], input.slice(5)]);
    assert.deepEqual(
      rows.flat().map(b => b[1]),
      input.map(b => b[1])
    );
    assert.ok(rows.length <= 5);
    for (const row of rows) {
      assert.ok(row.length > 0 && row.length <= 5);
      const widths = row.map(([name]) => Array.from(name).length);
      assert.ok(widths.every(n => n >= 1 && n <= 4));
      assert.ok(widths.reduce((a, b) => a + b, 0) <= 8);
    }
  }
  const menu = ['面板', '资料', '社区', '管理'].map(name => [name, '/喵喵' + name + '帮助']);
  assert.deepEqual(buttonLayout([menu]), [menu]);
});

test('连续六个双字按钮优先分成两行六字', () => {
  const menu = ['面板', '资料', '社区', '管理', '星布', '全部'].map(name => [name, '/' + name]);
  assert.deepEqual(buttonLayout([menu]), [menu.slice(0, 3), menu.slice(3)]);
});

test('同一目标只出现一次，压缩后仍可区分同名按钮', () => {
  const rows = buttonLayout([
    [
      ['刷新', '/刷新'],
      ['重试', '/刷新']
    ],
    [
      ['长名称角色甲', '/甲'],
      ['长名称角色乙', '/乙'],
      ['上一页', '/上一页'],
      ['下一页', '/下一页']
    ]
  ]);
  assert.deepEqual(
    rows.flat().map(x => x[1]),
    ['/刷新', '/甲', '/乙', '/上一页', '/下一页']
  );
  assert.equal(new Set(rows.flat().map(x => x[0])).size, 5);
  assert.ok(rows.flat()[1][0].endsWith('甲'));
  assert.ok(rows.flat()[2][0].endsWith('乙'));
});
test('聊天文本按语义换行，保留段落、指令参数、链接与长编号', async () => {
  const { replyText } = await import('../lib/model/replyText.js');
  const cmd = '/原神上期深渊12层 100000001';
  const url = 'https://www.miyoushe.com/ys/article/123456789?a=12&b=34';
  const plain = '请先确认游戏角色是否已绑定。绑定成功后回到当前会话重试，仍未获取角色时请检查展示设置。';
  const out = replyText([plain, '', cmd, '查看原文 ' + url, '编号 1234567890123456789012345678901234567890'].join('\r\n'));
  assert.ok(out.startsWith('请先确认游戏角色是否已绑定。\n'));
  assert.ok(out.includes('\n\n' + cmd + '\n'));
  assert.ok(out.includes(url));
  assert.ok(out.includes('1234567890123456789012345678901234567890'));
  assert.equal(replyText(out), out);
  const fields = ['原神', 'UID 100000001', '天赋等级 10/10/10', '元素充能效率 125.5%'];
  assert.equal(replyText(fields.join(' · ')), fields.join('\n'));
  assert.equal(replyText('操作完成。'), '操作完成。');
});

test('崩三帮助保留可辨认的挑战、装备与图鉴按钮', async () => {
  const { guides } = await import('../lib/constants/extraGuides.js');
  const groups = guides.bh3.groups.map(([, ...items]) => items.filter(([, , show]) => show !== false));
  const buttons = buttonLayout([
    ...groups,
    [
      ['游戏导航', '/米哈游帮助'],
      ['账号中心', '/米游社帮助']
    ]
  ]).flat();
  const labels = new Map(buttons.map(([name, cmd]) => [cmd, name]));
  assert.equal(labels.get('/崩三角色 人律'), '装备');
  assert.equal(labels.get('/崩三深渊'), '深渊');
  assert.equal(labels.get('/崩三角色图鉴 人律'), '图鉴');
  assert.ok(buttons.every(([name]) => name.length >= 2));
});

test('六张配图的按钮保持操作与目标编号，确认和取消不会被截断', () => {
  for (let active = 1; active <= 6; active++) {
    const items = Array.from({ length: 6 }, (_, i) => [...(active === i + 1 ? [] : ['使用 ' + (i + 1)]), '删除 ' + (i + 1)])
      .flat()
      .map(x => [x, '/' + x]);
    const rows = buttonLayout([
      [
        ['角色面板', '/面板'],
        ['面板帮助', '/帮助']
      ],
      items.slice(0, 3),
      items.slice(3, 6),
      items.slice(6, 9),
      items.slice(9)
    ]);
    for (const [label, cmd] of rows.flat().slice(2)) assert.equal(label, (cmd.includes('删除') ? '删' : '用') + cmd.at(-1));
  }
  assert.deepEqual(
    buttonLayout([
      [
        ['确认恢复', '/确认'],
        ['取消', '/取消']
      ]
    ])
      .flat()
      .map(x => x[0]),
    ['确认恢复', '取消']
  );
});

test('账号切换短标签保留两位编号和对应 UID', () => {
  assert.deepEqual(
    buttonLayout([
      [
        ['切换2', '/原神切换uid 100000002'],
        ['切换10', '/原神切换uid 100000010']
      ]
    ]),
    [
      [
        ['切2', '/原神切换uid 100000002'],
        ['切10', '/原神切换uid 100000010']
      ]
    ]
  );
});
