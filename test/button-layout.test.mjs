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
