import React from 'react';
import { UnitBadge, RecordFrame, Grid, Portrait, Empty } from './RecordFrame.js';

import { paginate } from './shared.js';

export interface BuddyItem {
  id: number;
  icon?: string;
  avatar?: string;
  name_mi18n?: string;
  name: string;
  rarity: string;
  level: number;
  star: number;
}

export interface BuddyCardData {
  uid: string;
  list: BuddyItem[];
  command?: string;
}

export interface BuddyCardProps {
  data: BuddyCardData;
}
export function buddyPage({ list, command }: BuddyCardData) {
  const sorted = [...(list ?? [])].sort((a, b) => String(b.rarity).localeCompare(String(a.rarity)) || b.level - a.level || b.star - a.star);

  return paginate(sorted, command ?? '', 12);
}
export default function BuddyCard({ data }: BuddyCardProps) {
  const { items, page, pages } = buddyPage(data);

  return (
    <RecordFrame game='zzz' title='邦布图鉴' uid={data.uid}>
      <h2>
        已收集 {data.list?.length ?? 0} 只 {page} / {pages} 页
      </h2>
      {items.length ? (
        <Grid cols={4}>
          {items.map((b, i) => (
            <div key={i} className='agent' style={{ textAlign: 'center', padding: 8 }}>
              <div className='split'>
                <b className='tag' style={{ background: b.rarity === 'S' ? '#ffbd45' : '#c5acf8' }}>
                  {b.rarity}
                </b>
                <small>Lv.{b.level}</small>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', margin: '4px 0' }}>
                <Portrait src={b.icon ?? b.avatar} fallback={<UnitBadge name={b.name || b.name_mi18n} high={b.rarity === 'S'} size={125} buddy />} size={125} />
              </div>
              <b>{b.name || b.name_mi18n}</b>
              <div className='accent' style={{ fontSize: 18 }}>
                {'★'.repeat(Math.min(5, Math.max(0, b.star || 0)))}
              </div>
            </div>
          ))}
        </Grid>
      ) : (
        <Empty>暂无邦布记录</Empty>
      )}
    </RecordFrame>
  );
}
