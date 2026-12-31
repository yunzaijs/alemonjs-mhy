import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';
import { prepareIcons } from '@src/model/mihoyo/artwork';
import CaptainCard, { SuitList } from '@src/img/views/CaptainCard.js';
import { sendGuide } from './helpReply';
import { createEvent, EventsEnum } from 'alemonjs';
import { bh3RouteRules } from '@src/constants/mihoyo';
import { bh3Api, bh3Page } from '@src/model/mihoyo/bh3';
import { queryMihoyoApi } from '@src/model/mihoyo/query';
import { paging, sendCard, type CardButton } from './cardReply';
import { sendResult } from './resultReply';

export default async (e: EventsEnum) => {
  const event = createEvent({ event: e, selects: ['message.create', 'private.message.create'] });
  const match = bh3RouteRules.record.exec(e.MessageText ?? '');

  if (!match) return;
  const [, command, uid, arg, spaced, attached] = match;
  const digits = spaced ?? attached;
  const num = arg && /^\d{1,3}$/.test(arg) ? arg : digits;
  const filter = arg && arg !== num ? arg.trim() : '';

  if (filter && !['角色', '女武神', '角色列表', '女武神列表'].includes(command))
    return sendCard(event, false, [[['帮助', '/崩三帮助']]], '请使用已绑定的完整 UID 查询。');
  const menu: CardButton[][] = [
    [
      ['舰长面板', '/崩三面板'],
      ['体力', '/崩三体力'],
      ['女武神', '/崩三女武神']
    ],
    [
      ['深渊', '/崩三深渊'],
      ['记忆战场', '/崩三战场'],
      ['往世乐土', '/崩三乐土']
    ],
    [
      ['乐土攻略', '/崩三乐土攻略'],
      ['账号', '/崩三uid'],
      ['帮助', '/崩三帮助']
    ]
  ];

  if (/^(帮助文本|帮助|help|模块|菜单|使用|绑定)$/i.test(command)) {
    return sendGuide(event, 'bh3', false, command === '帮助文本');
  }
  const query = (api: string) => queryMihoyoApi({ userId: event.UserId, game: 'bh3', bh3Uid: uid, api, cached: api !== 'dailyNote' });
  let api: ReturnType<typeof bh3Api> = filter ? 'character' : bh3Api(command);
  let result = await query(api);

  if (command === '深渊' && result.success && !result.data?.reports?.length) {
    api = 'latestOldAbyssReport';
    result = await query(api);
  }
  if (!result.success)
    return sendCard(
      event,
      false,
      [
        [
          ['登录教程', '/米游社ck帮助'],
          ['账号', '/崩三uid'],
          ['帮助', '/崩三帮助']
        ]
      ],
      result.message
    );
  const page = bh3Page(api, result.data ?? {}, Number(num), filter);
  const header = 'UID ' + result.uid + (page.pages > 1 ? '  ·  ' + page.page + ' / ' + page.pages : '');

  if (api === 'index' && result.data?.stats)
    return sendCard(
      event,
      renderComponentIsHtmlToBuffer(CaptainCard, { data: { ...result.data, uid: result.uid ?? '' } }),
      menu,
      [header, ...page.lines].join('\n')
    );

  const buttons: CardButton[][] = [paging(['/崩三' + command, uid, filter].filter(Boolean).join(' ') + ' ', page), ...menu];
  const fallback = [header, ...page.lines].join('\n');

  if (page.suits.length) {
    await prepareIcons(page.suits, 'bh3');

    return sendCard(event, renderComponentIsHtmlToBuffer(SuitList, { data: { ...page, uid: result.uid ?? '' } }), buttons, fallback);
  }

  return sendResult(event, 'bh3', page.title, fallback, buttons);
};
