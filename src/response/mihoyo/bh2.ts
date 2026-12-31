import { askAccount } from './confirmAccount';
import ResourceReport from '@src/img/views/ResourceReport';
import { resourceRows } from '@src/model/mihoyo/resourceReport';
import { takeSensitiveInput } from './sensitiveInput';
import { sendGuide } from './helpReply';
import { createEvent, EventsEnum } from 'alemonjs';
import { prepareIcons } from '@src/model/mihoyo/artwork';
import { bh2Command } from '@src/constants/mihoyo';
import { getUserUids, addUserUid, switchUserUid } from '@src/model/mihoyo/account';
import { bh2Roles, queryBh2, bh2Lines, bh2Showcase } from '@src/model/mihoyo/bh2';
import { getBh2Catalog, searchBh2, bh2Detail, bh2Picture } from '@src/model/mihoyo/bh2Catalog';
import AccountPicker from '@src/img/views/AccountPicker';
import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';
import Bh2Grid, { SchoolAccounts, type Bh2Tile } from '@src/img/views/Bh2Grid';
import { bh2Cookie, configureBh2 } from '@src/model/mihoyo/bh2Login';
import { bh2Status, updateBh2Catalog, checkBh2Plugin } from '@src/model/mihoyo/bh2Update';
import { sendCard, accountPage, type CardButton } from './cardReply';
import { sendResult } from './resultReply';

const menu: CardButton[][] = [
  [
    ['账号', '/崩坏2账号'],
    ['登录天数', '/崩坏2登录天数'],
    ['展柜', '/崩坏2展柜'],
    ['我的UID', '/崩坏2uid']
  ],
  [
    ['角色图鉴', '/崩坏2角色图鉴'],
    ['武器图鉴', '/崩坏2武器图鉴'],
    ['状态', '/崩坏2状态'],
    ['帮助', '/崩坏2帮助'],
    ['游戏导航', '/米哈游帮助']
  ]
];

export default async (e: EventsEnum) => {
  const match = bh2Command.exec(e.MessageText ?? '');

  if (!match) return;
  // 框架在消费事件后记录 MessageText，权限校验失败时同样要隐藏原文。
  if (match[1].toLowerCase().endsWith('cookie')) takeSensitiveInput(e, 'Cookie');
  const event = createEvent({ event: e, selects: ['message.create', 'private.message.create'] });
  const user = event.UserId;
  const raw = match[1].toLowerCase();
  const aliases: Record<string, string> = { 菜单: '帮助', 使用: '帮助', help: '帮助', 账户: '账号', 登陆天数: '登录天数' };
  const cmd = aliases[raw] ?? raw;
  const arg = match[2].trim();
  const reply = (title: string, body: string, buttons = menu, picture?: string) => sendResult(event, 'bh2', title, body, buttons, picture);
  const grid = (title: string, lines: string[], tiles: Bh2Tile[], buttons: CardButton[][], columns = 4) =>
    sendCard(
      event,
      renderComponentIsHtmlToBuffer(Bh2Grid, { data: { title, lines, tiles, columns } }),
      buttons,
      [title, ...lines, ...tiles.map(t => t.label + ' ' + t.name)].join('\n')
    );
  const master = event.IsMaster === true;
  const receipt = (message: string) =>
    sendCard(
      event,
      false,
      [
        [
          ['账号', '/崩坏2uid'],
          ['战绩', '/崩坏2战绩'],
          ['帮助', '/崩坏2帮助']
        ]
      ],
      message
    );
  const management = (message: string) =>
    sendCard(
      event,
      false,
      [
        [
          ['状态', '/崩坏2状态'],
          ['帮助', '/崩坏2帮助']
        ]
      ],
      message
    );

  if (cmd === '帮助') return sendGuide(event, 'bh2', master);
  if (cmd === '版本') return management(await bh2Status());
  if (cmd === '状态') return reply('学园状态', await bh2Status());
  if (cmd.endsWith('cookie') || cmd.includes('更新')) {
    if (!master) return management('仅机器人主人可以使用该指令。');
    if (cmd.endsWith('cookie')) {
      if (event.name !== 'private.message.create') return management('请私聊配置。若已在群聊发送 Cookie，请立即撤回并重新登录米游社。');
      if (cmd === '删除cookie' && arg) return management('清除全部专用登录请发送 /崩坏2删除cookie。');

      return cmd === 'cookie' ? management(await configureBh2(user, arg)) : askAccount(event, { cookie: 'bh2', back: '/崩坏2帮助' });
    }
    if (cmd === '更新日志')
      return reply(
        '崩坏2更新日志',
        '新增多角色账号卡和展柜明细。\n图鉴支持别名、相近名称建议、属性成长及满级技能。\n新增图鉴版本检查、校验更新和主人私聊专用登录。'
      );
    if (cmd.includes('图鉴')) return management(await updateBh2Catalog(cmd.includes('强制')));

    return management(await checkBh2Plugin());
  }
  if (arg.length > 100) return reply('学园指南', '请输入简短的查询关键词。');
  if (cmd.includes('图鉴')) {
    const entries = await getBh2Catalog();

    if (!entries.length) return reply('学园图鉴', '图鉴资源暂时不可用，请稍后重试。');
    const { item, page, pages, keyword, rows, suggestions, total } = searchBh2(entries, cmd, arg);

    if (item) return reply(item.name, bh2Detail(item), menu, await bh2Picture(item));
    if (suggestions.length) {
      return reply('相近的图鉴条目', ['未找到完全匹配的条目，请选择', ...suggestions.map(r => r.no + ' · ' + r.name)].join('\n'), [
        suggestions.map(r => ['#' + r.no, '/崩坏2图鉴详情 ' + r.no] as CardButton),
        ...menu
      ]);
    }
    if (!rows.length) return reply('学园图鉴', pages ? '页码超出范围，共 ' + pages + ' 页。' : '没有匹配条目，请更换关键词。');
    const nav: CardButton[] = [];
    const prefix = '/崩坏2' + cmd + ' ' + keyword + ' 第';

    if (page > 1) nav.push(['上一页', prefix + (page - 1) + '页']);
    if (page < pages) nav.push(['下一页', prefix + (page + 1) + '页']);
    const tiles = await Promise.all(
      rows.map(async r => ({
        name: r.name,
        label: '#' + r.no + ' · ' + (r.type === 'weapon' ? '武器' : '角色') + (r.rarity ? ' ' + r.rarity + '星' : ''),
        picture: await bh2Picture(r)
      }))
    );
    const buttons = rows.map(r => ['#' + r.no, '/崩坏2图鉴详情 ' + r.no] as CardButton);

    return grid(cmd.replace('详情', '') + '　' + page + ' / ' + pages, ['共 ' + total + ' 条 · 点击编号查看详情'], tiles, [
      nav,
      buttons.slice(0, 4),
      buttons.slice(4),
      ...menu
    ]);
  }
  const ids = await getUserUids(user, 'bh2');

  if (/^(解绑|删除)/.test(cmd)) {
    return askAccount(event, { game: 'bh2', ids, index: arg && /^[1-9]\d*$/.test(arg) ? Number(arg) : !arg && ids.length === 1 ? 1 : 0 });
  }
  const pageMatch = arg.match(/第(\d{1,4})页$/);
  const page = Number(pageMatch?.[1] ?? 1);
  const target = arg.slice(0, pageMatch?.index).trim();

  if (
    (target && !/^[1-9]\d{4,11}$/.test(target) && !(cmd.startsWith('切换') && /^[1-9]\d?$/.test(target))) ||
    (pageMatch && !['账号', '展柜', 'uid', '我的uid'].includes(cmd))
  )
    return sendGuide(event, 'bh2', master);
  if (cmd.startsWith('绑定')) {
    if (!arg) return receipt('请发送 /崩坏2绑定 UID');
    await addUserUid(user, 'bh2', arg);
    if (!(await switchUserUid(user, 'bh2', arg))) return receipt('账号已变化，请重新查询。');

    return receipt('崩坏学园2绑定成功\n\nUID ' + arg + '\n查询战绩时会核验登录账号。');
  }
  if (cmd.startsWith('切换')) {
    const id = arg.length >= 5 ? arg : ids[Number(arg) - 1];

    if (!id || !(await switchUserUid(user, 'bh2', id))) return receipt('角色不在绑定列表中，请重新选择。');

    return receipt('已切换崩坏学园2角色\n\nUID ' + id);
  }
  if (cmd.endsWith('uid')) {
    const picker = accountPage('/崩坏2', ids, page);

    if (ids.length)
      return sendCard(
        event,
        renderComponentIsHtmlToBuffer(AccountPicker, { data: { ...picker, title: '学园角色', game: 'bh2', login: '已绑定 ' + ids.length + ' 个角色' } }),
        [picker.switches, picker.nav, ...menu],
        ['学园角色', ...(picker.summary ? [picker.summary] : []), ...picker.rows.map(r => r.index + ' · ' + r.uid + (r.index === 1 ? ' · 当前' : ''))].join(
          '\n'
        )
      );

    return reply(
      '已绑定角色',
      picker.rows.map(r => r.index + ' · ' + r.uid + (r.index === 1 ? ' · 当前' : '')).join('\n') || '暂无绑定，请发送 /崩坏2绑定 UID。',
      [picker.switches, picker.nav, ...menu]
    );
  }
  const uid = target || ids[0];
  const ck = await bh2Cookie(user, uid, master);

  if (!ck) return reply('学园档案', '请先私聊发送 /米游社扫码登录。');
  if (cmd === '账号') {
    const result = await bh2Roles(ck);

    if ('error' in result) return reply('学园档案', result.error);
    const roles = result.list.filter(r => !target || String(r.game_uid) === target);

    if (!roles.length) return reply('学园档案', '该 UID 不在当前登录账号中。');
    const pages = Math.ceil(roles.length / 5);
    const current = Math.max(1, Math.min(page, pages));
    const shown = roles.slice((current - 1) * 5, current * 5);
    const nav: CardButton[] = [];

    if (current > 1) nav.push(['上一页', '/崩坏2账号 第' + (current - 1) + '页']);
    if (current < pages) nav.push(['下一页', '/崩坏2账号 第' + (current + 1) + '页']);
    const buttons = shown.map(r => ['展柜 ' + r.game_uid, '/崩坏2展柜 ' + r.game_uid] as CardButton);

    const title = '学园账号 ' + current + ' / ' + pages;
    const lines = shown
      .map(r =>
        [r.nickname, 'Lv.' + r.level, r.region_name || r.region, 'UID ' + r.game_uid, String(r.game_uid) === ids[0] ? '当前' : ''].filter(Boolean).join(' · ')
      )
      .join('\n');

    return sendCard(
      event,
      renderComponentIsHtmlToBuffer(SchoolAccounts, { data: { title, roles: shown, active: ids[0] } }),
      [nav, buttons, ...menu],
      title + '\n' + lines
    );
  }
  const result = await queryBh2(ck, uid);

  if ('error' in result) return reply('学园档案', result.error);
  const lines = bh2Lines(result.role, result.data, cmd);

  if (['资源', '体力', '实时便签'].includes(cmd)) {
    const items = resourceRows(result.data);
    const id = String(result.role.game_uid);

    if ((!target && (await getUserUids(user, 'bh2'))[0] !== uid) || (await bh2Cookie(user, uid, master)) !== ck)
      return reply('学园资源', '当前账号或角色已变化，请重新查询。');
    const facts: [string, string][] = [];

    if (typeof result.role.level === 'number') facts.push(['角色等级', String(result.role.level)]);
    if (result.role.region_name) facts.push(['所在区服', result.role.region_name]);

    return sendCard(
      event,
      renderComponentIsHtmlToBuffer(ResourceReport, {
        data: { game: 'bh2', uid: id, title: result.role.nickname || '学园资源', items, subtitle: '本次读取学园战绩 · 数值可能延迟，以游戏内为准', facts }
      }),
      [
        [
          ['刷新资源', '/崩坏2资源 ' + id],
          ['活动日历', '/崩坏2日历'],
          ['账号', '/崩坏2账号'],
          ['帮助', '/崩坏2帮助']
        ]
      ],
      items.map(x => x.name + ' ' + x.count).join(' · ') || '米游社未返回学园资源数值。'
    );
  }
  if (cmd === '展柜') {
    const items = bh2Showcase(result.data);

    if (!items.length) return reply('收藏展柜', [...lines, '米游社未返回展柜物品明细。'].join('\n'));

    const pages = Math.ceil(items.length / 15);
    const current = Math.max(1, Math.min(page, pages));
    const shown = items.slice((current - 1) * 15, current * 15);
    const catalog = shown.some(v => ['武器', '角色'].includes(v.category)) ? await getBh2Catalog() : [];
    const source = await Promise.all(
      shown.map(async v => {
        const type = v.category === '武器' ? 'weapon' : v.category === '角色' ? 'character' : undefined;
        const entry = type
          ? (catalog.find(e => e.type === type && v.id && String(e.gameId ?? e.id) === v.id) ?? catalog.find(e => e.type === type && e.name === v.name))
          : undefined;
        const local = entry && (await bh2Picture(entry));

        if (local) v.icon = local;

        return entry;
      })
    );

    await prepareIcons(shown.filter(v => !v.icon?.startsWith('data:image/')));
    const tiles = await Promise.all(
      shown.map((v, index) => {
        const entry = source[index];

        return {
          name: v.name || entry?.name || v.id,
          label: [v.category, v.level ? 'Lv.' + v.level : '', v.rarity ? v.rarity + '星' : ''].filter(Boolean).join(' · '),
          picture: v.icon?.startsWith('data:image/') ? v.icon : undefined
        };
      })
    );
    const prefix = '/崩坏2展柜 ' + result.role.game_uid + ' 第';
    const nav: CardButton[] = [];

    if (current > 1) nav.push(['上一页', prefix + (current - 1) + '页']);
    if (current < pages) nav.push(['下一页', prefix + (current + 1) + '页']);

    return grid('收藏展柜 ' + current + '/' + pages, lines, tiles, [nav, ...menu], 5);
  }

  return reply(cmd === '登录天数' ? cmd : '学园档案', lines.join('\n'));
};
