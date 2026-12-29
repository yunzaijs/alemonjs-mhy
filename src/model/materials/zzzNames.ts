export const key = (text: string) => text.replace(/[·「」\s]/g, '').toLowerCase();
const aliases: Record<string, string> = {
  艾莲乔: '艾莲',
  鲨鱼妹: '艾莲',
  星见雅: '雅',
  月城柳: '柳',
  浅羽悠真: '悠真',
  简杜: '简',
  仪玄师父: '仪玄',
  安比德玛拉: '安比',
  白安比: '零号安比',
  冯莱卡恩: '莱卡恩',
  丽娜莎芭丝缇安: '丽娜',
  猫宫又奈: '猫又',
  本比格: '本',
  浅羽: '悠真'
};

export function agentName(input: string) {
  const name = key(input);

  return Object.hasOwn(aliases, name) ? aliases[name] : name;
}
