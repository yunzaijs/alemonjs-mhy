import { askAccount } from './confirmAccount';
import ResourceReport from '@src/img/views/ResourceReport';
import { sendGuide } from './helpReply';
import { createEvent, EventsEnum } from 'alemonjs';
import AccountPicker from '@src/img/views/AccountPicker';
import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';
import { planetCommand } from '@src/constants/mihoyo';
import { getUserUids, getUserCookie, addUserUid, switchUserUid } from '@src/model/mihoyo/account';
import { prepareIcons } from '@src/model/mihoyo/artwork';
import { queryPlanet } from '@src/model/mihoyo/planet';
import PlanetCard from '@src/img/views/PlanetCard';
import { sendCard, accountPage, type CardButton } from './cardReply';
import { sendResult } from './resultReply';

const menu: CardButton[][] = [
  [
    ['名片', '/星布名片'],
    ['居邻', '/星布居邻'],
    ['收藏', '/星布收藏'],
    ['刷新', '/星布刷新']
  ],
  [
    ['状态', '/星布状态'],
    ['公告', '/星布公告'],
    ['帮助', '/星布帮助'],
    ['账号中心', '/米游社帮助']
  ]
];

export default async (e: EventsEnum) => {
  const match = planetCommand.exec(e.MessageText ?? '');

  if (!match) return;
  const event = createEvent({ event: e, selects: ['message.create', 'private.message.create'] });
  const user = event.UserId;
  const cmd = (match[1] || match[2]).toLowerCase();
  const arg = match[3];
  const reply = (title: string, msg: string) =>
    sendCard(
      event,
      false,
      [
        [
          ['账号', '/星布uid'],
          ['名片', '/星布名片'],
          ['帮助', '/星布帮助']
        ]
      ],
      title + '\n\n' + msg
    );

  if (cmd === '帮助' || cmd === 'help') return sendGuide(event, 'hyg');
  if (cmd === '绑定') {
    if (!/^[1-9]\d{4,11}$/.test(arg)) return reply('绑定角色', '请发送 /星布绑定 加 5 至 12 位 UID');
    await addUserUid(user, 'hyg', arg);
  }
  if (['绑定', '切换', '解绑', 'uid', '状态'].includes(cmd)) {
    const uids = await getUserUids(user, 'hyg');
    const uid = arg?.length >= 5 ? arg : uids[Number(arg) - 1];

    if (cmd === '切换' && (!uid || !(await switchUserUid(user, 'hyg', uid)))) return reply('切换失败', '请先用 /星布uid 查看序号');
    if (cmd === '解绑') return askAccount(event, { game: 'hyg', ids: uids, index: arg ? uids.indexOf(uid) + 1 : uids.length === 1 ? 1 : 0 });
    const updated = await getUserUids(user, 'hyg');

    if (cmd === '绑定' || cmd === '切换') {
      const target = cmd === '绑定' ? arg : uid;

      if (!target || !updated.includes(target) || (cmd === '切换' && updated[0] !== target)) return reply('角色列表已变化', '请重新选择账号。');

      return reply('星布谷地' + cmd + '成功', 'UID ' + target + (target !== updated[0] ? '\n当前 UID ' + updated[0] : ''));
    }
    const picker = accountPage('/星布', updated, Number(match[4] ?? 1));
    const cookie = await getUserCookie(user);

    if (updated.length && cmd !== '状态')
      return sendCard(
        event,
        renderComponentIsHtmlToBuffer(AccountPicker, {
          data: { ...picker, title: '星布角色', game: 'hyg', login: cookie?.uids?.hyg?.includes(updated[0]) ? '当前角色已关联米游社' : '当前角色未关联米游社' }
        }),
        [picker.switches, picker.nav, ...menu],
        ['星布角色', ...(picker.summary ? [picker.summary] : []), ...picker.rows.map(r => r.index + ' · ' + r.uid + (r.index === 1 ? ' · 当前' : ''))].join(
          '\n'
        )
      );

    return sendResult(
      event,
      'hyg',
      '星布角色',
      [
        cookie?.uids?.hyg?.includes(updated[0]) ? '当前角色已关联米游社' : '查询需私聊 /米游社扫码登录 并选择本人角色',
        ...(picker.summary ? [picker.summary] : []),
        ...picker.rows.map(r => r.index + '. ' + r.uid + (r.index === 1 ? ' · 当前' : '')),
        updated.length ? '/星布切换 序号\n/星布解绑 序号' : '未绑定 UID'
      ].join('\n'),
      [picker.switches, picker.nav, ...menu]
    );
  }
  const snapshot = ['资源', '体力', '实时便签'].includes(cmd);
  const login = snapshot ? (await getUserCookie(user))?.ck : undefined;
  const result = await queryPlanet(user, snapshot || cmd === '刷新');

  if ('error' in result) return reply('星球名片', result.error);
  const p = { ...result.data };

  if (snapshot) {
    if ((await getUserCookie(user))?.ck !== login || (await getUserUids(user, 'hyg'))[0] !== p.uid) return reply('星球资源', '角色已变化，请刷新。');
    const facts: [string, string][] = [];

    if (p.tree !== null) facts.push(['露卡树等级', String(p.tree)]);
    if (p.house !== null) facts.push(['房屋评分', String(p.house)]);
    if (p.current !== null && p.total !== null) facts.push(['万象收藏', p.current + ' / ' + p.total]);

    return sendCard(
      event,
      renderComponentIsHtmlToBuffer(ResourceReport, {
        data: { game: 'hyg', uid: p.uid, title: p.name, items: p.resources, subtitle: '本次读取星球战绩 · 数值可能延迟，以游戏内为准', facts }
      }),
      [
        [
          ['刷新资源', '/星布资源'],
          ['活动日历', '/星布日历'],
          ['名片', '/星布名片'],
          ['帮助', '/星布帮助']
        ]
      ],
      p.resources.map(x => x.name + ' ' + x.count).join(' · ') || '米游社未返回星球资源数值。'
    );
  }

  if (p.neighbors && !['收藏', '图鉴进度'].includes(cmd)) {
    p.neighbors = p.neighbors.map(n => ({ ...n }));
    await prepareIcons(p.neighbors, 'hyg');
  }

  return sendCard(
    event,
    renderComponentIsHtmlToBuffer(PlanetCard, { data: { planet: p, cmd } }),
    menu,
    p.name +
      ' · UID ' +
      p.uid +
      '\n露卡树 ' +
      (p.tree ?? '—') +
      '\u3000房屋评分 ' +
      (p.house ?? '—') +
      '\n收藏 ' +
      (p.current ?? '—') +
      ' / ' +
      (p.total ?? '—')
  );
};
