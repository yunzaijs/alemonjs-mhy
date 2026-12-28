import React from 'react';
import { NameBadge, UnitBadge, Grid, Metrics, RecordFrame, Portrait, Empty, Meter } from './RecordFrame.js';
import { REGION_ICONS, UI_ICONS, ELEMENT_ICONS } from '@src/assets/img/index.js';

export interface GsIndexData {
  game: 'gs';
  uid: string;
  stats: {
    active_day_number: number;
    achievement_number: number;
    anemoculus_number: number;
    geoculus_number: number;
    electroculus_number: number;
    dendroculus_number: number;
    avatar_number: number;
    spiral_abyss: string;
    luxurious_chest_number: number;
    precious_chest_number: number;
    exquisite_chest_number: number;
    common_chest_number: number;
    magic_chest_number: number;
  };
  avatars: Array<{
    id: number;
    icon?: string;
    avatar_icon?: string;
    image_url?: string;
    role_square_url?: string;
    name: string;
    level: number;
    rarity: number;
    weapon?: { name: string; level: number; icon?: string; affix_level?: number };
    fetter: number;
    element: string;
    actived_constellation_num: number;
  }>;
  world_explorations: Array<{
    name: string;
    exploration_percentage: number;
    level: number;
  }>;
}

export interface SrIndexData {
  game: 'sr';
  uid: string;
  stats: {
    active_days: number;
    avatar_num: number;
    achievement_num: number;
    chest_num: number;
    abyss_process: string;
  };
  avatar_list: Array<{
    id: number;
    icon?: string;
    avatar_icon?: string;
    image_url?: string;
    role_square_url?: string;
    name: string;
    level: number;
    rarity: number;
    rank: number;
    element: string;
  }>;
}

export interface ZzzIndexData {
  game: 'zzz';
  uid: string;
  stats: {
    active_days: number;
    avatar_num: number;
    buddy_num: number;
    achievement_count: number;
    cur_period_zone_layer_count: number;
  };
  avatar_list: Array<{
    id: number;
    icon?: string;
    avatar_icon?: string;
    image_url?: string;
    role_square_url?: string;
    name_mi18n: string;
    full_name_mi18n: string;
    level: number;
    rarity: string;
    rank: number;
    element_type: number;
    camp_name_mi18n: string;
  }>;
}

export type PlayerIndexData = GsIndexData | SrIndexData | ZzzIndexData;

export interface PlayerIndexCardProps {
  data: PlayerIndexData & { role?: { nickname?: string; level?: number; region_name?: string; avatar?: string } };
}

export function featured(d: PlayerIndexData) {
  const gs = d.game === 'gs';
  const roster = gs ? d.avatars : d.avatar_list;

  return [...(roster ?? [])].sort((a, b) => b.level - a.level || Number(b.rarity) - Number(a.rarity)).slice(0, d.game === 'zzz' ? 12 : 10);
}
export default function PlayerIndexCard({ data: d }: PlayerIndexCardProps) {
  const gs = d.game === 'gs';
  const title = d.role?.nickname || (d.game === 'zzz' ? '代理人名片' : '角色名片');
  const cards = featured(d).map(a => ({
    name: 'name_mi18n' in a ? a.name_mi18n || a.full_name_mi18n || ('name' in a ? String(a.name) : '未知') : a.name,
    src: a.icon ?? (a.avatar_icon || a.role_square_url || a.image_url),
    fallback: gs && 'element' in a && ELEMENT_ICONS[a.element],
    rank: 'actived_constellation_num' in a ? a.actived_constellation_num + ' 命' : (a.rank ?? 0) + (d.game === 'sr' ? ' 星魂' : ' 影画'),
    level: a.level,
    rarity: a.rarity,
    fetter: 'fetter' in a ? a.fetter : undefined,
    weapon: gs && 'weapon' in a ? a.weapon : undefined,
    element: gs && 'element' in a ? a.element : undefined
  }));
  const lead = cards[0];

  return (
    <RecordFrame
      title={title}
      portrait={d.role?.avatar || lead?.src}
      level={d.role?.level}
      server={d.role?.region_name}
      game={d.game}
      uid={d.uid}
      overview={
        <Metrics
          items={
            gs
              ? [
                  ['活跃天数', d.stats.active_day_number],
                  ['成就', d.stats.achievement_number],
                  ['角色', d.stats.avatar_number],
                  ['深渊', d.stats.spiral_abyss]
                ]
              : d.game === 'sr'
                ? [
                    ['活跃天数', d.stats.active_days],
                    ['成就', d.stats.achievement_num],
                    ['角色', d.stats.avatar_num],
                    ['宝箱', d.stats.chest_num]
                  ]
                : [
                    ['活跃天数', d.stats.active_days],
                    ['成就', d.stats.achievement_count],
                    ['代理人', d.stats.avatar_num],
                    ['邦布', d.stats.buddy_num]
                  ]
          }
        />
      }
    >
      <h2>
        {d.game === 'zzz' ? '我的代理人' : '我的角色'}
        {lead && <small style={{ marginLeft: 'auto', fontWeight: 500 }}>等级前 {cards.length} 位</small>}
      </h2>
      {!lead ? (
        <Empty>暂无公开角色</Empty>
      ) : d.game === 'zzz' ? (
        <Grid cols={4}>
          {cards.map((a, i) => (
            <div className='agent unit' key={i}>
              <Portrait src={a.src} fallback={<UnitBadge name={a.name} high={a.rarity === 'S' || Number(a.rarity) === 5} size={160} />} size={160} />
              <b className='rank' style={{ color: a.rarity === 'S' ? '#ff9100' : '#e275ff' }}>
                {a.rarity}
              </b>
              <span className='cinema'>{a.rank}</span>
              <div className='unitName'>
                <b className='cut'>{a.name}</b>
                <small>Lv.{a.level}</small>
              </div>
            </div>
          ))}
        </Grid>
      ) : (
        <>
          <div className='faces'>
            {cards.map((a, i) => (
              <Portrait
                key={i}
                src={a.src}
                fallback={a.fallback || <NameBadge name={a.name} high={Number(a.rarity) === 5} />}
                size={Math.min(79, Math.floor(655 / cards.length))}
              />
            ))}
          </div>
          <div className='box focusRole'>
            <div className='row'>
              <strong style={{ fontSize: 29 }}>{lead.name}</strong>
              {lead.element && ELEMENT_ICONS[lead.element] && <img src={ELEMENT_ICONS[lead.element]} width={30} />}
              <span className='tag'>Lv.{lead.level}</span>
              <span className='tag'>{lead.rank}</span>
              {lead.fetter !== undefined && (
                <b className='accent' style={{ marginLeft: 'auto' }}>
                  好感 {lead.fetter}
                </b>
              )}
            </div>
            {lead.weapon?.name && (
              <div className='row equipment'>
                <Portrait src={lead.weapon.icon} fallback={UI_ICONS.weapon} size={73} />
                <b>{lead.weapon.name}</b>
                <span>Lv.{lead.weapon.level}</span>
                {typeof lead.weapon.affix_level === 'number' && <small>精炼 {lead.weapon.affix_level} 阶</small>}
              </div>
            )}
            {cards.length > 1 && (
              <div className='listSheet'>
                {cards.slice(1).map((a, i) => (
                  <div key={i}>
                    <b className='cut'>{a.name}</b>
                    <span>Lv.{a.level}</span>
                    <span>{a.rank}</span>
                    {a.fetter !== undefined && <small>好感 {a.fetter}</small>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
      {gs && !!d.world_explorations?.length && (
        <>
          <h2>世界探索</h2>
          <Grid>
            {[...d.world_explorations]
              .sort((a, b) => b.exploration_percentage - a.exploration_percentage)
              .slice(0, 8)
              .map(w => (
                <div className='region row' key={w.name}>
                  {REGION_ICONS[w.name] && <img src={REGION_ICONS[w.name]} width={60} />}
                  <div style={{ flex: 1 }}>
                    <div className='split'>
                      {w.name}
                      <b>{w.exploration_percentage / 10}%</b>
                    </div>
                    <Meter value={w.exploration_percentage / 10} />
                  </div>
                </div>
              ))}
          </Grid>
        </>
      )}
      {!gs && (
        <div className='box split' style={{ marginTop: 12 }}>
          <span>{d.game === 'sr' ? '忘却之庭' : '式舆防卫战'}</span>
          <b>{d.game === 'sr' ? d.stats.abyss_process : '第 ' + d.stats.cur_period_zone_layer_count + ' 层'}</b>
        </div>
      )}
    </RecordFrame>
  );
}
