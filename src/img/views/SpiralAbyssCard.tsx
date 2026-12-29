import React from 'react';
import { RecordFrame, Metrics, Portrait, Empty } from './RecordFrame.js';
import { UI_ICONS, SR_ICONS } from '@src/assets/img/index.js';

export interface GsAbyssData {
  game: 'gs';
  selectedFloor?: number;
  uid: string;
  schedule_id: number;
  start_time: string;
  end_time: string;
  total_battle_times: number;
  total_win_times: number;
  max_floor: string;
  total_star: number;
  damage_rank: Array<{ avatar_icon: string; value: number }>;
  take_damage_rank: Array<{ avatar_icon: string; value: number }>;
  defeat_rank: Array<{ avatar_icon: string; value: number }>;
  normal_skill_rank: Array<{ avatar_icon: string; value: number }>;
  energy_skill_rank: Array<{ avatar_icon: string; value: number }>;
  floors: Array<{
    index: number;
    star: number;
    max_star: number;
    levels: Array<{
      index: number;
      star: number;
      max_star: number;
      battles: Array<{
        index: number;
        avatars: Array<{ id: number; icon: string; level: number; rarity: number }>;
      }>;
    }>;
  }>;
}

export interface SrAbyssData {
  fiction?: boolean;
  game: 'sr';
  uid: string;
  schedule_id: number;
  begin_time: { year: string; month: string; day: string };
  end_time: { year: string; month: string; day: string };
  star_num?: number;
  battle_num?: number;
  total_stars?: number;
  max_floor: string;
  total_battles?: number;
  has_data: boolean;
  all_floor_detail: Array<{
    name: string;
    star_num: number;
    round_num: number;
    node_3?: { score?: number | string; avatars: Array<{ id: number; icon?: string; name?: string; level: number }> };
    node_1: { score?: number | string; avatars: Array<{ id: number; name?: string; icon?: string; level: number; rarity: number }> };
    node_2: { score?: number | string; avatars: Array<{ id: number; name?: string; icon?: string; level: number; rarity: number }> };
  }>;
}

export function highFloors(d: GsAbyssData) {
  return (d.floors ?? [])
    .filter(f => (d.selectedFloor ? f.index === d.selectedFloor : f.index >= 9))
    .map(f => {
      const rooms = (f.levels ?? []).filter(l => l.battles?.length);

      return { floor: f, battles: rooms.at(-1), rooms: d.selectedFloor ? rooms : rooms.slice(-1) };
    });
}
export type SpiralAbyssData = GsAbyssData | SrAbyssData;

export interface SpiralAbyssCardProps {
  data: SpiralAbyssData & { previous?: boolean; page?: number; pages?: number };
}
function fictionScore(floor: SrAbyssData['all_floor_detail'][number]) {
  const scores = [floor.node_1?.score, floor.node_2?.score, floor.node_3?.score]
    .filter(v => v !== undefined && v !== null)
    .map(Number)
    .filter(Number.isFinite);

  return scores.length ? scores.reduce((total, value) => total + value, 0).toLocaleString() + ' 分' : '暂无得分';
}
function Squad({ label, team, sr = false }: { label: string; team: Array<{ id: number; name?: string; icon?: string; level: number }>; sr?: boolean }) {
  if (!team?.length) return null;

  return (
    <div className='row' style={{ marginTop: 14, display: 'grid', gap: 6, gridTemplateColumns: '76px repeat(' + team.length + ',minmax(0,1fr))' }}>
      <small style={{ flexShrink: 0 }}>{label}</small>
      {team.map(a => (
        <div key={a.id} className='row' style={{ gap: 4 }}>
          {a.icon && <Portrait size={38} src={a.icon} fallback={sr ? SR_ICONS.avatar : UI_ICONS.role} />}
          <small
            style={{
              fontSize: 19,
              lineHeight: 1.25,
              overflowWrap: 'anywhere',
              textAlign: 'center',
              ...(!a.icon && { width: '100%', background: '#ffffff10', padding: '5px 0', borderRadius: 6 })
            }}
          >
            {a.name || (a.level ? 'Lv.' + a.level : '—')}
          </small>
        </div>
      ))}
    </div>
  );
}
export default function SpiralAbyssCard({ data: d }: SpiralAbyssCardProps) {
  const title = d.game === 'gs' ? '深境螺旋' : d.fiction ? '虚构叙事' : '忘却之庭 · 混沌回忆';

  return (
    <RecordFrame game={d.game} title={title} uid={d.uid}>
      <div className='battle'>
        <h2>{d.previous ? '上期' : '本期'}战绩</h2>
        {d.game === 'gs' ? (
          <>
            <Metrics
              items={[
                ['最深进度', d.max_floor || '—'],
                ['渊星', d.total_star],
                ['战斗次数', d.total_battle_times],
                ['胜利次数', d.total_win_times]
              ]}
            />
            {!!d.damage_rank?.length && (
              <div className='box split' style={{ marginTop: 12 }}>
                最高单次伤害<b className='accent'>{d.damage_rank[0].value.toLocaleString()}</b>
              </div>
            )}
            <h2>{d.selectedFloor ? '第 ' + d.selectedFloor + ' 层 · 分间战绩' : '高层记录'}</h2>
            {d.selectedFloor && !highFloors(d).length && <Empty>该期没有此层挑战记录</Empty>}
            <GridRows>
              {highFloors(d).map(({ floor: f, rooms }) => {
                return (
                  <div key={f.index} className='box'>
                    <div className='split'>
                      <b>第 {f.index} 层</b>
                      <b className='accent'>
                        {f.star} / {f.max_star} ✦
                      </b>
                    </div>
                    {!!f.levels?.length && (
                      <div className='row' style={{ marginTop: 10 }}>
                        {f.levels.map(l => (
                          <small key={l.index}>
                            第 {l.index} 间 {l.star} ★
                          </small>
                        ))}
                      </div>
                    )}
                    {d.selectedFloor && !rooms.length && <small>暂无分间阵容</small>}
                    {rooms.flatMap(battles =>
                      battles.battles.map(b => (
                        <Squad key={battles.index + '-' + b.index} label={battles.index + '间' + (b.index === 1 ? '上半' : '下半')} team={b.avatars} />
                      ))
                    )}
                  </div>
                );
              })}
            </GridRows>
          </>
        ) : !d.has_data && !d.all_floor_detail?.length ? (
          <Empty>暂无挑战记录</Empty>
        ) : (
          <>
            <Metrics
              items={[
                ['最高关卡', d.max_floor || '—'],
                ['星数', d.star_num ?? d.total_stars],
                ['挑战次数', d.battle_num ?? d.total_battles]
              ]}
            />
            <h2>
              关卡详情
              {(d.pages ?? 1) > 1 && (
                <small style={{ marginLeft: 'auto' }}>
                  第 {d.page} / {d.pages} 页
                </small>
              )}
            </h2>
            <GridRows>
              {d.all_floor_detail?.map((floor, i) => (
                <div key={i} className='box'>
                  <div className='split'>
                    <b>{floor.name}</b>
                    <span className='accent'>
                      {d.fiction ? fictionScore(floor) : floor.round_num + ' 轮'} {floor.star_num} ★
                    </span>
                  </div>
                  <Squad label='上半' team={floor.node_1?.avatars} sr />
                  <Squad label='下半' team={floor.node_2?.avatars} sr />
                  {floor.node_3 && <Squad label='第三队' team={floor.node_3.avatars} sr />}
                </div>
              ))}
            </GridRows>
          </>
        )}
      </div>
    </RecordFrame>
  );
}
function GridRows({ children }: { children: React.ReactNode }) {
  return React.Children.count(children) ? <div className='grid'>{children}</div> : <Empty>暂无关卡明细</Empty>;
}
