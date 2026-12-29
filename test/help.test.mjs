import { createResult, ResultCode } from 'alemonjs';
import { closeRenderer } from './close-renderer.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { assertCardRoute, assertExternalRoute } from './card-routes.mjs';
import { pages, documentedCommands, helpExamples, miaoReferences } from './help-examples.mjs';
import { createTestEvents } from 'alemonjs/testing';
import { createTestApp, connectQQ } from './card-app.mjs';
import { picture, renderComponentIsHtmlToBuffer } from 'jsxp';
import plugin from '../lib/index.js';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

test('文档中的指令与实际注册路由一致，Miao 专属入口不被 Mhy 拦截', () => {
  for (const command of [...miaoReferences, '/原神刷圣遗物', '/原神成就标记', '/原神生日查询 胡桃', '/原神材料反查 摩拉', '/星铁敌人图鉴', '/星铁抽卡记录'])
    assertExternalRoute(command);
  for (const file of ['README_COMMAND.md', 'README.md']) {
    const commands = documentedCommands(new URL('../' + file, import.meta.url));
    assert.ok(commands.size > 0, file + ' 没有读到指令');
    for (const command of commands) if (!miaoReferences.has(command)) assertCardRoute(command, file);
  }
});

test('帮助图展示的指令示例能唯一匹配已注册路由', () => {
  for (const { page, commands } of helpExamples()) {
    assert.ok(commands.length > 0, page + ' 未找到指令');
    for (const command of commands) assertCardRoute(command, page);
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
    let fail = false;
    let timeout = false;
    await connectQQ(
      app,
      async (_, body) => {
        uploads.push(digest(Buffer.from(body.file_data, 'base64')));
        return fail ? {} : { file_info: 'fixture-image' };
      },
      async (_, body) => {
        requests.push(body);
        if (timeout) throw new Error('ETIMEDOUT');
        return { id: 'fixture-reply' };
      }
    );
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
          assert.deepEqual(uploads.splice(0), [hash]);
          const sends = qq.actions.filter(a => a.name === 'message.send');
          assert.equal(sends.length, 1);
          assert.deepEqual(
            sends[0].request.payload.params.format.map(item => item.type),
            ['Image', 'BT.group']
          );
          assert.equal(requests.length, 1);
          const body = requests.shift();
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
      fail = true;
      await app.clock.advance(1100);
      const qq = await app.dispatch(events.groupMessage({ text: '/米哈游帮助', platform: 'qq-bot' }));
      assert.deepEqual(qq.errors, []);
      assert.equal(requests.length, 1);
      const body = requests.shift();
      assert.equal(body.msg_type, 0);
      assert.match(body.content, /原神帮助/);
      assert.ok(body.keyboard.content.rows.length);
      assert.equal(body.markdown, undefined);
    });
    await t.test('QQ 发送超时不重发，不转换为 Markdown', async () => {
      fail = false;
      timeout = true;
      await app.clock.advance(1100);
      const qq = await app.dispatch(events.groupMessage({ text: '/米哈游帮助', platform: 'qq-bot' }));
      assert.deepEqual(qq.errors, []);
      assert.deepEqual(
        requests.splice(0).map(body => body.msg_type),
        [7]
      );
      timeout = false;
    });
    await t.test('QQ 明确拒绝图片键盘时自动转换为 Markdown 图片并保留按钮', async () => {
      const attempts = [];
      app.actions.on('media.resource.capabilities', () => [
        createResult(ResultCode.Ok, 'fixture', {
          combinations: { image: { buttonGroup: !attempts.length }, markdown: { buttonGroup: true } },
          usages: { message: { available: true, upload: true }, markdown: { available: true, upload: true, scope: 'bot', compatibleWith: ['message'] } }
        })
      ]);
      app.actions.on('media.resource.resolve', ({ payload }) => {
        assert.equal(payload.params.usage, 'markdown');
        return [
          createResult(ResultCode.Ok, 'fixture', {
            kind: 'media-resource',
            type: 'image',
            id: 'fixture-md',
            reference: 'https://example.invalid/help.png',
            usage: 'markdown',
            owner: { platform: 'qq-bot', botId: payload.target.BotId ?? payload.BotId ?? 'test-bot' }
          })
        ];
      });
      app.actions.on('message.send', ({ payload }) => {
        const nodes = payload.params.format;
        attempts.push(nodes.map(node => node.type));
        if (nodes[0].type === 'Image')
          return [
            {
              ...createResult(ResultCode.Fail, 'fixture', null),
              media: { stage: 'send', reason: 'MESSAGE_COMBINATION_UNSUPPORTED', rejectedBeforeDelivery: true, resources: [] }
            }
          ];
        return [createResult(ResultCode.Ok, 'fixture', { id: 'fixture' })];
      });
      await app.clock.advance(1100);
      const qq = await app.dispatch(events.privateMessage({ text: '/米哈游帮助', platform: 'qq-bot' }));
      assert.deepEqual(qq.errors, []);
      assert.deepEqual(attempts, [
        ['Image', 'BT.group'],
        ['Markdown', 'BT.group']
      ]);
      assert.equal(qq.actions.filter(a => a.name === 'media.resource.resolve').length, 1);
      const [original, converted] = qq.actions.filter(a => a.name === 'message.send').map(a => a.request.payload.params.format);
      assert.deepEqual(converted[1], original[1]);
      assert.ok(converted[0].value.some(node => node.type === 'MD.image'));
    });
  } finally {
    await app.dispose();
    await closeRenderer(renderer);
  }
});
