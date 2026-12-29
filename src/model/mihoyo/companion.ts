import { battlePeriod, battleQuery } from './battle';
import type { MihoyoGame } from './types';

type Raw = Record<string, unknown>;
function text(...values: unknown[]) {
  return values.find((v): v is string => typeof v === 'string' && !!v.trim())?.trim() ?? '';
}
function number(value: unknown) {
  return typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value)) ? Number(value) : undefined;
}
function rows(input: unknown): Raw[] {
  return Array.isArray(input) ? input.filter(x => x && typeof x === 'object') : [];
}
function members(data: Raw, game?: MihoyoGame) {
  const list = [data?.avatars, data?.avatar_list, data?.avatar_basic_list, data?.list].map(rows).find(x => x.length) ?? [];

  return list.map(a => ({
    id: number(a.id ?? a.avatar_id),
    name: text(a.name, a.name_mi18n, a.full_name_mi18n, a.avatar_name) || '未知角色',
    icon: text(a.icon, a.avatar_icon, a.role_square_url, a.image_url, a.avatar_icon_url, a.square_icon, a.image),
    level: number(a.level),
    rank: number(a.actived_constellation_num ?? a.rank ?? a.rank_level),
    rarity: a.rarity === 'S' ? 5 : a.rarity === 'A' ? 4 : number(a.rarity),
    element: game === 'zzz' ? text(a.camp_name_mi18n, a.camp_name) : text(a.element, a.element_type_name),
    weaponLevel: number((a.weapon as Raw | undefined)?.level)
  }));
}
export function roster(data: Raw = {}, game?: MihoyoGame) {
  return members(data, game).sort((a, b) => (b.level ?? 0) - (a.level ?? 0) || (b.rarity ?? 0) - (a.rarity ?? 0));
}
export type Member = ReturnType<typeof roster>[number];
export function training(members: Member[], game: MihoyoGame) {
  const cap = { gs: 90, sr: 80, zzz: 60 }[game];
  const levels = members.flatMap(m => (m.level === undefined ? [] : [m.level]));
  const weapons = members.filter(m => m.weaponLevel !== undefined);
  const ranks = members.filter(m => m.rank !== undefined);
  const elements = new Map<string, number>();

  for (const m of members) if (m.element) elements.set(m.element, (elements.get(m.element) ?? 0) + 1);
  const thresholds = [cap, cap - 10, cap - 20, 1];

  return {
    total: members.length,
    cap,
    average: levels.length ? Number((levels.reduce((s, n) => s + n, 0) / levels.length).toFixed(1)) : null,
    high: members.filter(m => m.rarity === 5).length,
    standard: members.filter(m => m.rarity === 4).length,
    fullRank: ranks.length ? ranks.filter(m => m.rank === 6).length : null,
    weapons: weapons.length ? weapons.filter(m => (m.weaponLevel ?? 0) >= 90).length : null,
    groups: [...elements].sort((a, b) => b[1] - a[1]),
    bands: thresholds.map((min, index) => ({
      label: index ? min + ' – ' + (thresholds[index - 1] - 1) : min + '+',
      count: levels.filter(n => n >= min && (!index || n < thresholds[index - 1])).length
    }))
  };
}
export function challenge(data: Raw = {}, command = '') {
  const { previous, mode } = battleQuery(command);
  const record = Array.isArray(data?.data) ? battlePeriod<Raw>(data.data, previous) : previous ? undefined : data;
  const options = (mode === 'best' ? ['single', 'mp', 'best'] : [mode])
    .flatMap(key => {
      const entry = record?.[key] as Raw | undefined;
      const score = entry?.best as Raw | undefined;

      if (!entry || entry.has_data === false || score?.has_data === false || (!rows(entry.challenge).length && !score?.difficulty)) return [];

      return [{ key, entry, difficulty: number(score?.difficulty) ?? 0, seconds: number(score?.second) || Infinity }];
    })
    .sort((a, b) => b.difficulty - a.difficulty || a.seconds - b.seconds);
  const selected = options[0];
  const best = selected?.entry;
  const score = best?.best as Raw | undefined;
  const period = record?.schedule as Raw | undefined;
  const label = (key: string) => (key === 'single' ? '单人' : key === 'mp' ? '合作' : '最佳');
  // 危战排期使用 Unix 秒，卡片和日历统一使用毫秒。
  const timestamp = (input: unknown) => {
    const value = number(input);

    return value && value < 1e12 ? value * 1000 : value;
  };

  return {
    previous,
    mode: label(mode),
    source: label(selected?.key ?? mode),
    start: timestamp(period?.start_time),
    end: timestamp(period?.end_time),
    difficulty: number(score?.difficulty),
    seconds: number(score?.second),
    fights:
      score?.has_data === false
        ? []
        : rows(best?.challenge).map(c => {
            const monster = c.monster as Raw | undefined;

            return {
              name: text(c.name, monster?.name) || '挑战记录',
              icon: text(monster?.icon),
              level: number(monster?.level),
              seconds: number(c.second),
              team: members({ avatars: c.teams })
            };
          })
  };
}

// 国服每日 04:00 换日，独立于机器人系统时区。
const domains = [
  ['蒙德', '忘却之峡', '自由 抗争 诗文', '塞西莉亚苗圃', '高塔孤王 凛风奔狼 狮牙斗士'],
  ['璃月', '太山府', '繁荣 勤劳 黄金', '震雷连山密宫', '孤云寒林 雾海云间 漆黑陨铁'],
  ['稻妻', '菫色之庭', '浮世 风雅 天光', '砂流之庭', '远海夷地 鸣神御灵 今昔剧画'],
  ['须弥', '昏识塔', '诤言 巧思 笃行', '有顶塔', '谧林涓露 绿洲花园 烈日威权'],
  ['枫丹', '苍白的遗荣', '公平 正义 秩序', '深潮的余响', '悠古弦音 纯圣露滴 无垢之海'],
  ['纳塔', '蕴火的幽墟', '角逐 焚燔 纷争', '深古瞭望所', '贡祭炽心 谵妄圣主 神合秘烟'],
  ['挪德卡莱', '无光的深都', '月光 乐园 浪迹', '失落的月庭', '奇巧秘器 长夜燧火 终北遗嗣'],
  ['至冬', '荒坠的圣迹', '慈爱 坚忍 荣光', '妄念的创痕', '苍星军势 藏窖灵浆 凛雪帝皇']
];

// 每组列举一件适用武器或一名角色，周日优先展示全部材料。
const examples: Record<string, string> = {
  繁荣: '魈',
  角逐: '丝柯克',
  诗文: '罗莎莉亚',
  今昔剧画: '薙草之稻光',
  风雅: '久岐忍',
  勤劳: '云堇',
  天光: '五郎',
  纷争: '伊法',
  抗争: '琴',
  正义: '夏洛蒂',
  黄金: '兹白',
  巧思: '卡维',
  自由: '可莉',
  乐园: '尼可',
  月光: '菈乌玛',
  诤言: '赛诺',
  焚燔: '基尼奇',
  秩序: '夏沃蕾',
  慈爱: '奥黛塔',
  笃行: '妮露',
  公平: '林尼',
  浮世: '宵宫',
  浪迹: '桑多涅',
  坚忍: '阿罗夏',
  荣光: '瓦列里',
  悠古弦音: '裁断',
  凛风奔狼: '笛剑',
  狮牙斗士: '祭礼剑',
  高塔孤王: '绝弦',
  孤云寒林: '弓藏',
  漆黑陨铁: '筑云',
  鸣神御灵: '掠食者',
  神合秘烟: '碎链',
  凛雪帝皇: '银昼',
  烈日威权: '竭泽',
  纯圣露滴: '白雨心弦',
  长夜燧火: '罗网勾针',
  雾海云间: '昭心',
  苍星军势: '春潮',
  谧林涓露: '原木刀',
  远海夷地: '恶王丸',
  奇巧秘器: '霜辰',
  贡祭炽心: '撼地者',
  绿洲花园: '聊聊棒',
  终北遗嗣: '帷间夜曲',
  谵妄圣主: '木棉之环',
  藏窖灵浆: '寒息',
  无垢之海: '金流监督'
};

export function materials(day = '今日', now = Date.now()) {
  const today = new Date(now + 4 * 3600000).getUTCDay();
  const token = day.match(/周([日天一二三四五六1-7])/)?.[1];
  const weekday = token ? (Number(token) || '日一二三四五六'.indexOf(token.replace('天', '日'))) % 7 : (today + Number(day.includes('明'))) % 7;
  const pick = (s: string) => (weekday ? s.split(' ')[(weekday - 1) % 3] : s.split(' ').join(' · '));

  return {
    weekday,
    label: '周' + '日一二三四五六'[weekday],
    domains: domains.map(([region, study, talent, forge, weapon]) => ({
      region,
      books: pick(talent)
        .split(' · ')
        .map(t => ({ name: '「' + t + '」的教导', icon: '' })),
      ores: pick(weapon)
        .split(' · ')
        .map(t => ({ name: t, icon: '' })),
      study,
      talent: pick(talent),
      student: examples[pick(talent)],
      forge,
      weapon: pick(weapon),
      equipment: examples[pick(weapon)]
    }))
  };
}

const announcements = {
  gs: ['hk4e-api', 'hk4e', 'cn_gf01', 60],
  sr: ['hkrpg-api', 'hkrpg', 'prod_gf_cn', 70],
  zzz: ['announcement-api', 'nap', 'prod_gf_cn', 60]
} as const;

// 只认明确标注的完整时段。版本更新后、分阶段表格和仅有日期的公告不推算。
function eventTimes(raw: string) {
  const plain = raw
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;|\s+/g, ' ')
    .replace(/[（(](?:服务器时间|北京时间|UTC\+8)[）)]/gi, '')
    .replace(/\s+/g, ' ');
  const stamp = String.raw`(20\d{2}[年/.-]\d{1,2}[月/.-]\d{1,2}日? +\d{1,2}:\d\d(?::\d\d)?)`;
  const range = new RegExp(
    '(?:(?:整体活动|活动|祈愿|活动跃迁|跃迁|调频|任务开放|限时开放|更新)时间|第[一二三四五六七八九十0-9]+(?:阶段|期)(?:开放时间|时间)?)[ 〓】」:：]*' +
      stamp +
      ' *[至~～—–-] *' +
      stamp,
    'g'
  );
  const windows = new Map<string, { start: number; end: number }>();
  const time = (v: string) => {
    const [y, m, d, h, i, sec = 0] = v.split(/\D+/).map(Number);
    const date = new Date(Date.UTC(y, m - 1, d, h, i, sec));

    return date.getUTCFullYear() === y && date.getUTCMonth() + 1 === m && date.getUTCDate() === d && h < 24 && i < 60 && sec < 60
      ? date.getTime() - 28800000
      : NaN;
  };

  for (const hit of plain.matchAll(range)) {
    const start = time(hit[1]),
      end = time(hit[2]);

    if (start < end && end - start < 365 * 86400000) windows.set(start + '-' + end, { start, end });
  }

  const window = windows.size === 1 ? [...windows.values()][0] : undefined;
  const single = (pattern: string) => {
    const hits = [...plain.matchAll(new RegExp(pattern + stamp, 'g'))];

    if (hits.length !== 1) return undefined;
    const date = time(hits[0][1]);

    return Number.isFinite(date) ? date : undefined;
  };
  const until = single(String.raw`(?:活动|开放|开启|祈愿|跃迁|调频)时间[ 〓】」:：]*(?:\d+\.\d+)?版本更新后 *[至~～—–-] *`);
  const maintenance = single('更新时间[ 〓】」:：]*');

  const deadline = single('(?:活动截止时间|活动截止至|活动结束时间|截止时间|活动截至)[ 〓】」:：]*');

  return { window, phases: [...windows.values()].sort((a, b) => a.start - b.start), until: until ?? deadline, afterUpdate: !!until, maintenance };
}
export function eventWindow(raw: string) {
  return eventTimes(raw).window;
}
export function calendar(data: Raw, now = Date.now(), content: Raw = {}) {
  const bodies = new Map(
    rows(content.list)
      .filter(r => r.ann_id !== null && r.ann_id !== undefined)
      .map(r => [String(r.ann_id), text(r.content)])
  );
  const seen = new Set<string>();
  const parse = (v: unknown) =>
    Date.parse(
      text(v)
        .replace(' ', 'T')
        .replace(/^(\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?)$/, '$1+08:00')
    );

  return rows(data.list)
    .flatMap(category => rows(category.list))
    .flatMap(a => {
      const title = text(a.title)
        .replace(/<[^>]*>/g, '')
        .replaceAll('&nbsp;', ' ')
        .replaceAll('&amp;', '&')
        .trim();
      const tag = text(a.tag_label);
      const key = String(a.ann_id ?? title);
      const { phases, until, afterUpdate, maintenance } = eventTimes(bodies.get(key) || text(a.content));

      if (!title || seen.has(key) || (!phases.length && until && until <= now)) return [];
      const pool = /卡池|扭蛋/.test(tag) || /祈愿|跃迁活动|活动跃迁|独家频段|音擎频段/.test(title);

      if (!pool && !phases.length && !maintenance && !until && !/活动/.test(tag) && !/活动|征集|问卷|勋礼|限时|双倍|签到|挑战|福利/.test(title)) return [];
      const periods = phases.length ? phases : [{ start: parse(a.start_time), end: parse(a.end_time) }];
      const entries = periods.flatMap(({ start, end }, i) => {
        if (!(start < end && end > now && start <= now + 30 * 86400000) || end - start > 365 * 86400000) return [];
        const active = start <= now;

        return [
          {
            title: phases.length > 1 ? title + ' · 时段 ' + (i + 1) : title,
            actual: !!phases.length,
            until,
            afterUpdate,
            maintenance,
            icon: text(a.banner),
            start,
            end,
            pool,
            active,
            remaining: (active ? end : start) - now
          }
        ];
      });

      if (entries.length) seen.add(key);

      return entries;
    })
    .sort((a, b) => Number(b.actual) - Number(a.actual) || Number(b.active) - Number(a.active) || a.remaining - b.remaining);
}
export async function fetchCalendar(game: MihoyoGame) {
  const [host, id, region, level] = announcements[game];
  const biz = id + '_cn';
  const params = new URLSearchParams({
    game: id,
    game_biz: biz,
    lang: 'zh-cn',
    bundle_id: biz,
    level: String(level),
    platform: 'pc',
    region,
    uid: '100000000'
  });

  try {
    const load = async (api: string, timeout: number) => {
      const res = await fetch('https://' + host + '.mihoyo.com/common/' + biz + '/announcement/api/' + api + '?' + params, {
        signal: AbortSignal.timeout(timeout)
      });

      if (!res.ok) return null;
      const body = await res.json();

      return body.retcode === 0 && Array.isArray(body.data?.list) ? body.data : null;
    };
    const [list, detail] = await Promise.all([load('getAnnList', 8000), load('getAnnContent', 4500).catch(() => null)]);

    return list ? calendar(list, Date.now(), detail ?? {}) : null;
  } catch {
    return null;
  }
}
