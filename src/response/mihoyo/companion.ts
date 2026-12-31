import { prepareIcons } from '@src/model/mihoyo/artwork';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer as render } from '@src/model/renderCard';
import { gameCommand, rulesByGame } from '@src/constants/mihoyo';
import { resolveGame } from '@src/model/mw';
import { queryMihoyoApi } from '@src/model/mihoyo/query';
import { challenge, fetchCalendar, materials, roster, training } from '@src/model/mihoyo/companion';
import { CalendarCard, ChallengeCard, MaterialCard, RosterCard, TrainingCard } from '@src/img/views/CompanionCards';
import { paginate } from '@src/img/views/shared';
import { gamePrefix, gameHelp, paging, queryFailure, sendCard, type CardButton } from './cardReply';

export default async (e: EventsEnum) => {
  const event = createEvent({ event: e, selects: ['message.create', 'private.message.create'] });
  const text = e.MessageText ?? '';
  const game = resolveGame(text);

  if (game === 'bh3') return;
  const prefix = gamePrefix[game];
  const help = gameHelp(game);
  const userId = event.UserId;
  const rules = rulesByGame[game];
  const body = text.replace(gameCommand, '').trim();

  if (rules.calendar.test(text)) {
    const all = await fetchCalendar(game);
    const buttons: CardButton[] = [['活动', prefix + '活动'], ['公告', prefix + '公告'], help];

    if (!all) return sendCard(event, false, [[['重试', text]], buttons], '活动日历暂时无法加载，请稍后重试。');
    const page = paginate(all, text, 6);

    await prepareIcons(page.items, 'banner');
    const active = all.filter(a => a.actual && a.active).length;
    const pending = all.filter(a => a.actual && !a.active).length;

    return sendCard(
      event,
      render(CalendarCard, { data: { game, ...page, active, pending, pools: all.filter(a => a.pool).length } }),
      [paging(prefix + '日历', page), buttons],
      [
        '活动日历 · 第 ' + page.page + ' 页',
        ...page.items.map(
          a =>
            a.title +
            '\n' +
            (!a.actual ? '公告展示期' : a.active ? '截止' : '开启') +
            ' · ' +
            new Date(a.active ? a.end : a.start).toLocaleString('zh-CN', {
              timeZone: 'Asia/Shanghai',
              month: '2-digit',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit'
            }) +
            '（北京时间）'
        )
      ].join('\n')
    );
  }
  if ('materials' in rules && rules.materials.test(text)) {
    const data = materials(body);

    await prepareIcons(
      data.domains.flatMap(row => [...row.books, ...row.ores]),
      'material'
    );

    return sendCard(
      event,
      render(MaterialCard, { data }),
      [
        [['今日', '/原神今日素材'], ['明日', '/原神明日素材'], ['周日', '/原神周日素材'], help],
        ['一', '二', '三', '四'].map(day => ['周' + day, '/原神周' + day + '素材'] as const),
        [
          ['周五', '/原神周五素材'],
          ['周六', '/原神周六素材'],
          ['树脂', '/原神树脂']
        ]
      ],
      [
        data.label + '素材',
        ...data.domains.map(r => r.region + '\n天赋  ' + r.books.map(i => i.name).join('、') + '\n武器  ' + r.ores.map(i => i.name).join('、'))
      ].join('\n')
    );
  }
  const hard = 'hardChallenge' in rules && rules.hardChallenge.test(text);
  const result = await queryMihoyoApi({
    userId,
    game,
    api: hard ? 'hardChallenge' : 'character',
    query: hard ? { need_detail: true } : undefined,
    body: !hard && game === 'gs' ? {} : undefined
  });

  if (!result.success) return queryFailure(event, game, e.MessageText.trim(), result.message);
  const uid = result.uid ?? '';

  if (hard) {
    const data = challenge(result.data, text);
    const missing = data.fights.flatMap(f => f.team).filter(m => !m.icon && m.id);

    if (missing.length && uid) {
      const list = await queryMihoyoApi({ userId, game, api: 'character', body: {} }).catch(() => null);

      if (list?.success && list.uid === uid) {
        const portraits = new Map(roster(list.data, game).map(m => [m.id, m.icon]));

        for (const member of missing) member.icon = portraits.get(member.id) ?? '';
      }
    }

    await Promise.all([
      prepareIcons(data.fights, 'monster'),
      prepareIcons(
        data.fights.flatMap(f => f.team),
        'gs'
      )
    ]);

    const base = data.previous ? '/原神上期幽境' : '/原神幽境';

    return sendCard(
      event,
      render(ChallengeCard, { data: { ...data, uid } }),
      [
        [
          ['单人', base + '单人'],
          ['合作', base + '合作'],
          ['最佳', base + '最佳']
        ],
        [
          ['上期', '/原神上期幽境' + data.mode],
          ['本期', '/原神幽境' + data.mode]
        ],
        [['深渊', '/原神深渊'], ['剧诗', '/原神剧诗'], help]
      ],
      [(data.previous ? '上期' : '本期') + '幽境 · ' + data.mode, ...data.fights.map(f => f.name + ' Lv.' + f.level)].join('\n')
    );
  }
  const members = roster(result.data, game);

  const agent = game === 'zzz';
  const name = agent ? '代理人' : '角色';
  const list = prefix + name + '列表';

  const high = agent ? 'S级' : '五星';
  const standard = agent ? 'A级' : '四星';
  const filter = /^(五星|5星|S级)/i.test(body) ? high : /^(四星|4星|A级)/i.test(body) ? standard : '';

  if (rules.training.test(text)) {
    const selected = members.filter(m => !filter || m.rarity === (filter === high ? 5 : 4));
    const stats = training(selected, game);

    await prepareIcons(selected.slice(0, 5), game);

    return sendCard(
      event,
      render(TrainingCard, { data: { game, uid, stats, filter, top: selected.slice(0, 5) } }),
      [
        [['全部' + name, list], ['总览', prefix + '角色'], help],
        [
          ['全部', prefix + '练度'],
          [high, prefix + high + '练度'],
          [standard, prefix + standard + '练度']
        ]
      ],
      [
        '练度 · ' + stats.total + ' 人',
        '平均等级 ' + stats.average,
        selected.length > 5 ? '等级前 5 名 · 另有 ' + (selected.length - 5) + ' 人' : '角色等级',
        ...selected.slice(0, 5).map(m => m.name + ' Lv.' + m.level)
      ].join('\n')
    );
  }
  const page = paginate(
    members.filter(m => !filter || m.rarity === (filter === high ? 5 : 4)),
    text
  );

  await prepareIcons(page.items, game);
  const cmd = filter ? prefix + filter + name : list;
  const stats = training(members, game);

  return sendCard(
    event,
    render(RosterCard, { data: { game, uid, ...page, filter, total: stats.total, high: stats.high, standard: stats.standard } }),
    [paging(cmd, page), [['全部', list], [high, prefix + high + name], [standard, prefix + standard + name], ['练度', prefix + '练度'], help]],
    [filter + name + ' · 第 ' + page.page + ' 页', ...page.items.map(m => m.name + ' Lv.' + m.level)].join('\n')
  );
};
