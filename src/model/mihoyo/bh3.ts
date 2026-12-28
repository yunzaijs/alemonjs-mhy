import { matchArmors } from './bh3Archive';
import type { Bh3Record } from './types';

export function bh3Api(command: string) {
  switch (command) {
    case '体力':
    case '便笺':
    case '实时便笺':
    case '实时便签':
      return 'dailyNote';
    case '角色列表':
    case '女武神列表':
    case '女武神':
      return 'character';
    case '深渊':
    case '超弦':
    case '超弦空间':
      return 'newAbyssReport';
    case '量子奇点':
      return 'latestOldAbyssReport';
    case '战场':
    case '记忆战场':
      return 'battleFieldReport';
    case '逐光':
    case '乐土':
    case '往世乐土':
      return 'godWar';
    default:
      return 'index';
  }
}

function challengeTime(raw?: number | string) {
  if (!raw) return '';
  const n = Number(raw);
  const time = Number.isFinite(n) ? n * (n < 1e12 ? 1000 : 1) : Date.parse(String(raw));

  if (!Number.isFinite(time) || time <= 0 || time > 8.64e15) return '';

  return new Date(time).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function bh3Page(api: ReturnType<typeof bh3Api>, data: Bh3Record, requested: number, filter = '') {
  const titles = {
    index: '舰长档案',
    dailyNote: '实时便笺',
    character: '女武神装甲',
    newAbyssReport: '超弦空间',
    latestOldAbyssReport: '量子奇点',
    battleFieldReport: '记忆战场',
    godWar: '往世乐土'
  };
  const rows: string[] = [];
  const suits: { name: string; icon?: string; level: string; star: string; gear: string }[] = [];
  const { role, stats: s } = data;
  const value = (n?: number | string) => n ?? '—';
  const team = (members?: { name?: string }[]) =>
    members
      ?.map(m => m.name)
      .filter(Boolean)
      .join(' / ');

  if (api === 'index' && (role || s)) {
    rows.push(
      [role?.nickname || '舰长', 'Lv.' + value(role?.level), role?.region].filter(Boolean).join('  ·  '),
      `活跃 ${value(s?.active_day_number)} 天  ·  成就 ${value(s?.achievement_number)}  ·  服装 ${value(s?.suit_number)}`,
      `装甲 ${value(s?.armor_number)}  ·  SSS ${value(s?.sss_armor_number)}  ·  人偶 ${value(s?.elf_number)}`,
      `武器 ${value(s?.weapon_number)}（五星 ${value(s?.five_star_weapon_number)}） · 圣痕 ${value(s?.stigmata_number)}（五星 ${value(s?.five_star_stigmata_number)}）`,
      `深渊最高 ${value(s?.abyss_score)}  ·  战场最高 ${value(s?.battle_field_score)}`
    );
    if (s?.new_abyss)
      rows.push(
        '深渊 ' + value(s.new_abyss.level) + ' 段 · ' + value(s.new_abyss.cup_number) + ' 杯 · 战场前 ' + value(s.battle_field_ranking_percentage) + '%'
      );
    if (s?.god_war_max_challenge_score !== undefined)
      rows.push('逐光最高难度 ' + value(s.god_war_max_punish_level) + ' · 最高分 ' + s.god_war_max_challenge_score);
    if (data.preference?.comprehensive_score !== undefined)
      rows.push('综合评价 ' + value(data.preference.comprehensive_rating) + ' · ' + data.preference.comprehensive_score + ' 分');
  } else if (api === 'dailyNote' && data.current_stamina !== undefined) {
    rows.push(`体力  ·  ${data.current_stamina} / ${value(data.max_stamina)}`);
    const minutes = Math.ceil(Number(data.stamina_recover_time) / 60);

    if (minutes > 0) rows.push(`预计 ${Math.floor(minutes / 60)} 小时 ${minutes % 60} 分钟后回满`);
    else if (data.max_stamina !== undefined && data.current_stamina >= data.max_stamina) rows.push('体力已满');
    if (data.current_train_score !== undefined) rows.push(`训练值  ·  ${data.current_train_score} / ${value(data.max_train_score)}`);
    for (const [name, challenge] of [
      ['量子奇点', data.greedy_endless],
      ['超弦空间', data.ultra_endless],
      ['记忆战场', data.battle_field],
      ['逐光', data.god_war]
    ] as const) {
      if (!challenge?.is_open) continue;
      const reward =
        name === '超弦空间'
          ? '组别 Lv.' + value(challenge.group_level) + ' · ' + value(challenge.challenge_score) + ' 分'
          : '奖励 ' + value(challenge.cur_reward) + ' / ' + value(challenge.max_reward);
      const sss = challenge.max_sss_reward ? 'SSS ' + value(challenge.cur_sss_reward) + ' / ' + challenge.max_sss_reward : '';
      const end = challengeTime(challenge.schedule_end);
      const until = end ? end + ' 结束' : '';

      rows.push([name, reward, sss, until].filter(Boolean).join(' · '));
    }
  } else if (api === 'character') {
    const names = filter ? matchArmors(filter).map(a => a.name) : [];

    for (const { character: c } of data.characters ?? []) {
      if (!c?.avatar) continue;
      if (filter && !names.includes(c.avatar.name ?? '') && !c.avatar.name?.includes(filter)) continue;
      const equipment = (item?: typeof c.weapon) =>
        item?.name ? [item.name, item.level ? 'Lv.' + item.level : '', item.rarity ? '★' + item.rarity : ''].filter(Boolean).join(' ') : '';

      const suit = {
        name: c.avatar.name || '未命名装甲',
        icon: c.avatar.icon || c.avatar.avatar_icon,
        level: 'Lv.' + value(c.avatar.level),
        star: c.avatar.star ? '★' + c.avatar.star : '',
        gear: [equipment(c.weapon), c.stigmatas?.map(equipment).filter(Boolean).join(' / '), equipment(c.elf)].filter(Boolean).join(' · ')
      };

      suits.push(suit);
      rows.push([suit.name, suit.level, suit.star, suit.gear].filter(Boolean).join(' · '));
    }
  } else if (api === 'godWar') {
    for (const record of data.records ?? []) {
      rows.push(
        [
          record.main_avatar?.name,
          '难度 ' + value(record.punish_level),
          value(record.score) + ' 分',
          team(record.support_avatars),
          record.elf?.name,
          record.level ? 'Lv.' + record.level : '',
          challengeTime(record.settle_time_second)
        ]
          .filter(Boolean)
          .join('  ·  ')
      );
    }
  } else if (api === 'battleFieldReport' || api === 'newAbyssReport' || api === 'latestOldAbyssReport') {
    for (const report of data.reports ?? []) {
      const bosses = report.battle_infos
        ?.map(info => [info.boss?.name, info.score, info.elf?.name, team(info.lineup)].filter(v => v !== undefined).join(' '))
        .join(' / ');

      rows.push(
        [
          challengeTime(report.updated_time_second),
          report.boss?.name,
          report.level !== undefined ? '段位 ' + report.level : '',
          value(report.score) + ' 分',
          report.rank !== undefined ? '排名 ' + report.rank : '',
          team(report.lineup),
          report.elf?.name,
          report.ranking_percentage !== undefined ? '前 ' + report.ranking_percentage + '%' : '',
          bosses
        ]
          .filter(Boolean)
          .join('  ·  ')
      );
    }
  }
  const pages = Math.max(1, Math.ceil(rows.length / 8));
  const page = Math.max(1, Math.min(requested || 1, pages));

  return {
    title: titles[api],
    suits: suits.slice((page - 1) * 8, page * 8).map(item => {
      const exact = matchArmors(item.name).find(a => a.name === item.name);

      return { ...item, icon: item.icon || exact?.icon };
    }),
    page,
    pages,
    lines: rows.length ? rows.slice((page - 1) * 8, page * 8) : [filter ? '当前账号未找到该女武神' : '暂无可展示的记录']
  };
}
