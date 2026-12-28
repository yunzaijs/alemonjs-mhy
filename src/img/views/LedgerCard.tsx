import React from 'react';
import { RecordFrame, Meter, Portrait } from './RecordFrame.js';
import { UI_ICONS, SR_ICONS } from '@src/assets/img/index.js';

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
    'current_primogems' in m
      ? [m.current_primogems, m.last_primogems, m.primogem_rate, m.current_mora, m.last_mora, m.mora_rate]
      : [m.current_hcoin, m.last_hcoin, m.hcoin_rate, m.current_rails_pass, m.last_rails_pass, m.rails_rate];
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
                <div className='coin'>✦</div>
              ) : (
                <svg width='68' height='63' viewBox='0 0 68 63'>
                  <g transform='rotate(-27 34 30)' stroke='#564d47' strokeWidth='2'>
                    <path d='M5 12H63V24Q55 30 63 36V47H5V36Q13 30 5 24Z' fill='#b1c9dc' />
                    <path d='M13 17H54V42H13Z' fill='#eed3a5' />
                    <path d='M34 15L38 26L48 30L38 34L34 44L30 34L20 30L30 26Z' fill='#fff' />
                  </g>
                </svg>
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
