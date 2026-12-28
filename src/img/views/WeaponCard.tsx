import React from 'react';
import { RecordFrame, Grid, Portrait, Empty, Metrics } from './RecordFrame.js';

import { paginate } from './shared.js';

export interface AvatarWeapon {
  id: number;
  name: string;
  icon: string;
  type_name: string;
  rarity: number;
  level: number;
  affix_level: number;
}

export interface AvatarInfo {
  id: number;
  name: string;
  rarity: number;
  level: number;
  weapon: AvatarWeapon;
}

export interface WeaponCardData {
  uid: string;
  avatars: AvatarInfo[];
  filterText: string;
}

export interface WeaponCardProps {
  data: WeaponCardData;
}
export function weaponPage({ avatars, filterText }: WeaponCardData) {
  const rarity = /五星|5星/.test(filterText) ? 5 : /四星|4星/.test(filterText) ? 4 : 0;
  const all = (avatars ?? []).filter(a => a.weapon?.rarity > 1);
  const sorted = all
    .filter(a => !rarity || a.weapon.rarity === rarity)
    .sort(({ weapon: a }, { weapon: b }) => b.rarity - a.rarity || b.level - a.level || b.affix_level - a.affix_level);

  return { ...paginate(sorted, filterText), all, rarity, total: sorted.length };
}
export default function WeaponCard({ data }: WeaponCardProps) {
  const { items, page, pages, all, rarity, total } = weaponPage(data);

  return (
    <RecordFrame
      game='gs'
      title='武器图鉴'
      uid={data.uid}
      overview={
        <Metrics
          items={[
            ['已装备', all.length],
            ['五星', all.filter(a => a.weapon.rarity === 5).length],
            ['四星', all.filter(a => a.weapon.rarity === 4).length]
          ]}
        />
      }
    >
      <h2>
        {rarity ? rarity + ' 星' : '全部武器'} · {total} 件 {page} / {pages} 页
      </h2>
      {items.length ? (
        <Grid>
          {items.map(({ weapon: w, name, id }) => (
            <div key={id} className='box row' style={{ padding: 13 }}>
              <div style={{ borderRadius: 10, overflow: 'hidden', background: w.rarity === 5 ? '#bc8854' : w.rarity === 4 ? '#9272b4' : '#5b91b5' }}>
                <Portrait
                  src={w.icon}
                  fallback={
                    <div
                      style={{
                        display: 'grid',
                        placeItems: 'center',
                        height: '100%',
                        color: '#fff',
                        background: 'linear-gradient(140deg,#fff2,#0003)',
                        border: '4px double #ffefc988',
                        fontWeight: 800,
                        fontSize: 22
                      }}
                    >
                      {w.type_name ||
                        Array.from(w.name || '武器')
                          .slice(0, 2)
                          .join('')}
                    </div>
                  }
                  size={82}
                />
              </div>
              <div style={{ flex: 1 }}>
                <b style={{ display: 'block', overflowWrap: 'anywhere', lineHeight: 1.3 }}>{w.name}</b>
                <div style={{ color: w.rarity === 5 ? '#a9691c' : w.rarity === 4 ? '#7745ad' : '#276ba2', fontSize: 19 }}>
                  {'★'.repeat(w.rarity)} · 精{w.affix_level}
                </div>
                <small>
                  Lv.{w.level} · {name}
                </small>
              </div>
            </div>
          ))}
        </Grid>
      ) : (
        <Empty>暂无符合条件的武器</Empty>
      )}
    </RecordFrame>
  );
}
