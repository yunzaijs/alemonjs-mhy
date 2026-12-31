import { prepareIcons } from '@src/model/mihoyo/artwork';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';
import { queryMihoyoApi } from '@src/model/mihoyo/query';
import { paginate } from '@src/img/views/shared.js';
import SevenSaintsCard, { cardLimit, type SevenData, type PlayingCard, type Deck } from '@src/img/views/SevenSaintsCard.js';
import { sendCard, gameHelp, paging, type CardButton } from './cardReply';

const base = '/原神七圣查询';

export default async (e: EventsEnum) => {
  const event = createEvent({ event: e, selects: ['message.create', 'private.message.create'] });
  const text = (e.MessageText ?? '').trim();
  const actions: CardButton[][] = [[['牌组', base + '牌组列表'], ['角色牌', base + '角色牌'], ['行动牌', base + '行动牌'], gameHelp('gs')]];
  const list = /(角色|行动).*(牌|卡)/.test(text);
  const role = text.includes('角色');
  const result = await queryMihoyoApi({
    userId: event.UserId,
    game: 'gs',
    ...(list
      ? { api: 'gcgCardList' as const, query: { need_avatar: String(role), need_action: String(!role), need_map: 'false' } }
      : { api: 'deckList' as const })
  });

  if (!result.success) return sendCard(event, false, actions, '[七圣召唤] ' + result.message);
  const uid = result.uid ?? '';

  async function reply(data: SevenData, cmd: string, lines: string[]) {
    if (data.kind === '牌组列表')
      await prepareIcons(
        data.decks.flatMap(deck => deck.avatar_cards ?? []),
        'characterCard'
      );
    else
      await Promise.all([
        prepareIcons(data.cards, data.kind === '角色牌' ? 'characterCard' : 'actionCard'),
        data.kind === '牌组详情' && prepareIcons(data.deck.avatar_cards ?? [], 'characterCard')
      ]);
    const fallback = ['七圣召唤 · ' + data.kind + ' ' + data.page + '/' + data.pages, ...lines].join('\n');

    return sendCard(event, renderComponentIsHtmlToBuffer(SevenSaintsCard, { data }), [paging(base + cmd, data), ...actions], fallback);
  }
  if (list) {
    const cards = (result.data?.card_list ?? (role ? result.data?.avatar_card_list : result.data?.action_card_list) ?? []) as PlayingCard[];
    const kind = role ? '角色牌' : '行动牌';
    const { page, pages, items } = paginate(cards, text, cardLimit);

    return reply({ uid, kind, page, pages, total: cards.length, cards: items }, kind, items.map(cardLine));
  }
  const decks = (result.data?.deck_list ?? []) as Deck[];
  const id = text.includes('列表') ? undefined : text.match(/\d+/)?.[0];

  if (!id) {
    const { items, page, pages } = paginate(decks, text, 6);

    return reply(
      { uid, kind: '牌组列表', page, pages, total: decks.length, decks: items },
      '牌组列表',
      items.map(d => d.id + '. ' + (d.name || '牌组') + ' ' + (d.avatar_cards ?? []).map(a => a.name).join('、'))
    );
  }
  const deck = decks.find(d => String(d.id) === id);

  if (!deck) return sendCard(event, false, actions, '无牌组' + id + '，请查看 ' + base + '牌组列表');
  const cards = deck.action_cards ?? [];
  const { items, page, pages } = paginate(cards, text.match(/页(\d+)$/)?.[1] ?? '', cardLimit);
  const player = [result.data?.nickname, result.data?.level ? 'Lv.' + result.data.level : ''].filter(Boolean).join(' · ');

  return reply({ uid, kind: '牌组详情', player, deck, cards: items, total: cards.length, page, pages }, '牌组' + id + '页', [
    deck.name || '牌组' + id,
    (deck.avatar_cards ?? []).map(a => a.name).join('、'),
    ...items.map(cardLine)
  ]);
};
function cardLine(c: PlayingCard) {
  return (c.name || '未知卡牌') + ' ×' + (c.num ?? 1);
}
