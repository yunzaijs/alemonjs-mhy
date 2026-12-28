import { readFile } from 'node:fs/promises';
import { createEvent, EventsEnum } from 'alemonjs';
import { bh3RouteRules } from '@src/constants/mihoyo';
import { sendResult } from './resultReply';
import { guideStatus, findGuides, readGuide } from '@src/model/mihoyo/bh3Guide';
import { sendCard, paging, type CardButton } from './cardReply';

export default async (e: EventsEnum) => {
  const event = createEvent({ event: e, selects: ['message.create', 'private.message.create'] });
  const match = bh3RouteRules.guide.exec(e.MessageText ?? '');

  if (!match) return;
  const [, before = '', after = '', num] = match;
  const name = before + after;
  const buttons: CardButton[][] = [
    [
      ['人律', '#人律乐土攻略'],
      ['爱莉希雅', '#爱莉希雅乐土攻略'],
      ['崩三帮助', '/崩三帮助']
    ]
  ];

  if (!name) {
    const text = match[0];
    const force = /(?:更新|重装)乐土攻略|乐土攻略(?:强制)?(?:更新|重装)$/.test(text);

    if (force && !event.IsMaster) return sendCard(event, false, buttons, '仅机器人主人可刷新索引。');
    if (text.includes('插件')) {
      const pkg = JSON.parse(await readFile(new URL('../../../package.json', import.meta.url), 'utf8'));

      return sendCard(
        event,
        false,
        buttons,
        'alemonjs-mhy v' + pkg.version + ' · 乐土攻略随主插件发布。支持指定打法、离线目录与手动刷新。发送 #乐土攻略版本 查看数据更新。'
      );
    }
    if (force || /版本|日志/.test(text)) {
      const status = await guideStatus(force).catch(() => null);

      if (!status) return sendCard(event, false, buttons, '攻略索引加载失败，请稍后重试。');

      return sendResult(
        event,
        'bh3',
        force ? '已刷新攻略索引' : '乐土攻略版本',
        [status.source + ' · ' + status.version + ' · ' + status.total + ' 份攻略 · ' + status.keywords + ' 个关键词', ...status.recent].join('\n'),
        buttons
      );
    }

    return sendCard(event, false, buttons, '发送 #人律乐土攻略，末尾加序号翻页。指定打法可发 #人律乐土星环流攻略。发送 #乐土攻略版本 查看最近更新。');
  }
  const guides = await findGuides(name).catch(() => null);

  if (!guides) return sendCard(event, false, buttons, '乐土攻略索引暂时无法加载，请稍后重试。');
  if (!guides.length) return sendCard(event, false, buttons, '没有找到对应的乐土攻略，请换用装甲名或别名。');
  const pages = guides.length;
  const page = Math.min(pages, Math.max(1, Number(num) || 1));
  const { url, date } = guides[page - 1];

  return sendCard(
    event,
    readGuide(url),
    [
      paging('#' + before + '乐土' + after + '攻略', { page, pages }),
      [
        [page + '/' + pages + ' · ' + date, url],
        ['攻略来源', 'https://github.com/MskTmi/ElysianRealm-Data'],
        ['崩三帮助', '/崩三帮助']
      ]
    ],
    '乐土攻略图片暂时无法加载，可打开原图 ' + url
  );
};
