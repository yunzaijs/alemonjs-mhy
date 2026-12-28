import type { bh3Page } from '@src/model/mihoyo/bh3';
import React from 'react';
import type { Bh3Record } from '@src/model/mihoyo/types';
import { RecordFrame, Grid, Metrics, Portrait } from './RecordFrame.js';

export default function CaptainCard({ data: { uid, role, stats: s, preference } }: { data: Bh3Record & { uid: string } }) {
  const records = [
    ['深渊最高分', s?.abyss_score, s?.new_abyss ? [(s.new_abyss.level ?? '—') + ' 段', (s.new_abyss.cup_number ?? '—') + ' 杯'].join(' · ') : ''],
    ['记忆战场', s?.battle_field_score, s?.battle_field_ranking_percentage !== undefined ? '前 ' + s.battle_field_ranking_percentage + '%' : ''],
    ['逐光最高分', s?.god_war_max_challenge_score, s?.god_war_max_punish_level !== undefined ? '难度 ' + s.god_war_max_punish_level : ''],
    ['综合评价', preference?.comprehensive_score, preference?.comprehensive_rating]
  ] as const;

  return (
    <RecordFrame game='bh3' title={role?.nickname || '舰长档案'} uid={uid} server={role?.region} level={role?.level}>
      <Metrics
        items={[
          ['活跃天数', s?.active_day_number],
          ['成就', s?.achievement_number],
          ['服装', s?.suit_number],
          ['人偶', s?.elf_number]
        ]}
      />
      <h2>舰长收藏</h2>
      <Grid cols={3}>
        {[
          ['装甲', s?.armor_number, 'SSS', s?.sss_armor_number],
          ['武器', s?.weapon_number, '五星', s?.five_star_weapon_number],
          ['圣痕', s?.stigmata_number, '五星', s?.five_star_stigmata_number]
        ].map(([label, count, rank, n]) => (
          <div key={label} className='box'>
            <div className='split'>
              <b>{label}</b>
              <strong className='accent' style={{ fontSize: 30 }}>
                {count ?? '—'}
              </strong>
            </div>
            <small>
              {rank} · {n ?? '—'}
            </small>
          </div>
        ))}
      </Grid>
      {records.some(([, value, desc]) => value !== undefined || desc) && (
        <>
          <h2>挑战与评价</h2>
          <Grid>
            {records.map(([name, value, desc]) =>
              value !== undefined || desc ? (
                <div className='box' key={name}>
                  <div className='split'>
                    <b>{name}</b>
                    {desc && <span className='tag'>{desc}</span>}
                  </div>
                  <strong className='accent' style={{ fontSize: 36 }}>
                    {value?.toLocaleString() ?? '—'}
                  </strong>
                </div>
              ) : null
            )}
          </Grid>
        </>
      )}
    </RecordFrame>
  );
}

export function SuitList({ data }: { data: ReturnType<typeof bh3Page> & { uid: string } }) {
  return (
    <RecordFrame game='bh3' title='女武神装甲' uid={data.uid}>
      <h2>
        装备一览
        <small style={{ marginLeft: 'auto' }}>
          第 {data.page} / {data.pages} 页
        </small>
      </h2>
      <Grid cols={1}>
        {data.suits.map(({ name, icon, level, star, gear }, i) => {
          return (
            <div className='box row' key={i}>
              <Portrait
                size={86}
                src={icon}
                fallback={
                  <b style={{ display: 'grid', placeItems: 'center', background: 'var(--line)', height: '100%', borderRadius: 14 }}>
                    {String((data.page - 1) * 8 + i + 1).padStart(2, '0')}
                  </b>
                }
              />
              <div style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                <b>{name}</b>
                <span className='tag'>{level}</span> {star && <b className='accent'>{star}</b>}
                <div style={{ fontSize: 20, lineHeight: 1.55, marginTop: 6 }}>{gear}</div>
              </div>
            </div>
          );
        })}
      </Grid>
    </RecordFrame>
  );
}
