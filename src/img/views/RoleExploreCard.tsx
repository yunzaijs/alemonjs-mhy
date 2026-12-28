import React from 'react';
import { REGION_ICONS, UI_ICONS, ELEMENT_ICONS } from '@src/assets/img/index.js';
import { Grid, Metrics, RecordFrame, Portrait, Meter } from './RecordFrame.js';

export interface GsExploreData {
  game: 'gs';
  uid: string;
  stats: {
    achievement_number: number;
    avatar_number: number;
    luxurious_chest_number: number;
    precious_chest_number: number;
    exquisite_chest_number: number;
    common_chest_number: number;
    magic_chest_number: number;
    anemoculus_number: number;
    geoculus_number: number;
    electroculus_number: number;
    dendroculus_number: number;
    hydroculus_number: number;
    pyroculus_number: number;
  };
  homes: Array<{
    level: number;
    comfort_num: number;
    item_num: number;
    name: string;
  }>;
  world_explorations: Array<{
    name: string;
    exploration_percentage: number;
    level: number;
    offerings: Array<{ name: string; level: number }>;
  }>;
}

export interface SrExploreData {
  game: 'sr';
  uid: string;
  stats: {
    active_days: number;
    avatar_num: number;
    achievement_num: number;
    chest_num: number;
    abyss_process: string;
  };
}

export interface ZzzExploreData {
  game: 'zzz';
  uid: string;
  stats: {
    active_days: number;
    avatar_num: number;
    buddy_num: number;
    achievement_count: number;
    cur_period_zone_layer_count: number;
    world_level_name: string;
  };
}

export type RoleExploreData = GsExploreData | SrExploreData | ZzzExploreData;

export interface RoleExploreCardProps {
  data: RoleExploreData;
}
export default function RoleExploreCard({ data: d }: RoleExploreCardProps) {
  if (d.game === 'zzz')
    return (
      <RecordFrame
        game={d.game}
        uid={d.uid}
        title='绳匠档案'
        overview={
          <Metrics
            items={[
              ['活跃天数', d.stats.active_days],
              ['成就', d.stats.achievement_count],
              ['代理人', d.stats.avatar_num],
              ['邦布', d.stats.buddy_num]
            ]}
          />
        }
      >
        <div className='box'>
          <small>绳匠等级称号</small>
          <div className='big accent'>{d.stats.world_level_name || '暂无称号'}</div>
        </div>
        <h2>式舆防卫战</h2>
        <div className='box split'>
          本期进度<b className='accent'>第 {d.stats.cur_period_zone_layer_count} 层</b>
        </div>
      </RecordFrame>
    );
  if (d.game === 'sr')
    return (
      <RecordFrame
        game={d.game}
        uid={d.uid}
        title='开拓档案'
        overview={
          <Metrics
            items={[
              ['活跃天数', d.stats.active_days],
              ['成就', d.stats.achievement_num],
              ['宝箱', d.stats.chest_num],
              ['角色', d.stats.avatar_num]
            ]}
          />
        }
      >
        <h2>忘却之庭</h2>
        <div className='box split'>
          通关进度<b>{d.stats.abyss_process || '暂无记录'}</b>
        </div>
      </RecordFrame>
    );
  const s = d.stats;
  const chests = [s.luxurious_chest_number, s.precious_chest_number, s.exquisite_chest_number, s.common_chest_number, s.magic_chest_number];
  const eyes = [s.anemoculus_number, s.geoculus_number, s.electroculus_number, s.dendroculus_number, s.hydroculus_number, s.pyroculus_number];

  return (
    <RecordFrame
      game='gs'
      title='世界探索'
      uid={d.uid}
      overview={
        <Metrics
          items={[
            ['累计宝箱', chests.reduce((a, b) => a + (b || 0), 0)],
            ['成就', s.achievement_number],
            ['角色', s.avatar_number]
          ]}
        />
      }
    >
      {!!d.world_explorations?.length && (
        <>
          <h2>地区探索度</h2>
          <Grid>
            {d.world_explorations?.map(w => (
              <div className='region' key={w.name}>
                <div className='row'>
                  <div style={{ background: '#ffffff10', borderRadius: '50%', padding: 6 }}>
                    <Portrait fallback={REGION_ICONS[w.name] || UI_ICONS.guide} size={44} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className='split'>
                      <b>{w.name}</b>
                      <b className='accent'>{w.exploration_percentage / 10}%</b>
                    </div>
                    <Meter value={w.exploration_percentage / 10} />
                  </div>
                </div>
                {!!w.level && <small>声望 Lv.{w.level}</small>}
                {w.offerings?.map(o => (
                  <small key={o.name}>
                    {' '}
                    · {o.name} {o.level}
                  </small>
                ))}
              </div>
            ))}
          </Grid>
        </>
      )}
      <h2>神瞳收藏</h2>
      <Grid cols={3}>
        {['风', '岩', '雷', '草', '水', '火'].map((v, i) => (
          <div key={v} className='box split'>
            <img width='34' src={ELEMENT_ICONS[v]} />
            {v}
            <b>{eyes[i] ?? '—'}</b>
          </div>
        ))}
      </Grid>
      <h2>宝箱统计</h2>
      <Metrics items={['华丽', '珍贵', '精致', '普通', '奇馈'].map((n, i) => [n, chests[i]])} />
      {!!d.homes?.length && (
        <>
          <h2>尘歌壶</h2>
          {d.homes.map(h => (
            <div className='box split' key={h.name}>
              <b>
                {h.name} Lv.{h.level}
              </b>
              <span>
                仙力 {h.comfort_num} · 摆设 {h.item_num}
              </span>
            </div>
          ))}
        </>
      )}
    </RecordFrame>
  );
}
