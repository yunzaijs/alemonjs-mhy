import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';
import { guides, type GuideGame } from '@src/constants/extraGuides';
import ExtraHelp from '@src/img/views/ExtraHelp';
import { gameRows, sendCard, type CardButton as HelpButton, type CardEvent } from './cardReply';

type HelpPage = 'hub' | 'gs' | 'full' | 'sr' | 'zzz' | 'mhy' | 'cookie' | 'pay';

const home: HelpButton = ['游戏导航', '/米哈游帮助'];
const account: HelpButton = ['账号中心', '/米游社帮助'];
const cookie: HelpButton = ['登录教程', '/米游社ck帮助'];
const pay: HelpButton = ['充值教程', '/米游社充值记录帮助'];
const login: HelpButton = ['扫码登录', '/米游社扫码登录'];
const menus: Record<HelpPage, HelpButton[][]> = {
  hub: [
    ...gameRows,
    [account, cookie, pay],
    [
      ['因缘精灵', '/因缘精灵帮助'],
      ['便签', '/米哈游便签'],
      ['签到', '/全部签到']
    ]
  ],
  gs: [
    [
      ['日历', '/原神日历'],
      ['角色列表', '/原神角色列表'],
      ['练度', '/原神练度'],
      ['幽境危战', '/原神幽境危战'],
      ['今日素材', '/原神今日素材']
    ],
    [
      ['树脂便笺', '/原神体力'],
      ['角色总览', '/原神角色'],
      ['原石收支', '/原神札记']
    ],
    [['完整帮助', '/原神完整帮助'], ['我的UID', '/原神uid'], account, home]
  ],
  full: [
    [
      ['日历', '/原神日历'],
      ['角色列表', '/原神角色列表'],
      ['练度', '/原神练度'],
      ['幽境危战', '/原神幽境危战'],
      ['今日素材', '/原神今日素材']
    ],
    [
      ['深境螺旋', '/原神深渊'],
      ['幻想真境剧诗', '/原神剧诗'],
      ['世界探索', '/原神探索']
    ],
    [['常用指令', '/原神帮助'], account, home]
  ],
  sr: [
    [
      ['日历', '/星铁日历'],
      ['角色列表', '/星铁角色列表'],
      ['练度', '/星铁练度']
    ],
    [
      ['开拓力', '/星铁体力'],
      ['角色总览', '/星铁角色'],
      ['星琼收支', '/星铁星琼']
    ],
    [
      ['忘却之庭', '/星铁深渊'],
      ['虚构叙事', '/星铁虚构叙事'],
      ['开拓档案', '/星铁探索'],
      ['我的UID', '/星铁uid']
    ],
    [account, home]
  ],
  zzz: [
    [
      ['日历', '/绝区零日历'],
      ['代理人列表', '/绝区零代理人列表'],
      ['练度', '/绝区零练度']
    ],
    [
      ['电量查询', '/绝区零电量'],
      ['代理人', '/绝区零角色'],
      ['邦布图鉴', '/邦布']
    ],
    [['绳匠档案', '/绝区零探索'], ['我的UID', '/绝区零uid'], account, home]
  ],
  mhy: [[cookie, pay, home], ...gameRows, [['因缘精灵', '/因缘精灵帮助']]],
  cookie: [[account, home]],
  pay: [[['安卓教程', 'https://b23.tv/K5qfLad'], account, home]]
};
const privateActions: Partial<Record<HelpPage, HelpButton[]>> = {
  hub: [login],
  mhy: [login, ['扫码状态', '/米游社扫码状态'], ['取消扫码', '/米游社取消扫码'], ['检查登录', '/米游社检查ck'], ['充值记录', '/米游社充值记录']],
  cookie: [login, ['检查登录', '/米游社检查ck']],
  pay: [
    ['充值记录', '/米游社充值记录'],
    ['更新记录', '/米游社更新充值记录']
  ]
};

export async function sendHelp(event: CardEvent, page: HelpPage, image: Buffer | boolean) {
  const extra = event.name === 'private.message.create' ? privateActions[page] : undefined;
  const rows = extra ? [...menus[page], extra] : menus[page];
  const fallback =
    page === 'pay'
      ? '充值记录查询\n\n1. 在米游社 App 打开原神客服。\n2. 复制含 authkey 的完整链接。\n3. 仅私聊发给可信机器人。\n4. 导入成功后发送\n/米游社充值记录\n\n安卓教程\nhttps://b23.tv/K5qfLad'
      : page === 'cookie'
        ? '请在私聊中操作\n\n1. 发送登录指令\n/米游社扫码登录\n\n2. 用米游社 App 扫码确认。\n\n3. 查看登录状态\n/米哈游状态'
        : '帮助图片暂时无法加载，可用以下指令或按钮继续。\n' + rows.map(row => row.map(([, cmd]) => cmd).join('\n')).join('\n\n');

  await sendCard(event, image, rows, fallback);
}

export function sendGuide(event: CardEvent, game: GuideGame, master = false, plain = false) {
  const page = guides[game];
  const rows: HelpButton[][] = page.groups.map(([, ...items]) =>
    items.filter(([, , show]) => show !== false).map(([label, cmd, target]) => [label, typeof target === 'string' ? target : cmd] as const)
  );

  rows.push([home, account]);
  const fallback = [
    page.title,
    page.description,
    ...page.groups.map(([title, ...items]) => '\n【' + title + '】\n' + items.map(([, cmd]) => cmd).join('\n')),
    ...(game === 'bh3' ? ['/崩三伤害 人律 1200 300 50 80 150', '/崩三帮助文本'] : [])
  ].join('\n');

  return sendCard(event, plain ? false : renderComponentIsHtmlToBuffer(ExtraHelp, { game, master }), rows, fallback);
}
