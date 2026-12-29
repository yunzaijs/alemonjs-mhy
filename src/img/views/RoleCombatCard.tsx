import React from 'react';
import { RecordFrame, Metrics, Empty } from './RecordFrame.js';

export interface CombatRound {
  avatars: Array<{
    icon?: string;
    avatar_id: number;
    avatar_type: number;
    name: string;
    element: string;
    level: number;
    rarity: number;
  }>;
  choice_cards: Array<{ name: string; desc: string }>;
  buffs: Array<{ name: string; desc: string }>;
  round_id: number;
  is_get_medal: boolean;
}

export interface CombatDetail {
  rounds_data: CombatRound[];
  detail_stat: {
    difficulty_id: number;
    max_round_id: number;
    avatar_bonus_num: number;
    rent_cnt: number;
  };
  backup_avatars: Array<{ avatar_id: number; name: string; level: number; rarity: number }>;
}

export interface CombatSchedule {
  start_time: number;
  end_time: number;
  schedule_type: number;
  schedule_id: number;
  start_date_time: { year: string; month: string; day: string };
  end_date_time: { year: string; month: string; day: string };
}

export interface CombatStat {
  difficulty_id: number;
  max_round_id: number;
  heresy_count: number;
  avatar_bonus_num: number;
  rent_cnt: number;
  coin_num: number;
}

export interface RoleCombatData {
  uid: string;
  previous?: boolean;
  has_data: boolean;
  has_detail_data: boolean;
  data: Array<{
    has_data?: boolean;
    has_detail_data?: boolean;
    detail: CombatDetail;
    stat: CombatStat;
    schedule: CombatSchedule;
  }>;
}

export interface RoleCombatCardProps {
  data: RoleCombatData;
}
export default function RoleCombatCard({ data }: RoleCombatCardProps) {
  const run = data.has_data ? data.data?.[0] : undefined;
  const start = run?.schedule?.start_date_time;
  const end = run?.schedule?.end_date_time;
  const rounds = run?.detail?.rounds_data;

  return (
    <RecordFrame game='gs' title={data.previous ? '上期 · 幻想真境剧诗' : '幻想真境剧诗'} uid={data.uid}>
      <div className='battle'>
        {!run ? (
          <Empty>{data.previous ? '上期' : '本期'}暂无剧诗记录</Empty>
        ) : (
          <>
            <div className='box split' style={{ background: 'linear-gradient(115deg,#3b2c50,#693847)', color: '#ffe5af', marginBottom: 12 }}>
              <div>
                <b>✦ 剧场进度</b>
                <div style={{ fontSize: 19, marginTop: 6 }}>
                  {start && end && start.month + ' 月 ' + start.day + ' 日 — ' + end.month + ' 月 ' + end.day + ' 日'}
                </div>
              </div>
              <b style={{ fontSize: 40 }}>第 {run.stat.max_round_id} 幕</b>
            </div>
            <Metrics
              items={[
                ['异端值', run.stat.heresy_count],
                ['金币', run.stat.coin_num],
                ['助战次数', run.stat.rent_cnt]
              ]}
            />
            <h2>演出阵容</h2>
            {data.has_detail_data && rounds?.length ? (
              <div className='box'>
                {rounds.map(r => (
                  <div key={r.round_id} className='item row'>
                    <b className='tag'>第 {r.round_id} 幕</b>
                    <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(4,minmax(0,1fr))', gap: 5 }}>
                      {r.avatars?.length
                        ? r.avatars.map((a, i) => (
                            <div key={i} style={{ textAlign: 'center' }}>
                              {a.icon && (
                                <img
                                  data-optional-image=''
                                  src={a.icon}
                                  style={{
                                    width: 54,
                                    height: 54,
                                    display: 'block',
                                    objectFit: 'contain',
                                    margin: '0 auto',
                                    borderRadius: '50%',
                                    background: '#fffa'
                                  }}
                                />
                              )}
                              <small>{a.name}</small>
                            </div>
                          ))
                        : '暂无阵容'}
                    </div>
                    {r.is_get_medal && <b className='accent'>✦ 勋章</b>}
                  </div>
                ))}
              </div>
            ) : (
              <Empty>暂无可展示的分幕记录</Empty>
            )}
          </>
        )}
      </div>
    </RecordFrame>
  );
}
