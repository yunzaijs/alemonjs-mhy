import { sendCard, type CardEvent, type CardButton } from './cardReply';
export function accountReply(event: CardEvent, content: string) {
  const privateChat = event.name === 'private.message.create';
  const actions: CardButton[][] = privateChat
    ? [
        [
          ['扫码登录', '/米游社扫码登录'],
          ['检查登录', '/米游社检查ck'],
          ['账号中心', '/米游社帮助']
        ]
      ]
    : [
        [
          ['登录教程', '/米游社ck帮助'],
          ['账号中心', '/米游社帮助']
        ]
      ];

  return sendCard(event, false, actions, privateChat ? content : '账号凭据仅限私聊管理。请私聊机器人发送 /米游社帮助，勿在群内发送登录凭据。');
}
