// 按手机聊天窗口的可读宽度折行。指令、链接、数字和标识符保持可复制。
const width = (text: string) => Array.from(text).reduce((n, c) => n + (c.codePointAt(0)! <= 127 ? 1 : 2), 0);

function paragraph(line: string): string {
  if (width(line) <= 38 || /^\s*[/#＃！!]/u.test(line)) return line;
  if (line.includes(' · ') && !/https?:\/\//u.test(line)) return line.split(' · ').map(paragraph).join('\n');
  const chunks = line.match(/https?:\/\/[^\s，。；！？]+|(?:^|\s)\/[^，。；！？\n]+|[a-zA-Z0-9_+@%:=./?&~-]+|\P{M}\p{M}*|\p{M}/gu) ?? [];
  const rows: string[] = [];
  let current = '',
    last = 0;

  for (const part of chunks) {
    if (current && width(current) + width(part) > 38 && !/^[，。！？、；：）】」》]/u.test(part)) {
      const cut = last || current.length;

      rows.push(current.slice(0, cut).trimEnd());
      current = current.slice(cut).trimStart();
      last = 0;
    }
    current += current ? part : part.trimStart();
    if (/^[。！？；]$/u.test(part) && width(current) >= 16) {
      rows.push(current.trimEnd());
      current = '';
      last = 0;
    } else if (/^[，、：\s]$/u.test(part) && width(current) >= 16) last = current.length;
  }
  if (current) rows.push(current.trimEnd());

  return rows.join('\n');
}
export function replyText(text: string) {
  return text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map(paragraph)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
