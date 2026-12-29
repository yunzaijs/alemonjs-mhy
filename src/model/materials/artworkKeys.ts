import { agentName } from './zzzNames.js';
export type ArtGame = 'gs' | 'sr' | 'zzz' | 'bh3' | 'hyg' | 'hna' | 'nxx';
export const libraries = {
  gsCards: ['原神七圣召唤', 'gs-cards'],
  gsNews: ['原神资讯', 'gs-news'],
  srNews: ['星铁资讯', 'sr-news'],
  zzzNews: ['绝区零资讯', 'zzz-news'],
  bh3News: ['崩坏3资讯', 'bh3-news'],
  bh3Role: ['崩坏3角色', 'bh3-character'],
  bh3Equip: ['崩坏3装备', 'bh3-equipment'],
  bh3Item: ['崩坏3材料', 'bh3-item'],
  bh3Art0: ['崩坏3高清1', 'bh3-art-1'],
  bh3Art1: ['崩坏3高清2', 'bh3-art-2'],
  bh3Art2: ['崩坏3高清3', 'bh3-art-3'],
  bh3Art3: ['崩坏3高清4', 'bh3-art-4'],
  bh3Art4: ['崩坏3高清5', 'bh3-art-5'],
  bh3Art5: ['崩坏3高清6', 'bh3-art-6'],
  bh3Art6: ['崩坏3高清7', 'bh3-art-7'],
  bh3Art7: ['崩坏3高清8', 'bh3-art-8'],
  hygRole: ['星布谷地友邻', 'hyg-character'],
  hygItem: ['星布谷地图鉴', 'hyg-item'],
  hygNews: ['星布谷地资讯', 'hyg-news'],
  hnaNews: ['因缘精灵资讯', 'hna-news'],
  nxxNews: ['未定事件簿资讯', 'nxx-news'],
  common: ['公共图标', 'common'],
  gsRole: ['原神角色', 'gs-character'],
  gsEquip: ['原神装备', 'gs-equipment'],
  gsItem: ['原神材料', 'gs-item'],
  gsArt: ['原神高清', 'gs-art'],
  srRole: ['星铁角色', 'sr-character'],
  srEquip: ['星铁装备', 'sr-equipment'],
  srItem: ['星铁材料', 'sr-item'],
  srArt: ['星铁高清', 'sr-art'],
  zzzRole: ['绝区零角色', 'zzz'],
  zzzEquip: ['绝区零装备', 'zzz-equipment'],
  zzzItem: ['绝区零材料', 'zzz-item'],
  zzzArt: ['绝区零高清', 'zzz-art']
} as const;
export type Library = keyof typeof libraries;
export function library(game: ArtGame, type: string): Library {
  if (game === 'gs' && ['characterCard', 'actionCard'].includes(type)) return 'gsCards';
  if (type === 'news') return (game + 'News') as Library;
  if (game === 'bh3' && /^art[0-7]$/.test(type)) return ('bh3Art' + type.slice(-1)) as Library;
  if (game === 'hyg' && type !== 'face') return 'hygItem';
  if (['element', 'path', 'property', 'ui', 'button'].includes(type)) {
    return 'common';
  }
  const suffix = ['weapon', 'stigma', 'artifact', 'part'].includes(type)
    ? 'Equip'
    : ['item', 'signet', 'monster'].includes(type)
      ? 'Item'
      : ['art', 'card', 'gacha', 'weaponArt', 'cinema1', 'cinema2', 'cinema3'].includes(type)
        ? 'Art'
        : 'Role';

  return (game + suffix) as Library;
}
export function artKey(game: ArtGame, type: string, name: string, detail = '') {
  const normalize = (s: string) =>
    s
      .normalize('NFKC')
      .replace(/<[^>]+>/g, '')
      .replace(/^【\d+】/, '')
      .replace(/[\s「」『』]/g, '')
      .replace(/[•・]/g, '·')
      .toLowerCase();
  const label = game === 'zzz' && type === 'face' ? agentName(name) : name;

  return [game, type, normalize(label), normalize(detail)].join('|');
}

export const faceAliases: Record<string, string> = { '#1671': '塞西莉亚·罗蕾', '#1691': '休琪·赫蒙德', 塞西莉亚: '塞西莉亚·罗蕾', 休琪: '休琪·赫蒙德' };
