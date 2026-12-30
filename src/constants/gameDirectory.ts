import type { AccountGame, AccountUids } from '@src/model/mihoyo/types';

export const accountCommands: Record<AccountGame, string> = {
  gs: '/原神uid',
  sr: '/星铁uid',
  zzz: '/绝区零uid',
  bh3: '/崩三uid',
  hyg: '/星布uid',
  bh2: '/崩坏2uid',
  nxx: '/未定账号'
};

export const navigationGames = [
  { id: 'gs', name: '原神', command: '/原神帮助', desc: '树脂便笺 · 角色总览 · 深境螺旋', color: '#56415e' },
  { id: 'sr', name: '星穹铁道', command: '/星铁帮助', desc: '开拓力 · 星琼收支 · 虚构叙事', color: '#1a305b' },
  { id: 'zzz', name: '绝区零', command: '/绝区零帮助', desc: '电量查询 · 代理人 · 邦布图鉴', color: '#232b32' },
  { id: 'bh3', name: '崩坏3', command: '/崩三帮助', desc: '舰长面板 · 女武神 · 往世乐土', color: '#145ba2' },
  { id: 'bh2', name: '崩坏学园2', command: '/崩坏2帮助', desc: '登录天数 · 展柜 · 装备图鉴', color: '#614499' },
  { id: 'hyg', name: '星布谷地', command: '/星布帮助', desc: '星球名片 · 入住居邻 · 万象收藏', color: '#146c69' },
  { id: 'nxx', name: '未定事件簿', command: '/未定帮助', desc: '律师档案 · 游戏签到 · 官方资讯', color: '#423345' }
] as const satisfies readonly { id: AccountGame; name: string; command: string; desc: string; color: string }[];
// 未定已支持社区和签到，不向其发送其他游戏的战绩请求。
export const accountGameName = (game: AccountGame) => navigationGames.find(g => g.id === game)?.name ?? '';

export const games = navigationGames.filter(game => game.id !== 'nxx');
export const community = { id: 'hna', name: '崩坏：因缘精灵', command: '/因缘精灵帮助', desc: '公告 · 资讯 · 活动', color: '#38549b' } as const;

export function accountRoleLines(uids?: AccountUids) {
  return navigationGames.flatMap(({ id, name }) => {
    const roles = uids?.[id];

    return roles?.length ? [name + ' · ' + roles.join(', ')] : [];
  });
}
