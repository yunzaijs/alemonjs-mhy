import { createTestApp as createApp } from 'alemonjs/testing';
import { createResult, ResultCode } from 'alemonjs';

// alemonjs 2.1.140 会在发送按钮前查询目标平台的组合能力。
export function createTestApp(options) {
  const app = createApp(options);

  app.actions.on('media.resource.capabilities', () => [
    createResult(ResultCode.Ok, 'fixture', {
      combinations: {
        text: { buttonGroup: true },
        image: { buttonGroup: true, markdown: false },
        markdown: { buttonGroup: true },
        buttonGroup: { maxRows: 5, maxColumns: 5 }
      },
      usages: { message: { available: true, upload: true, scope: 'conversation' } }
    })
  ]);

  return app;
}

// 走安装版适配器并把回执传回插件，只替换 QQ 的上传和发消息接口。
export async function connectQQ(app, upload, send) {
  const { handleFrameworkAction } = await import(new URL('./framework-actions.js', import.meta.resolve('@alemonjs/qq-bot')));
  const client = { postRichMediaByGroup: upload, postRichMediaByUser: upload, groupOpenMessages: send, usersOpenMessages: send };

  app.actions.on('message.send', request => {
    if (request.payload.event.Platform !== 'qq-bot') return [createResult(ResultCode.Ok, 'fixture', { id: 'fixture' })];

    return handleFrameworkAction(client, request, 'test-bot');
  });
}
