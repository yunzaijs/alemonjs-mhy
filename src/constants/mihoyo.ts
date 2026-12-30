export const mihoyoConstants = {
  commandPrefixPattern: '(!|！|/|#|＃)',
  gsCommandPrefix: '/原神',
  srCommandPrefix: '/星铁',
  games: {
    nxx: { key: 'nxx', name: '未定事件簿' },
    hyg: { key: 'hyg', name: '星布谷地' },
    bh2: { key: 'bh2', name: '崩坏学园2' },
    bh3: { key: 'bh3', name: '崩坏3' },
    gs: { key: 'gs', name: '原神' },
    sr: { key: 'sr', name: '星穹铁道' },
    zzz: { key: 'zzz', name: '绝区零' }
  },
  ckMaskKeepLength: 6,
  requestTimeoutMs: 10000,
  cacheSeconds: 300
} as const;

// 只解析指令开头，兑换码等参数可能含有其他游戏的缩写。
export const gameNames = { bh3: '(?:崩坏三|崩坏3|崩三|崩3|bh3|bbb)', gs: '原神', sr: '(?:星铁|崩铁|(?:崩坏[：:]?)?星穹铁道)', zzz: '(?:绝区零|zzz)' } as const;
export const gameCommand = new RegExp('^[!！/#＃](' + Object.values(gameNames).join('|') + ')', 'i');
const command = (game: keyof typeof gameNames, body: RegExp) =>
  new RegExp((game === 'bh3' ? '^[!！/#＃]?' : '^[!！/#＃]') + gameNames[game] + body.source + '$', 'i');

function common(game: keyof typeof gameNames) {
  return {
    help: command(game, game === 'gs' ? /(?:帮助|完整帮助|help|模块)/ : /(?:帮助|help|模块)/),
    calendar: command(game, /(?:活动)?日历\s*\d*/),
    roster: command(
      game,
      game === 'zzz' ? /(?:(?:代理人|角色)(?:列表|卡片)|[SA]级代理人(?:列表)?)\s*\d*/ : /(?:角色(?:列表|卡片)|(?:四|五|4|5)星角色(?:列表)?)\s*\d*/
    ),
    training: command(game, game === 'zzz' ? /(?:[SA]级)?(?:角色练度|练度统计|角色统计|练度)/ : /(?:(?:四|五|4|5)星)?(?:角色练度|练度统计|角色统计|练度)/),
    bindUid: command(game, /绑定(?:uid)?[\s+]*(\d+)/),
    showUid: command(game, /(?:我的)?uid(?:\d{0,2}|\s*第\d{1,3}页)/),
    switchUid: command(game, /切换uid\s*(\d{1,2}|\d{8,10})/),
    delUid: command(game, /(?:删除|解绑)uid[\s+]*(\d{1,2})?/),
    playerIndex: command(game, game === 'zzz' ? /(?:角色|面板|我的角色|代理人|我的代理人|卡片)/ : /(?:角色|我的角色|卡片)/),
    exchange: command(game, /兑换码/),
    useCode: command(game, /(?:兑换码使用|cdk-u)\s*(.*)/),
    mysNews: command(
      game,
      /(?:(?:公告|资讯|活动)(?:列表)?\s*\d*|搜索文章\s*[^\r\n]{1,40}|文章\s*(?:\d{1,18}|https:\/\/www\.miyoushe\.com\/[a-z0-9]+\/article\/\d{1,18}))/
    )
  };
}
export const gsRouteRules = {
  ...common('gs'),
  talentRefresh: command('gs', /(?:刷新|更新)天赋(?:\s+[一-龥·]{1,16})?/u),
  hardChallenge: command('gs', /(?:本期|上期|往期)?(?:幽境危战|幽境|危战)(?:单人|单挑|组队|多人|合作|最佳)?/),
  materials: command('gs', /(?:(?:今日|明日|今天|明天|每日|周[1-7一二三四五六日天])(?:素材|材料|天赋)|素材|材料)/),
  dailyNote: /^[!！/#＃](?:原神(?:体力|树脂|查询体力|实时便笺|实时便签)|米哈游(?:便签|便笺|日报)|全部体力)$/i,
  spiralAbyss: command('gs', /(?:上期|往期|本期)?(?:深渊|深境螺旋|深境)(?:上期|往期|本期)?(?:第?(?:9|1[012]|九|十[一二]?)层)?/),
  roleExplore: command('gs', /(?:世界探索|宝箱|成就|尘歌壶|家园|探索|探险|声望|探险度|探索度)\s*\d*/),
  weapon: command('gs', /(?:五星|四星|5星|4星)?武器\s*\d*/),
  roleCombat: command('gs', /(?:(?:本期|上期|往期)?(?:幻想真境剧诗|剧诗)|月谕圣牌|幻想卡片|圣牌)/),
  ledger: command('gs', /(?:(?:开启|关闭|查看)月末归档|(?:原石|旅行者札记|札记)\s*([\d一二三四五六七八九十]+月?)?|(?:今年|去年|20\d{2}年)?(?:原石|札记)统计)/),
  gameSign: command('gs', /签到/),
  sevenSaints: command('gs', /七圣(?:召唤)?查询.*/),
  birthday: command('gs', /(?:留影(?:叙佳期)?|领?(?:角色)?生日卡?)/)
} as const;
export const srRouteRules = {
  ...common('sr'),
  dailyNote: command('sr', /(?:体力|开拓力|查询体力|实时便笺|实时便签)/),
  roleExplore: command('sr', /(?:探索|开拓档案)/),
  spiralAbyss: command('sr', /(?:上期|往期|本期)?(?:深渊|忘却之庭|忘却|混沌回忆|混沌|虚构叙事)(?:上期|往期|本期)?\d*/),
  ledger: command('sr', /(?:(?:开启|关闭|查看)月末归档|(?:星琼|开拓月历|札记)\s*([\d一二三四五六七八九十]+月?)?|(?:今年|去年|20\d{2}年)?(?:星琼|札记)统计)/),
  gameSign: command('sr', /签到/)
} as const;
export const nxxCommand =
  /^[!！/#＃]未定(?:事件簿)?(?:(账号|角色|状态|uid|战绩|名片|面板|体力|思绪)(?:\s*第(?<page>\d{1,3})页)?|(绑定|切换|解绑)\s*(\d{1,18})?)$/i;
export const incomeCommand = /^[!！/#＃](?:绝区零|zzz)(?:绳网月报|菲林收入|月报|收支)(?:\s*\d{4}[-/]?(?:0[1-9]|1[0-2]))?$/i;
export const publishedCalendar =
  /^[!！/#＃](?:星布(?:谷地)?|未定(?:事件簿)?|(?:崩坏[：:]?)?因缘精灵|崩坏(?:学园)?[2二]|崩[2二]|bh2|崩坏3|崩坏三|崩三|崩3|bh3)(?:活动)?日历$/i;
export const communityNews =
  /^[!！/#＃](?:崩坏(?:学园)?[2二]|崩[2二]|[bB][hH]2|未定(?:事件簿)?|星布(?:谷地)?|(?:崩坏[：:]?)?因缘精灵)(?:(?:公告|资讯|活动)(?:列表)?\s*\d*|搜索文章\s*[^\r\n]{1,40}|文章\s*(?:\d{1,18}|https:\/\/www\.miyoushe\.com\/[a-z0-9]+\/article\/\d{1,18}))$/;
export const accountRouteRules = {
  help: /^(?:[!！/#＃]未定(?:事件簿)?帮助|\/(?:米哈游帮助|(?:崩坏[：:]?)?因缘精灵帮助|米游社(?:帮助|help|模块)))$/,
  bindCk: /^\/米游社绑定c(oo)?k(ie)?$/i,
  myCk: /^\/米游社(我的|删除|解绑)c(oo)?k(ie)?$/i,
  ckHelp: /^\/米游社(ck|cookie)(帮助|说明|教程)$/i,
  ckCheck: /^\/(?:米哈游状态|米游社状态|米游社(?:检查|验证|测试)c(?:oo)?k(?:ie)?)$/i,
  bindStoken: /^\/米游社(绑定)?stoken$/i,
  myStoken: /^\/米游社我的stoken$/i,
  delStoken: /^\/米游社删除(我的)?stoken$/i,
  qrLogin: /^\/米游社(?:(扫码|二维码)(登录|绑定|登陆)|取消扫码(?: [a-f0-9]{16})?|扫码状态)$/,
  bbsSign: /^\/(?:米游社(?:签到|任务|积分|分区任务\s+(?:原神|崩坏3|星铁|绝区零|大别野)\s+(?:签到|浏览|点赞))|米游币查询)$/,
  payLog: /^\/米游社(?:(更新)?(充值|消费)(记录|统计)(帮助)?|导出充值记录(?:\s+20\d{2}-\d{2})?)$/,
  cookieAccept: /^(?=[\s\S]*\bltoken(?:_v2)?=)(?=[\s\S]*\b(?:ltuid(?:_v2)?|login_uid|ltmid_v2)=)[\s\S]+$/,
  stokenAccept: /stoken=.+/,
  payLogAuth: /(user-game-search|bill-record-user|customer-claim|player-log|user\.mihoyo\.com).*authkey=/
} as const;

export const mihoyoRouteRules = {
  ...common('zzz'),
  dailyNote: command('zzz', /(?:体力|电量|查询体力|实时便笺|实时便签)/),
  roleExplore: command('zzz', /(?:绳匠档案|宝箱|成就|探索|探险|声望|探险度|探索度)\s*\d*/),
  buddy: /^[!！/#＃](?:绝区零|zzz)?邦布(?:图鉴)?\s*\d*$/i,
  bh3News: command(
    'bh3',
    /(?:(?:公告|资讯|活动)(?:列表)?\s*\d*|搜索文章\s*[^\r\n]{1,40}|文章\s*(?:\d{1,18}|https:\/\/www\.miyoushe\.com\/[a-z0-9]+\/article\/\d{1,18}))/
  ),
  gameSign:
    /^[!！/#＃](?:崩坏3|崩坏三|崩三|崩3|bh3|bbb|星布(?:谷地)?|hyg|绝区零|zzz|崩坏(?:学园)?[2二]|崩[2二]|bh2|未定(?:事件簿)?|nxx|(?:崩坏[：:]?)?因缘精灵|hna|全部)签到$/i
} as const;
export const bh3RouteRules = {
  bindUid: command('bh3', /绑定(?:uid)?[\s+]*(\d+)/),
  showUid: command('bh3', /(?:当前|(?:当前|我的|查看)?uid(?:\d{0,2}|\s*第\d{1,3}页))/),
  delUid: command('bh3', /(?:删除uid|解绑(?:uid)?)[\s+]*(\d{1,2})?/),
  switchUid: command('bh3', /切换(?:uid)?\s*(\d{1,2}|\d{5,12})/),
  archive: command(
    'bh3',
    /(图鉴详情|角色图鉴|圣痕图鉴|武器图鉴|人偶图鉴|协同者图鉴|图鉴卡|图鉴|wiki|查询|伤害计算|伤害|角色图|立绘|背景图)(?:\s*([^\r\n]{1,96}?))?(?:\s+第(\d{1,3})页)?/
  ),
  cookie: command('bh3', /cookie(?:\s+[^\r\n]+)?/),
  record: command(
    'bh3',
    /(帮助文本|帮助|help|模块|菜单|使用|绑定|角色列表|角色|面板|我的角色|我的|主页|卡片|舰长|总览|战绩|体力|便笺|实时便笺|实时便签|女武神列表|女武神|深渊|超弦|超弦空间|量子奇点|战场|记忆战场|乐土|往世乐土|逐光)(?:\s*(\d{5,12})(?=\s|$))?(?:\s+([^\s]{1,36}))?(?:\s+(\d{1,3})|(\d{1,3}))?/
  ),
  guide:
    /^[!！/#＃]?(?:崩坏三|崩坏3|崩三|崩3|崩崩崩|bh3|bbb)?(?:(?:强制)?(?:更新|重装)乐土攻略(?:插件)?|乐土攻略(?:插件)?(?:帮助|版本|(?:更新)?日志|(?:强制)?(?:更新|重装))|([^\s/]{0,24}?)乐土([^\s/]{0,24}?)攻略\s*(\d{0,3}))$/i
};
export const rulesByGame = { bh3: bh3RouteRules, gs: gsRouteRules, sr: srRouteRules, zzz: mihoyoRouteRules };

// 崩坏学园2使用米游社角色返回的区服，独立于三款按 UID 推算区服的游戏。
export const bh2Command =
  /^(?:[!！/#＃]?\s*(?:崩坏(?:学园)?[2二]|崩[2二]|bh2|b2|bb)|[¥￥])\s*(帮助|菜单|使用|help|版本|状态|更新日志|图鉴强制更新|强制图鉴更新|图鉴更新|强制更新|更新|删除cookie|cookie|账号|账户|资源|体力|实时便签|角色(?!图鉴)|卡片|战绩|登[录陆]天数|展柜|我的uid|uid|绑定(?:uid)?|切换(?:uid)?|(?:解绑|删除)(?:uid)?|(?:角色|武器)?图鉴(?:详情)?)\s*([^\r\n]*)$/i;

export const planetCommand =
  /^[!！/#＃]星布(?:谷地)?(?:(帮助|help|状态|uid|名片|卡片|数据|资源|体力|实时便签|居邻|收藏|图鉴进度|刷新)|(绑定|切换|解绑)(?:uid)?\s*(\d{0,12}))(?:(?<=uid)\s*第(\d{1,3})页)?$/i;

export const subscriptionCommand = new RegExp(
  '^[!！/#＃](?:' +
    [gameNames.gs, gameNames.sr, gameNames.zzz].join('|') +
    ')' +
    String.raw`(?:(?:开启|查看|关闭)(?:公告订阅|活动提醒)|预览公告订阅|开启体力提醒(?:\s*\d{1,3})?|(?:查看|关闭)体力提醒)$`,
  'i'
);

export const userSettings =
  /^\/(?:(?:米哈游|原神|星铁|绝区零|崩三)重建缓存|米哈游(?:用户概况|便签样式\s+(?:精简|详细)|戳一戳\s+(?:随机角色|原神体力|星铁体力|绝区零体力|关闭)))$/;
export const multipleNotes = /^\/(?:原神|星铁|绝区零)多账号体力(?:\s*第\d{1,3}页)?$/;
