import { sendCard, type CardButton as HelpButton, type CardEvent } from './cardReply';

type HelpPage = 'hub' | 'gs' | 'full' | 'sr' | 'zzz' | 'mhy' | 'cookie' | 'pay';

const home: HelpButton = ['游戏导航', '/米哈游帮助'];
const account: HelpButton = ['账号中心', '/米游社帮助'];
const cookie: HelpButton = ['登录教程', '/米游社ck帮助'];
const pay: HelpButton = ['充值教程', '/米游社充值记录帮助'];
const login: HelpButton = ['扫码登录', '/米游社扫码登录'];
const games: HelpButton[] = [
  ['原神', '/原神帮助'],
  ['星穹铁道', '/星铁帮助'],
  ['绝区零', '/绝区零帮助']
];
const menus: Record<HelpPage, HelpButton[][]> = {
  hub: [games, [account, cookie, pay]],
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
  mhy: [[cookie, pay, home], games],
  cookie: [[account, home]],
  pay: [[['安卓教程', 'https://b23.tv/K5qfLad'], account, home]]
};
const privateActions: Partial<Record<HelpPage, HelpButton[]>> = {
  hub: [login],
  mhy: [login, ['检查登录', '/米游社检查ck'], ['充值记录', '/米游社充值记录']],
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
      ? '在米游社 App 打开客服页面，复制含 authkey 的链接，仅私聊发送给可信机器人，再发送 /米游社充值记录。安卓教程 https://b23.tv/K5qfLad'
      : page === 'cookie'
        ? '请私聊发送 /米游社扫码登录，使用米游社 App 扫码确认，随后发送 /米游社检查ck。'
        : '帮助图片暂时无法加载，可用以下指令或按钮继续。\n' + rows.map(row => row.map(([, cmd]) => cmd).join('  ')).join('\n');

  await sendCard(event, image, rows, fallback);
}
