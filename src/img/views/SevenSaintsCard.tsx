import React from 'react';
import { RecordFrame, Grid, Empty } from './RecordFrame.js';
import { UI_ICONS } from '@src/assets/img/index.js';

export type PlayingCard = { name?: string; num?: number; icon?: string };
export type Deck = { id: number; name?: string; avatar_cards?: PlayingCard[]; action_cards?: PlayingCard[] };
export type SevenData = { uid: string; page: number; pages: number; total: number } & (
  | { kind: '角色牌' | '行动牌'; cards: PlayingCard[] }
  | { kind: '牌组列表'; decks: Deck[] }
  | { kind: '牌组详情'; deck: Deck; cards: PlayingCard[]; player: string }
);

function Cards({ cards, offset = 0 }: { cards: PlayingCard[]; offset?: number }) {
  return cards.length ? (
    <Grid>
      {cards.map((c, i) => (
        <div className='box row' key={i} style={{ padding: '9px 12px', gap: 10 }}>
          {c.icon ? (
            <img data-optional-image='' src={c.icon} width={52} height={66} style={{ objectFit: 'contain', flexShrink: 0 }} />
          ) : (
            <span className='accent' style={{ fontSize: 18 }}>
              {String(offset + i + 1).padStart(2, '0')}
            </span>
          )}
          <b style={{ flex: 1, fontSize: 23, overflowWrap: 'anywhere' }}>{c.name || '未知卡牌'}</b>
          <b className='tag'>×{c.num ?? 1}</b>
        </div>
      ))}
    </Grid>
  ) : (
    <Empty>暂无卡牌数据</Empty>
  );
}
export default function SevenSaintsCard({ data: d }: { data: SevenData }) {
  const detail = d.kind === '牌组详情';

  return (
    <RecordFrame game='gs' title={'七圣召唤 · ' + d.kind} uid={d.uid}>
      {detail && (
        <>
          <div className='box row' style={{ overflowWrap: 'anywhere' }}>
            <img src={UI_ICONS.tcg} width={76} />
            <div style={{ flex: 1 }}>
              <b>{d.deck.name || '牌组 ' + d.deck.id}</b>
              <div>
                <small>{d.player}</small>
              </div>
            </div>
            <span className='tag'>编号 {d.deck.id}</span>
          </div>
          <h2>角色牌</h2>
          {d.deck.avatar_cards?.length ? (
            <Grid cols={3}>
              {d.deck.avatar_cards.map((a, i) => (
                <div
                  className='box'
                  key={i}
                  style={{ textAlign: 'center', background: 'linear-gradient(145deg,#3b4a6a,#222c45)', color: '#fff2d2', overflowWrap: 'anywhere' }}
                >
                  {a.icon ? (
                    <img data-optional-image='' src={a.icon} style={{ height: 145, width: '100%', objectFit: 'contain', display: 'block', marginBottom: 8 }} />
                  ) : (
                    <div style={{ fontSize: 18, color: '#e9c286' }}>✦ 0{i + 1} ✦</div>
                  )}
                  <b>{a.name || '未知'}</b>
                </div>
              ))}
            </Grid>
          ) : (
            <Empty>暂无角色牌</Empty>
          )}
        </>
      )}
      <h2>
        {detail ? '行动牌' : d.kind} · {d.total} 项
        <small style={{ marginLeft: 'auto' }}>
          第 {d.page} / {d.pages} 页
        </small>
      </h2>
      {d.kind === '牌组列表' ? (
        d.decks.length ? (
          <div className='grid'>
            {d.decks.map(deck => (
              <div className='box' key={deck.id} style={{ overflowWrap: 'anywhere' }}>
                <div className='row'>
                  <span className='tag'>{deck.id}</span>
                  <b style={{ flex: 1 }}>{deck.name || '未命名牌组'}</b>
                  {deck.avatar_cards
                    ?.slice(0, 3)
                    .map((a, j) =>
                      a.icon ? <img key={j} data-optional-image='' src={a.icon} style={{ height: 76, width: 54, objectFit: 'contain' }} /> : null
                    )}
                </div>
                <div style={{ marginTop: 8 }}>{deck.avatar_cards?.map(c => c.name).join(' · ') || '暂无角色牌'}</div>
                <small className='accent'>/原神七圣查询牌组{deck.id}</small>
              </div>
            ))}
          </div>
        ) : (
          <Empty>暂无牌组</Empty>
        )
      ) : (
        <Cards cards={d.cards} offset={(d.page - 1) * cardLimit} />
      )}
    </RecordFrame>
  );
}
export const cardLimit = 16;
