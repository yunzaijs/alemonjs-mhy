export const mihoyoConstants = {
  commandPrefixPattern: '(!|！|/|#|＃)',
  gsCommandPrefix: '/原神',
  srCommandPrefix: '/星铁',
  games: {
    gs: { key: 'gs', name: '原神' },
    sr: { key: 'sr', name: '星穹铁道' },
    zzz: { key: 'zzz', name: '绝区零' }
  },
  ckMaskKeepLength: 6,
  requestTimeoutMs: 10000,
  cacheSeconds: 300
} as const;

// 只解析指令开头，兑换码等参数可能含有其他游戏的缩写。
export const gameNames = { gs: '原神', sr: '(?:星铁|崩铁|(?:崩坏[：:]?)?星穹铁道)', zzz: '(?:绝区零|zzz)' } as const;
export const gameCommand = new RegExp('^[!！/#＃](' + Object.values(gameNames).join('|') + ')', 'i');
const command = (game: keyof typeof gameNames, body: RegExp) => new RegExp('^[!！/#＃]' + gameNames[game] + body.source + '$', 'i');

function common(game: keyof typeof gameNames) {
  return {
    help: command(game, game === 'gs' ? /(?:帮助|完整帮助|help|模块)/ : /(?:帮助|help|模块)/),
    calendar: command(game, /(?:活动)?日历\s*\d*/),
    roster: command(
      game,
      game === 'zzz' ? /(?:(?:代理人|角色)(?:列表|卡片)|[SA]级代理人(?:列表)?)\s*\d*/ : /(?:角色(?:列表|卡片)|(?:四|五|4|5)星角色(?:列表)?)\s*\d*/
    ),
    training: command(game, /(?:角色练度|练度统计|角色统计|练度)/),
    bindUid: command(game, /绑定(?:uid)?[\s+]*(\d+)/),
    showUid: command(game, /(?:我的)?uid\d{0,2}/),
    switchUid: command(game, /切换uid\s*(\d{1,2}|\d{8,10})/),
    delUid: command(game, /(?:删除|解绑)uid[\s+]*(\d{1,2})?/),
    playerIndex: command(game, game === 'zzz' ? /(?:角色|面板|我的角色|代理人|我的代理人|卡片)/ : /(?:角色|我的角色|卡片)/),
    exchange: command(game, /兑换码/),
    useCode: command(game, /(?:兑换码使用|cdk-u)\s*(.*)/),
    mysNews: command(game, /(?:公告|资讯|活动)(?:列表)?\s*\d*/)
  };
}
export const gsRouteRules = {
  ...common('gs'),
  hardChallenge: command('gs', /(?:幽境危战|幽境|危战)/),
  materials: command('gs', /(?:(?:今日|明日|今天|明天|每日|周[1-7一二三四五六日天])(?:素材|材料|天赋)|素材|材料)/),
  dailyNote: command('gs', /(?:体力|树脂|查询体力|实时便笺|实时便签)/),
  spiralAbyss: command('gs', /(?:上期|往期|本期)?(?:深渊|深境螺旋|深境)(?:上期|往期|本期)?/),
  roleExplore: command('gs', /(?:世界探索|宝箱|成就|尘歌壶|家园|探索|探险|声望|探险度|探索度)\s*\d*/),
  weapon: command('gs', /(?:五星|四星|5星|4星)?武器\s*\d*/),
  roleCombat: command('gs', /(?:幻想真境剧诗|剧诗|月谕圣牌|幻想卡片|圣牌)/),
  ledger: command('gs', /(?:原石|旅行者札记|札记)\s*([\d一二三四五六七八九十]+月?)?/),
  gameSign: command('gs', /签到/),
  sevenSaints: command('gs', /七圣(?:召唤)?查询.*/),
  birthday: command('gs', /(?:留影(?:叙佳期)?|领?(?:角色)?生日卡?)/)
} as const;
export const srRouteRules = {
  ...common('sr'),
  dailyNote: command('sr', /(?:体力|开拓力|查询体力|实时便笺|实时便签)/),
  roleExplore: command('sr', /(?:探索|开拓档案)/),
  spiralAbyss: command('sr', /(?:上期|往期|本期)?(?:深渊|忘却之庭|忘却|混沌回忆|混沌|虚构叙事)(?:上期|往期|本期)?/),
  ledger: command('sr', /(?:星琼|开拓月历|札记)\s*([\d一二三四五六七八九十]+月?)?/),
  gameSign: command('sr', /签到/)
} as const;
export const accountRouteRules = {
  help: /^\/(米哈游帮助|米游社(帮助|help|模块))$/,
  bindCk: /^\/米游社绑定c(oo)?k(ie)?$/i,
  myCk: /^\/米游社(我的|删除|解绑)c(oo)?k(ie)?$/i,
  ckHelp: /^\/米游社(ck|cookie)(帮助|说明|教程)$/i,
  ckCheck: /^\/米游社(检查|验证|测试)c(oo)?k(ie)?$/i,
  bindStoken: /^\/米游社(绑定)?stoken$/i,
  myStoken: /^\/米游社我的stoken$/i,
  delStoken: /^\/米游社删除(我的)?stoken$/i,
  qrLogin: /^\/米游社(?:(扫码|二维码)(登录|绑定|登陆)|取消扫码|扫码状态)$/,
  bbsSign: /^\/米游社签到$/,
  payLog: /^\/米游社(更新)?(充值|消费)(记录|统计)(帮助)?$/,
  cookieAccept: /(ltoken|ltoken_v2).*(ltuid|login_uid|ltmid_v2)/,
  stokenAccept: /stoken=.+/,
  payLogAuth: /(user-game-search|bill-record-user|customer-claim|player-log|user\.mihoyo\.com).*authkey=/
} as const;

export const mihoyoRouteRules = {
  ...common('zzz'),
  dailyNote: command('zzz', /(?:体力|电量|查询体力|实时便笺|实时便签)/),
  roleExplore: command('zzz', /(?:绳匠档案|宝箱|成就|探索|探险|声望|探险度|探索度)\s*\d*/),
  buddy: /^[!！/#＃](?:绝区零|zzz)?邦布(?:图鉴)?\s*\d*$/i,
  bh3News: /^[!！/#＃](?:崩坏三|崩坏3|崩三|崩3)(?:公告|资讯|活动)(?:列表)?\s*\d*$/,
  gameSign: /^[!！/#＃](?:崩坏3|崩坏三|崩三|崩3|全部)签到$/
} as const;
export const rulesByGame = { gs: gsRouteRules, sr: srRouteRules, zzz: mihoyoRouteRules };
