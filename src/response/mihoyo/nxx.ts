import { recordSection } from '@src/model/mihoyo/nxxMetrics';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from 'jsxp';
import { nxxCommand } from '@src/constants/mihoyo';
import { getUserCookie, getUserUids, addUserUid, switchUserUid, removeSelectedUid } from '@src/model/mihoyo/account';
import { fetchSignRoles, SIGN_GAMES } from '@src/model/mihoyo/sign';
import { lawyerRecord } from '@src/model/mihoyo/nxx';
import NxxCard, { type NxxData } from '@src/img/views/NxxCard';
import { sendCard, type CardButton } from './cardReply';

export default async (e: EventsEnum) => {
  const event = createEvent({ event: e, selects: ['message.create', 'private.message.create'] });
  const match = nxxCommand.exec(e.MessageText ?? '');

  if (!match) return;
  const user = event.UserId,
    cmd = match[1] || match[2],
    arg = match[3];
  const actions: CardButton[][] = [
    [
      ['账号', '/未定账号'],
      ['战绩', '/未定战绩'],
      ['签到', '/未定签到'],
      ['帮助', '/未定帮助']
    ]
  ];
  const reply = (message: string) => sendCard(event, false, actions, message);
  const ids = await getUserUids(user, 'nxx');
  const target = arg && arg.length > 3 ? arg : ids[Number(arg) - 1];

  if (cmd === '解绑') {
    if (!target || !(await removeSelectedUid(user, 'nxx', ids, ids.indexOf(target) + 1))) return reply('请先发送 /未定账号，再用 /未定解绑 加序号或 UID。');

    return reply('已从本地角色列表移除该角色，不影响米游社绑定和签到。');
  }
  const cookie = await getUserCookie(user);

  if (!cookie?.ck) return sendCard(event, false, [[['登录教程', '/米游社ck帮助']]], '请私聊机器人发送\n/米游社扫码登录');
  const roles = await fetchSignRoles(cookie.ck, SIGN_GAMES.nxx.biz);

  if (!roles) return reply('未定角色查询失败，请稍后重试或检查登录状态。');
  if (!roles.length) return reply('当前米游社账号未找到未定事件簿角色。');
  const same = async () => (await getUserCookie(user))?.ck === cookie.ck;

  if (!(await same())) return reply('登录账号已更换，请重新查询。');
  if (cmd === '绑定' || cmd === '切换') {
    const id = cmd === '绑定' ? arg : target;

    if (!id || !roles.some(r => r.game_uid === id)) return reply('请核对当前登录账号的角色，绑定请使用完整 UID，切换请使用序号或 UID。');
    if (cmd === '绑定') await addUserUid(user, 'nxx', id);
    if (!(await switchUserUid(user, 'nxx', id))) return reply('角色列表已变化，请重新查询。');
  }
  const current = await getUserUids(user, 'nxx');
  const selected = current[0];
  let data: NxxData;

  if (['战绩', '名片', '面板', '体力', '思绪'].includes(cmd)) {
    const role = roles.find(r => r.game_uid === selected);

    if (!role) return reply('请发送 /未定账号，绑定或切换至当前登录账号的角色。');
    if (cmd === '思绪') actions.unshift([['社区搜索', '/未定搜索文章 思绪']]);
    else if (cmd !== '体力')
      actions.unshift([
        ['体力', '/未定体力'],
        ['思绪', '/未定思绪']
      ]);
    const result = await lawyerRecord(cookie.ck, cookie.ltuid, role.game_uid, role.region);

    if (!(await same()) || (await getUserUids(user, 'nxx'))[0] !== selected) return reply('登录账号或角色已变化，请重新查询。');
    data = { title: role.nickname || '律师档案', uid: selected, server: role.region_name || role.region, level: role.level, ...recordSection(cmd, result) };
  } else {
    const available = roles.filter(r => !current.includes(r.game_uid));
    const list = current.map(uid => {
      const r = roles.find(x => x.game_uid === uid);

      return { uid, name: r?.nickname || (r ? '律师' : '不属于当前登录账号'), level: r?.level, selected: uid === selected };
    });
    const buttons: CardButton[] = [];

    current.forEach((uid, i) => {
      if (uid !== selected && roles.some(r => r.game_uid === uid)) buttons.push(['切换 ' + (i + 1), '/未定切换 ' + uid]);
    });
    available.forEach((r, i) => buttons.push(['绑定' + (i + 1), '/未定绑定 ' + r.game_uid]));
    if (buttons.length) actions.unshift(buttons.slice(0, 4));
    data = {
      title: '律师档案',
      roles: list,
      notice: available.length ? '可绑定角色 · ' + available.map((r, i) => i + 1 + '. ' + (r.nickname || '律师') + ' · ' + r.game_uid).join('\n') : undefined
    };
  }

  return sendCard(event, renderComponentIsHtmlToBuffer(NxxCard, { data }), actions);
};
