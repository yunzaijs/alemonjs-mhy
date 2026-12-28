import React from 'react';
import { RecordFrame, Meter, Portrait } from './RecordFrame.js';
import { UI_ICONS, SR_ICONS } from '@src/assets/img/index.js';

import mora from '@src/assets/img/icon/mora.webp';
import railPass from '@src/assets/img/icon/pass.webp';
import specialPass from '@src/assets/img/icon/special-pass.webp';
interface LedgerGroupItem {
  action_id?: number;
  action?: string;
  action_name: string;
  num: number;
  percent: number;
}

export interface GsLedgerData {
  game: 'gs';
  uid: string;
  data_month: number;
  month_data: {
    current_primogems: number;
    current_mora: number;
    last_primogems: number;
    last_mora: number;
    primogem_rate: number;
    mora_rate: number;
    group_by: LedgerGroupItem[];
  };
  day_data: {
    current_primogems: number;
    current_mora: number;
  };
}

export interface SrLedgerData {
  game: 'sr';
  uid: string;
  data_month: string;
  month_data: {
    current_hcoin: number;
    current_rails_pass: number;
    last_hcoin: number;
    last_rails_pass: number;
    hcoin_rate: number;
    rails_rate: number;
    group_by: LedgerGroupItem[];
  };
  day_data: {
    current_hcoin: number;
    current_rails_pass: number;
  };
}

export type LedgerData = GsLedgerData | SrLedgerData;

export interface LedgerCardProps {
  data: LedgerData;
}
export default function LedgerCard({ data: d }: LedgerCardProps) {
  const gs = d.game === 'gs';
  const [main, other] = gs ? ['原石', '摩拉'] : ['星琼', '通票'];
  const m = d.month_data;
  const [current, last, rate, second, previous, change] =
    d.game === 'gs'
      ? [
          d.month_data.current_primogems,
          d.month_data.last_primogems,
          d.month_data.primogem_rate,
          d.month_data.current_mora,
          d.month_data.last_mora,
          d.month_data.mora_rate
        ]
      : [
          d.month_data.current_hcoin,
          d.month_data.last_hcoin,
          d.month_data.hcoin_rate,
          d.month_data.current_rails_pass,
          d.month_data.last_rails_pass,
          d.month_data.rails_rate
        ];
  const delta = (v: number) => (Number.isFinite(v) ? (v > 0 ? '+' : '') + v + '%' : '—');
  const month = Number(String(d.data_month).slice(-2));

  return (
    <RecordFrame game={d.game} title={gs ? '旅行者札记' : '开拓月历'} uid={d.uid}>
      <h2>{month} 月共获得</h2>
      <div className='box invoice'>
        {[
          { label: main, total: current, prev: last, percent: rate },
          { label: other, total: second, prev: previous, percent: change }
        ].map((item, i) => (
          <div key={item.label}>
            <div className='income row'>
              {i === 0 ? (
                <Portrait fallback={gs ? UI_ICONS.primogem : SR_ICONS.jade} size={68} />
              ) : gs ? (
                <div style={{ width: 68, display: 'grid', placeItems: 'center' }}>
                  <img src={mora} alt='' style={{ width: 60, height: 60, borderRadius: '50%' }} />
                </div>
              ) : (
                <div style={{ position: 'relative', width: 68, height: 68, flexShrink: 0 }}>
                  <img
                    src={railPass}
                    alt=''
                    style={{ position: 'absolute', top: 0, right: 0, width: 45, height: 45, borderRadius: 10, boxShadow: '0 0 0 2px var(--paper)' }}
                  />
                  <img
                    src={specialPass}
                    alt=''
                    style={{ position: 'absolute', bottom: 0, left: 0, width: 45, height: 45, borderRadius: 10, boxShadow: '0 0 0 2px var(--paper)' }}
                  />
                </div>
              )}
              <b>{item.label}</b>
              <strong>{item.total?.toLocaleString() ?? '—'}</strong>
            </div>
            <div className='split muted' style={{ padding: '5px 18px 14px 84px' }}>
              上月 {item.prev?.toLocaleString() ?? '—'}
              <b className='accent'>较上月 {delta(item.percent)}</b>
            </div>
          </div>
        ))}
        {!gs && d.day_data && (
          <div className='item split'>
            <span>今日收入</span>
            <b>
              {d.day_data.current_hcoin} 星琼 · {d.day_data.current_rails_pass} 通票
            </b>
          </div>
        )}
        {gs && d.day_data && (
          <div className='item split'>
            <span>今日收入</span>
            <b>
              {d.day_data.current_primogems} 原石 · {d.day_data.current_mora?.toLocaleString()} 摩拉
            </b>
          </div>
        )}
      </div>
      <h2>{main}来源</h2>
      <div className='box'>
        {m.group_by?.length
          ? [...m.group_by]
              .sort((a, b) => b.num - a.num)
              .map((g, i) => (
                <div key={i} className='item'>
                  <div className='split'>
                    <b>{g.action_name || g.action}</b>
                    <span>
                      {g.num?.toLocaleString()} <b className='accent'>{g.percent}%</b>
                    </span>
                  </div>
                  <Meter value={g.percent} />
                </div>
              ))
          : '暂无来源明细'}
      </div>
    </RecordFrame>
  );
}
