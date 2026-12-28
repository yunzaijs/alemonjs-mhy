import { sendCard, gameHelp, gamePrefix, paging, type CardButton } from './cardReply';
import { resolveGame } from '@src/model/mw';
import type { MysNewsData } from '@src/img/views/MysNewsCard.js';
import MysNewsCard from '@src/img/views/MysNewsCard.js';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from 'jsxp';
import { fetchNewsList, newsCover, newsDetail } from '@src/model/mihoyo/mysNews';
import type { RecordGame } from '@src/model/mihoyo/types';

const GAME_NAMES: Record<RecordGame, string> = {
  gs: '原神',
  sr: '星穹铁道',
  zzz: '绝区零',
  bh3: '崩坏3'
};

const GAME_GID: Record<RecordGame, number> = {
  gs: 2,
  sr: 6,
  zzz: 8,
  bh3: 1
};

const formatDate = (timestamp: number): string => {
  const d = new Date(timestamp * 1000);

  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

// ─── 入口 ────────────────────────────────────────────

export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const text = e.MessageText ?? '';
  const game = resolveGame(text);
  const extra = /^[!！/#＃]星布/.test(text)
    ? { name: '星布谷地', gid: 10, prefix: '/星布' }
    : text.includes('因缘精灵')
      ? { name: '崩坏：因缘精灵', gid: 9, prefix: '/因缘精灵' }
      : undefined;
  const gameName = extra?.name ?? GAME_NAMES[game];

  let type = 1;
  let typeName = '公告';

  if (text.includes('资讯')) {
    type = 3;
    typeName = '资讯';
  } else if (text.includes('活动')) {
    type = 2;
    typeName = '活动';
  }

  // 解析页码
  const pageMatch = text.match(/\d+$/);
  const requestedPage = pageMatch ? Number(pageMatch[0]) : 0;

  const gid = extra?.gid ?? GAME_GID[game];
  const posts = await fetchNewsList(gid, type, 10);

  const prefix = extra?.prefix ?? gamePrefix[game];
  const cmd = prefix + typeName;

  if (pageMatch && (requestedPage < 1 || requestedPage > posts.length))
    return sendCard(
      event,
      false,
      [
        [
          ['返回列表', cmd],
          ['游戏导航', '/米哈游帮助']
        ]
      ],
      posts.length ? '请输入 1 至 ' + posts.length + ' 之间的编号。' : '暂时没有可查看的' + typeName + '。'
    );
  let cardData: MysNewsData;

  if (requestedPage > 0 && requestedPage <= posts.length) {
    const post = await newsDetail(gid, posts[requestedPage - 1]);
    let content = post.post.content ?? '';

    content = content
      .replace(/<(?:br\b[^>]*|\/(?:p|li|h[1-6]|div))>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&');
    content = content
      .split(/\n+/)
      .map(line => line.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .join('\n');
    const maxLen = 500;

    if (content.length > maxLen) {
      content = content.slice(0, maxLen) + '...';
    }

    cardData = {
      mode: 'detail',
      cover: await newsCover(post),
      game: gameName,
      typeName,
      subject: post.post.subject,
      date: formatDate(post.post.created_at),
      content
    };
  } else {
    cardData = {
      mode: 'list',
      cover: await newsCover(posts[0]),
      game: gameName,
      typeName,
      items: posts.map(p => ({
        subject: p.post.subject,
        date: formatDate(p.post.created_at)
      }))
    };
  }

  const rows: CardButton[][] = [];

  if (cardData.mode === 'list') {
    for (let i = 0; i < posts.length; i += 5) rows.push(posts.slice(i, i + 5).map((_, j) => [String(i + j + 1), cmd + (i + j + 1)]));
  } else {
    rows.push(paging(cmd, { page: requestedPage, pages: posts.length }), [['返回列表', cmd]]);
  }
  rows.push([
    ['公告', prefix + '公告'],
    ['资讯', prefix + '资讯'],
    ['活动', prefix + '活动'],
    extra ? ['帮助', extra.gid === 10 ? '/星布帮助' : '/因缘精灵帮助'] : gameHelp(game)
  ]);
  await sendCard(event, renderComponentIsHtmlToBuffer(MysNewsCard, { data: cardData }), rows);
};
