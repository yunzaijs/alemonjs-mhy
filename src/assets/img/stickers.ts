// 米游社 misc/api/emoticon_set 官方静态表情，居邻按完整名称匹配。
import bh2 from './stickers/bh2.webp';
import bh3 from './stickers/bh3.webp';
import gs from './stickers/gs.webp';
import hyg from './stickers/hyg.webp';
import npc0 from './stickers/npc0.webp';
import npc1 from './stickers/npc1.webp';
import npc2 from './stickers/npc2.webp';
import npc3 from './stickers/npc3.webp';
import npc4 from './stickers/npc4.webp';
import npc5 from './stickers/npc5.webp';
import npc6 from './stickers/npc6.webp';
import npc7 from './stickers/npc7.webp';
import sr from './stickers/sr.webp';
import zzz from './stickers/zzz.webp';

export const emptyArt: Partial<Record<string, string>> = { gs, sr, zzz, bh3, bh2, hyg };
export const residents = new Map([
  ['多杰朗', npc0],
  ['墨尔斯', npc1],
  ['绵朵莉', npc2],
  ['格连', npc3],
  ['艾莎莎尼', npc4],
  ['莫白', npc5],
  ['伊佐奇', npc6],
  ['云果', npc7]
]);
