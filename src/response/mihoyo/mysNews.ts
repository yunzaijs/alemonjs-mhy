import { newsText as newsFallback } from '@src/img/views/MysNewsCard';
import { sendCard, gameHelp, gamePrefix, paging, type CardButton } from './cardReply';
import { resolveGame } from '@src/model/mw';
import type { MysNewsData } from '@src/img/views/MysNewsCard.js';
import MysNewsCard from '@src/img/views/MysNewsCard.js';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';
import { fetchNewsList, publicArticle, searchArticles, newsCover, newsDetail, newsLink, newsText } from '@src/model/mihoyo/mysNews';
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

  const year = d.getFullYear() === new Date().getFullYear() ? '' : d.getFullYear() + '/';

  return `${year}${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

// ─── 入口 ────────────────────────────────────────────

export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const text = e.MessageText ?? '';
  const published = /日历$/.test(text) && !text.includes('搜索文章');
  const game = published && /^[!！/#＃](?:崩坏3|崩坏三|崩三|崩3|bh3)/i.test(text) ? 'bh3' : resolveGame(text);
  const extra = /^[!！/#＃](?:崩坏(?:学园)?[2二]|崩[2二]|bh2)/i.test(text)
    ? { name: '崩坏学园2', gid: 3, prefix: '/崩坏2' }
    : /^[!！/#＃]未定/.test(text)
      ? { name: '未定事件簿', gid: 4, prefix: '/未定' }
      : /^[!！/#＃]星布/.test(text)
        ? { name: '星布谷地', gid: 10, prefix: '/星布' }
        : /^[!！/#＃](?:崩坏[：:]?)?因缘精灵/.test(text)
          ? { name: '崩坏：因缘精灵', gid: 9, prefix: '/因缘精灵' }
          : undefined;
  const gameName = extra?.name ?? GAME_NAMES[game];

  let type = 1;
  let typeName = '公告';

  if (text.includes('资讯')) {
    type = 3;
    typeName = '资讯';
  } else if (published || text.includes('活动')) {
    type = 2;
    typeName = '活动';
  }

  // 解析页码
  const pageMatch = text.match(/\d+$/);
  const requestedPage = pageMatch ? Number(pageMatch[0]) : 0;

  const gid = extra?.gid ?? GAME_GID[game];
  const prefix = extra?.prefix ?? gamePrefix[game];
  const search = text.match(/搜索文章(.+)$/)?.[1]?.trim();
  const input = text.match(/文章\s*(\d+|https:\/\/\S+)$/)?.[1];
  const back: CardButton[][] = [
    [
      ['公告', prefix + '公告'],
      ['导航', '/米哈游帮助']
    ]
  ];

  if (text.includes('搜索文章')) {
    if (!search || /(?:authkey|cookie|token|https?:|[?&=])/i.test(search)) return sendCard(event, false, back, '请只填写公开关键词。');
    const results = await searchArticles(gid, search);

    if (!results?.length) return sendCard(event, false, back, results ? '当前游戏没有匹配文章。' : '米游社搜索暂时不可用。');
    const data: MysNewsData = {
      game: gameName,
      mode: 'list',
      typeName: '文章',
      firstCommand: prefix + '文章' + results[0].post.post_id,
      items: results.map(({ post, user }) => ({ subject: post.subject, author: user?.nickname?.slice(0, 24), date: formatDate(post.created_at) }))
    };
    const buttons = results.map(({ post }, i): CardButton => [String(i + 1), prefix + '文章' + post.post_id]);

    return sendCard(event, renderComponentIsHtmlToBuffer(MysNewsCard, { data }), [buttons.slice(0, 5), buttons.slice(5), ...back], newsFallback(data));
  }
  if (input) {
    const item = await publicArticle(gid, input);

    if (!item) return sendCard(event, false, back, '文章不可用，请核对游戏分区和文章编号。');
    const { post, user } = item;
    const data: MysNewsData = {
      game: gameName,
      mode: 'detail',
      typeName: '文章',
      subject: newsText(post.subject),
      date: formatDate(post.created_at),
      author: user?.nickname?.slice(0, 24),
      content: newsText(post.content),
      cover: await newsCover(item)
    };

    return sendCard(event, renderComponentIsHtmlToBuffer(MysNewsCard, { data }), [[['原文', newsLink(gid, post.post_id)]], ...back], newsFallback(data));
  }
  const posts = await fetchNewsList(gid, type, 10);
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
  let article = '';
  let cardData: MysNewsData;

  if (requestedPage > 0 && requestedPage <= posts.length) {
    const post = await newsDetail(gid, posts[requestedPage - 1]);

    article = newsLink(gid, post.post.post_id);

    cardData = {
      mode: 'detail',
      cover: await newsCover(post),
      game: gameName,
      typeName,
      subject: post.post.subject,
      date: formatDate(post.post.created_at),
      content: newsText(post.post.content)
    };
  } else {
    cardData = {
      mode: 'list',
      cover: await newsCover(posts[0]),
      ...(published ? { firstCommand: prefix + '活动1', published: true } : {}),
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
    const navigation: CardButton[] = [['返回列表', cmd]];

    if (article) navigation.push(['米游社原文', article]);
    rows.push(paging(cmd, { page: requestedPage, pages: posts.length }), navigation);
  }
  rows.push([['公告', prefix + '公告'], ['资讯', prefix + '资讯'], ['活动', prefix + '活动'], extra ? ['帮助', prefix + '帮助'] : gameHelp(game)]);
  await sendCard(event, renderComponentIsHtmlToBuffer(MysNewsCard, { data: cardData }), rows, newsFallback(cardData));
};
