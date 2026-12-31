import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';
import ResultCard, { type ResultData } from '@src/img/views/ResultCard.js';
import { sendCard, type CardButton, type CardEvent } from './cardReply';
export function sendResult(event: CardEvent, game: ResultData['game'], title: string, content: string, actions: CardButton[][], picture?: string) {
  const lines = content
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);

  return sendCard(event, renderComponentIsHtmlToBuffer(ResultCard, { data: { game, title, lines, picture } }), actions, title + '\n' + content);
}
