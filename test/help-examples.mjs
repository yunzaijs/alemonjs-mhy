import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import Help from '../lib/img/views/MihoyoHelp.js';
import CookieHelp from '../lib/img/views/CkHelpCard.js';
import { ServiceGuide } from '../lib/img/views/ServiceHelp.js';

export const pages = [
  ['/米哈游帮助', Help, { data: { game: 'hub' } }],
  ['/原神帮助', Help, { data: { game: 'gs' } }],
  ['/原神完整帮助', Help, { data: { game: 'gs', full: true } }],
  ['/星铁帮助', Help, { data: { game: 'sr' } }],
  ['/绝区零帮助', Help, { data: { game: 'zzz' } }],
  ['/星布帮助', Help, { data: { game: 'hyg' } }],
  ['/崩三帮助', Help, { data: { game: 'bh3' } }],
  ['/崩坏2帮助', Help, { data: { game: 'bh2' } }],
  ['/未定帮助', Help, { data: { game: 'nxx' } }],
  ['/因缘精灵帮助', Help, { data: { game: 'hna' } }],
  ['/米游社帮助', Help, { data: { game: 'mhy' } }],
  ['/米游社ck帮助', CookieHelp, {}],
  ['/米游社充值记录帮助', ServiceGuide, { kind: 'pay' }]
];

function exampleCommand(entry) {
  return entry
    .trim()
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replace(/ (?:<UID>|UID)$/, ' 100000001')
    .replace('<序号>', '2')
    .replace('<CDK>', 'DEMO123')
    .replace('文章编号', '12345678')
    .replace('编号或名称', '1');
}

export const miaoReferences = new Set(['/星布喵喵帮助', '/原神面板', '/星铁面板', '/喵喵帮助']);

export function documentedCommands(file) {
  const source = readFileSync(file, 'utf8');
  // 文档中的镜像路径示例 /https://… 不是聊天指令。
  return new Set(Array.from(source.matchAll(/\x60(\/(?!https?:\/\/)[^\x60\n]+)\x60/g), m => exampleCommand(m[1])));
}
export function helpExamples() {
  return pages.map(([page, component, props]) => {
    const html = renderToStaticMarkup(createElement(component, props));
    const commands = Array.from(html.matchAll(/>(\/[^\s<][^<]*)</g), m => exampleCommand(m[1]));
    return { page, commands };
  });
}
