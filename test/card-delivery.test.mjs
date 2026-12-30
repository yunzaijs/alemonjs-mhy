import assert from 'node:assert/strict';
import test from 'node:test';
import { getConfig, ResultCode } from 'alemonjs';
import { createTestApp } from './card-app.mjs';
import { sendCard } from '../lib/response/mihoyo/cardReply.js';
import { GROUP_AT_MESSAGE_CREATE, C2C_MESSAGE_CREATE } from '../node_modules/@alemonjs/qq-bot/lib/sends.js';

test('群聊和私聊图文键盘同条，明确拒绝组合时保留原图和指令', async t => {
  const app = createTestApp();
  t.after(async () => {
    await app.dispose();
    getConfig().dispose();
  });
  const requests = [];
  const upload = async () => ({ file_info: 'image' });
  const post = async (_, body) => {
    requests.push(body);
    return { id: 'ok' };
  };
  const client = { postRichMediaByGroup: upload, postRichMediaByUser: upload, groupOpenMessages: post, usersOpenMessages: post };
  let reject = false;
  app.actions.on('message.send', ({ payload }) => {
    const { format, replyId } = payload.params;
    const event = payload.event;
    assert.equal(replyId, event.MessageId);
    if (reject && format.some(part => part.type === 'BT.group')) {
      reject = false;
      return [{ code: ResultCode.Fail, media: { stage: 'prepare', reason: 'MESSAGE_COMBINATION_UNSUPPORTED' } }];
    }
    const route = event.name.startsWith('private.') ? C2C_MESSAGE_CREATE : GROUP_AT_MESSAGE_CREATE;
    return route(client, event, format, { replyId });
  });
  for (const factory of ['groupMessage', 'privateMessage']) {
    for (const denied of [false, true]) {
      reject = denied;
      const event = app.events[factory]({ platform: 'qq-bot', userId: 'u', groupId: 'g', botId: 'local' });
      const run = await app.runHandler(e => sendCard(e, Buffer.from('fixture'), [[['刷新', '/原神体力']]], { fallback: '备用', caption: '体力说明' }), event);
      assert.deepEqual(run.errors, []);
      assert.equal(requests.length, 1);
      const body = requests.pop();
      assert.equal(body.msg_type, 7);
      assert.equal(body.media.file_info, 'image');
      assert.equal(body.content, denied ? '体力说明\n/原神体力' : '体力说明');
      if (denied) assert.equal(body.keyboard, undefined);
      else assert.equal(body.keyboard.content.rows[0].buttons[0].action.data, '/原神体力');
    }
  }
});
