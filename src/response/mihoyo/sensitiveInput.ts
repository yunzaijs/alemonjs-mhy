import type { EventsEnum } from 'alemonjs';

// 路由已匹配，框架在消费事件后还会记录 MessageText。先保留处理所需的原文，再替换日志里的内容。
export function takeSensitiveInput(event: EventsEnum, kind: 'Cookie' | 'Stoken' | '充值授权' | '兑换码') {
  const original = event.MessageText ?? '';

  event.MessageText = '[米哈游 ' + kind + ' 已隐藏]';

  return original;
}
