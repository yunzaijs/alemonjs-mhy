import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import { accountPage } from '../lib/response/mihoyo/cardReply.js';
import { newsText } from '../lib/img/views/MysNewsCard.js';
import { noteText } from '../lib/img/views/NoteOverview.js';
import { rulesByGame, bh2Command, planetCommand, nxxCommand } from '../lib/constants/mihoyo.js';
test('账号分页只操作当前页对应 UID，翻页命令可重新进入路由', () => {
  const ids = Array.from({ length: 12 }, (_, i) => String(100000000 + i));
  for (const [prefix, rule] of [
    ['/原神', rulesByGame.gs.showUid],
    ['/星铁', rulesByGame.sr.showUid],
    ['/绝区零', rulesByGame.zzz.showUid],
    ['/崩三', rulesByGame.bh3.showUid],
    ['/崩坏2', bh2Command],
    ['/星布', planetCommand]
  ]) {
    const all = [1, 2, 3].map(page => accountPage(prefix, ids, page));
    assert.deepEqual(
      all.flatMap(p => p.switches.map(b => b[1])),
      ids.slice(1).map(id => prefix + '切换uid ' + id)
    );
    for (const [, cmd] of all.flatMap(p => p.nav)) assert.match(cmd, rule);
  }
  assert.match('/未定账号 第2页', nxxCommand);
});
test('媒体不可用时保留零值、账号失败原因与资讯编号', () => {
  const result = noteText([
    { game: 'gs', note: { game: 'gs', current_resin: 0, max_resin: 200, finished_task_num: 0, total_task_num: 4 } },
    { game: 'sr', error: '未登录' }
  ]);
  assert.match(result, /0 \/ 200/);
  assert.match(result, /0 \/ 4/);
  assert.match(result, /星铁\n未登录/);
  assert.doesNotMatch(result, /undefined|NaN/);
  assert.equal(newsText({ mode: 'list', typeName: '公告', items: [{ subject: '维护' }, { subject: '更新' }] }), '公告 · 2 条\n1. 维护\n2. 更新');
});
test('检查业务回复的图片、按钮与回退参数', () => {
  const root = new URL('../src/response/mihoyo/', import.meta.url);
  let count = 0;
  for (const file of fs.readdirSync(root).filter(x => x.endsWith('.ts'))) {
    const src = ts.createSourceFile(file, fs.readFileSync(new URL(file, root), 'utf8'), ts.ScriptTarget.Latest, true);
    function visit(n) {
      if (ts.isCallExpression(n) && ['sendCard', 'libraryReply', 'sendRows'].includes(n.expression.getText(src))) {
        count++;
        const where = file + ':' + (src.getLineAndCharacterOfPosition(n.getStart()).line + 1);
        assert.ok(n.arguments.length >= 4, where);
        assert.ok(!["''", '""', 'undefined', 'null'].includes(n.arguments[3].getText(src)), where);
        assert.notEqual(n.arguments[2].getText(src), '[]', where);
      }
      ts.forEachChild(n, visit);
    }
    visit(src);
  }
  assert.ok(count > 100);
});

test('七个游戏解绑确认的返回入口均匹配对应账号路由', async () => {
  const { accountCommands, navigationGames } = await import('../lib/constants/gameDirectory.js');
  for (const { id } of navigationGames) {
    const rule = { bh2: bh2Command, hyg: planetCommand, nxx: nxxCommand }[id] ?? rulesByGame[id].showUid;
    assert.match(accountCommands[id], rule);
  }
});
