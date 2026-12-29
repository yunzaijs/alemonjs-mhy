export const channels = {
  gs: { 233: 'characterCard', 234: 'actionCard' },
  bh3: {
    18: 'face',
    19: 'stigma',
    20: 'weapon',
    21: 'doll',
    218: 'partner',
    47: 'monster',
    59: 'dorm',
    38: 'item',
    25: 'signet',
    198: 'signet',
    176: 'elysian'
  },
  hyg: { 12: 'face', 32: 'water', 33: 'coast', 34: 'land', 35: 'crop', 39: 'flower', 40: 'plant', 41: 'fruit', 37: 'dish', 42: 'item' }
};
export const news = [
  [4, 'nxx'],
  [9, 'hna'],
  [10, 'hyg'],
  [1, 'bh3'],
  [2, 'gs'],
  [6, 'sr'],
  [8, 'zzz']
];
export const cover = url => url.split('?')[0] + '?x-oss-process=image/resize,w_640/format,webp';
