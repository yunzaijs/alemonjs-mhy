import { sendCard, type CardEvent, type CardButton } from './cardReply';
export function accountReply(event: CardEvent, content: string, image: Buffer | boolean = false, connected = false) {
  const privateChat = event.name === 'private.message.create';
  const actions: CardButton[][] =
    privateChat && connected
      ? [
          [
            ['账号状态', '/米哈游状态'],
            ['便笺', '/米哈游便签'],
            ['账号中心', '/米游社帮助']
          ],
          [['重新登录', '/米游社扫码登录']]
        ]
      : privateChat
        ? [
            [
              ['扫码登录', '/米游社扫码登录'],
              ['账号状态', '/米哈游状态'],
              ['账号中心', '/米游社帮助']
            ]
          ]
        : [
            [
              ['登录教程', '/米游社ck帮助'],
              ['账号中心', '/米游社帮助']
            ]
          ];

  return sendCard(
    event,
    privateChat && image,
    actions,
    privateChat ? content : '账号凭据仅限私聊管理。请勿在群内发送登录凭据。\n请私聊机器人发送\n/米游社帮助'
  );
}
