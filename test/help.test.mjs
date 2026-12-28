import { closeRenderer } from './close-renderer.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { createResult, ResultCode } from 'alemonjs';
import { readFileSync } from 'node:fs';
import { assertCardRoute, assertExternalRoute } from './card-routes.mjs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createTestApp, createTestEvents } from 'alemonjs/testing';
import { picture, renderComponentIsHtmlToBuffer } from 'jsxp';
import plugin from '../lib/index.js';
import Help from '../lib/img/views/MihoyoHelp.js';
import CookieHelp from '../lib/img/views/CkHelpCard.js';
import { ServiceGuide } from '../lib/img/views/ServiceHelp.js';

const pages = [
  ['/米哈游帮助', Help, { data: { game: 'hub' } }],
  ['/原神帮助', Help, { data: { game: 'gs' } }],
  ['/原神完整帮助', Help, { data: { game: 'gs', full: true } }],
  ['/星铁帮助', Help, { data: { game: 'sr' } }],
  ['/绝区零帮助', Help, { data: { game: 'zzz' } }],
  ['/星布帮助', Help, { data: { game: 'hyg' } }],
  ['/崩三帮助', Help, { data: { game: 'bh3' } }],
  ['/崩坏2帮助', Help, { data: { game: 'bh2' } }],
  ['/因缘精灵帮助', Help, { data: { game: 'hna' } }],
  ['/米游社帮助', Help, { data: { game: 'mhy' } }],
  ['/米游社ck帮助', CookieHelp, {}],
  ['/米游社充值记录帮助', ServiceGuide, { kind: 'pay' }]
];

const { handleFrameworkAction } = await import(new URL('./framework-actions.js', import.meta.resolve('@alemonjs/qq-bot')));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

function exampleCommand(entry) {
  return entry
    .trim()
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replace(/ (?:<UID>|UID)$/, ' 100000001')
    .replace('<序号>', '2')
    .replace('<CDK>', 'DEMO123')
    .replace('编号或名称', '1');
}
test('文档中的指令与实际注册路由一致，Miao 专属入口不被 Mhy 拦截', () => {
  const external = new Set(['/星布喵喵帮助', '/原神面板', '/星铁面板', '/喵喵帮助']);
  for (const command of [...external, '/原神刷圣遗物', '/原神成就标记', '/原神生日查询 胡桃', '/原神材料反查 摩拉', '/星铁敌人图鉴', '/星铁抽卡记录'])
    assertExternalRoute(command);
  for (const file of ['README_COMMAND.md', 'README.md']) {
    const source = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    const commands = new Set(Array.from(source.matchAll(/\x60(\/[^\x60\n]+)\x60/g), m => exampleCommand(m[1])));
    assert.ok(commands.size > 0, file + ' 没有读到指令');
    for (const command of commands) if (!external.has(command)) assertCardRoute(command, file);
  }
});

test('帮助图展示的指令示例能唯一匹配已注册路由', () => {
  for (const [page, component, props] of pages) {
    const markup = renderToStaticMarkup(createElement(component, props));
    const entries = [...markup.matchAll(/>(\/[^\s<][^<]*)</g)];
    assert.ok(entries.length > 0, page + ' 未找到指令');
    for (const [, entry] of entries) {
      const command = exampleCommand(entry);
      assertCardRoute(command, page);
    }
  }
});
test('插件入口在群聊和私聊中返回对应的帮助图', async t => {
  const app = createTestApp({ timeoutMs: 20000 });
  const events = createTestEvents();
  const hashes = new Set();
  const renderer = await picture();
  try {
    assert.ok(renderer, '需要可用的 Chrome 或 Chromium');
    await app.mount(plugin, {}, 'alemonjs-mhy');
    const uploads = [];
    const requests = [];
    app.actions.on('media.resource.upload', ({ payload }) => {
      const { source, usage } = payload.params;
      uploads.push({ usage, hash: digest(Buffer.from(source.data, 'base64')), scope: payload.target.scope });
      return [createResult(ResultCode.Ok, 'fixture', { reference: 'fixture-image' })];
    });
    const collect = async (target, body) => {
      requests.push({ target, body });
      return { id: 'fixture-reply' };
    };
    for (const [text, component, props] of pages) {
      const expected = await renderComponentIsHtmlToBuffer(component, props);
      assert.ok(Buffer.isBuffer(expected), text);
      assert.equal(expected.subarray(1, 4).toString(), 'PNG');
      const hash = digest(expected);
      assert.ok(!hashes.has(hash), text + ' 与其他帮助页重复');
      hashes.add(hash);
      for (const mode of ['groupMessage', 'privateMessage']) {
        await t.test(mode + ' ' + text, async () => {
          // 同一用户连续发送指令时，越过框架默认的 1 秒限流窗口。
          await app.clock.advance(1100);
          const result = await app.dispatch(events[mode]({ text }));
          assert.deepEqual(result.errors, []);
          assert.equal(result.messages.length, 1);
          const nodes = result.messages[0].nodes;
          assert.deepEqual(
            nodes.map(node => node.type),
            ['Image', 'BT.group']
          );
          const groups = nodes[1].value;
          assert.ok(groups.length > 0 && groups.length <= 5);
          const commands = [];
          for (const row of groups) {
            assert.ok(row.value.length > 0 && row.value.length <= 5);
            for (const { options } of row.value) {
              if (options.type === 'link') {
                assert.equal(options.data, 'https://b23.tv/K5qfLad');
                continue;
              }
              assert.equal(options.type, 'command');
              assert.equal(options.autoEnter, true);
              assertCardRoute(options.data, text);
              commands.push(options.data);
            }
          }
          if (text === '/米哈游帮助')
            assert.deepEqual(commands.slice(0, 9), [
              '/原神帮助',
              '/星铁帮助',
              '/绝区零帮助',
              '/崩三帮助',
              '/崩坏2帮助',
              '/星布帮助',
              '/米游社帮助',
              '/米游社ck帮助',
              '/米游社充值记录帮助'
            ]);
          else assert.ok(commands.includes('/米哈游帮助'));
          if (text === '/米游社帮助' || text === '/米哈游帮助')
            for (const c of ['/原神帮助', '/星铁帮助', '/绝区零帮助', '/星布帮助', '/崩三帮助', '/崩坏2帮助', '/因缘精灵帮助'])
              assert.ok(commands.includes(c), c);
          if (mode === 'groupMessage') assert.ok(!commands.some(cmd => /扫码登录|充值记录$|检查ck/.test(cmd)));
          const images = result.messages[0].nodes.filter(node => node.type === 'Image');
          assert.equal(images.length, 1);
          assert.ok(images[0].value.startsWith('base64://'));
          const actual = Buffer.from(images[0].value.slice('base64://'.length), 'base64');
          assert.equal(digest(actual), hash);

          // 使用已安装的 QQ 适配器组装出站请求，仅替换上传和 HTTP 传输。
          await app.clock.advance(1100);
          const qq = await app.dispatch(events[mode]({ text, platform: 'qq-bot' }));
          assert.deepEqual(qq.errors, []);
          const scope = mode === 'groupMessage' ? 'group' : 'c2c';
          assert.deepEqual(uploads.splice(0), [{ usage: 'message', hash, scope }]);
          const sends = qq.actions.filter(a => a.name === 'message.send');
          assert.equal(sends.length, 1);
          const request = sends[0].request;
          await handleFrameworkAction({ groupOpenMessages: collect, usersOpenMessages: collect }, request, 'test-bot');
          assert.equal(requests.length, 1);
          const { body } = requests.shift();
          assert.ok(body.msg_id);
          assert.equal(body.msg_type, 7);
          assert.equal(body.media.file_info, 'fixture-image');
          assert.equal(body.markdown, undefined);
          assert.deepEqual(
            body.keyboard.content.rows.map(row => row.buttons.map(b => b.action.data)),
            groups.map(row => row.value.map(b => b.options.data))
          );
        });
      }
    }
    await t.test('QQ 图片上传失败保留文字和原生按钮', async () => {
      app.actions.on('media.resource.upload', () => [createResult(ResultCode.Fail, 'fixture', null)]);
      await app.clock.advance(1100);
      const qq = await app.dispatch(events.groupMessage({ text: '/米哈游帮助', platform: 'qq-bot' }));
      const sends = qq.actions.filter(a => a.name === 'message.send');
      assert.equal(sends.length, 1);
      await handleFrameworkAction({ groupOpenMessages: collect }, sends[0].request, 'test-bot');
      const { body } = requests.shift();
      assert.equal(body.msg_type, 0);
      assert.match(body.content, /原神帮助/);
      assert.ok(body.keyboard.content.rows.length);
      assert.equal(body.markdown, undefined);
    });
  } finally {
    await app.dispose();
    await closeRenderer(renderer);
  }
});
