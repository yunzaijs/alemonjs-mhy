import React from 'react';
import { RecordFrame, Metrics, Meter } from './RecordFrame';
import { UI_ICONS } from '@src/assets/img/index';
import { ledgerState, type ledgerHistory } from '@src/model/mihoyo/ledgerHistory';
import type { coinBalance } from '@src/model/mihoyo/sign';
type History = Exclude<Awaited<ReturnType<typeof ledgerHistory>>, string>;
type Balance = Extract<Awaited<ReturnType<typeof coinBalance>>, { balance: number }>;
const number = (n: number) => n.toLocaleString('zh-CN');

export function IncomeReport({ data: d }: { data: History }) {
  const sr = d.game === 'sr',
    coin = sr ? '星琼' : '原石',
    extra = sr ? '通票' : '摩拉';
  const valid = d.months.filter(m => m.amount !== undefined);
  const sum = (key: 'amount' | 'extra') => (valid.length ? number(valid.reduce((n, m) => n + (m[key] ?? 0), 0)) : '—');
  const peak = Math.max(1, ...valid.map(m => m.amount ?? 0));

  return (
    <RecordFrame
      game={d.game}
      title={coin + '统计'}
      caption={d.title + ' · 已收录月份'}
      uid={d.uid}
      overview={
        <Metrics
          items={[
            [coin + '合计', sum('amount')],
            [extra + '合计', sum('extra')],
            ['收录月份', valid.length + ' / ' + d.months.length]
          ]}
        />
      }
    >
      <h2>
        {sr ? '开拓月历' : '旅行者札记'}
        <small style={{ marginLeft: 'auto' }}>{d.title}</small>
      </h2>
      <div className='box'>
        <div style={{ display: 'grid', gridTemplateColumns: '145px 1fr 150px', textAlign: 'right', padding: '0 16px 12px' }}>
          <small style={{ textAlign: 'left' }}>月份</small>
          <small>{coin}收入</small>
          <small>{extra}收入</small>
        </div>
        {d.months.map(m => (
          <div key={m.year + '-' + m.month} className='item' style={{ display: 'grid', alignItems: 'center', gridTemplateColumns: '145px 1fr 150px' }}>
            <div>
              <b>
                {m.year}.{String(m.month).padStart(2, '0')}
              </b>
              {m.at && (
                <div>
                  <small style={{ display: 'block', fontSize: 17 }}>{ledgerState(m, m.at)}</small>
                  <small style={{ fontSize: 16 }}>
                    {m.stored ? '存于' : '更新'} {new Date(m.at + 28800000).toISOString().slice(5, 10)}
                  </small>
                </div>
              )}
            </div>
            {m.amount === undefined ? (
              <small style={{ textAlign: 'right' }}>未收录</small>
            ) : (
              <div style={{ textAlign: 'right' }}>
                <b className='accent' style={{ fontSize: 27 }}>
                  {number(m.amount)}
                </b>
                <Meter value={m.amount} max={peak} />
              </div>
            )}
            <b style={{ textAlign: 'right' }}>{m.extra === undefined ? '—' : number(m.extra)}</b>
          </div>
        ))}
      </div>
      <div className='muted' style={{ marginTop: 16 }}>
        北京时间 · 月中快照仅含采集时的累计收入，未收录月份不计入合计。
      </div>
    </RecordFrame>
  );
}
export function CoinReport({ data: d }: { data: Balance }) {
  return (
    <RecordFrame
      game='mhy'
      title='米游币任务'
      caption='米游社 · 今日进度'
      overview={
        <Metrics
          items={[
            ['当前余额', number(d.balance)],
            ['今日还可获取', number(d.left)]
          ]}
        />
      }
    >
      <h2>每日任务</h2>
      <div className='box'>
        <div className='row' style={{ background: 'linear-gradient(115deg,#166ede,#33b9ed)', color: 'white', padding: 24, borderRadius: 18, marginBottom: 14 }}>
          <img src={UI_ICONS.miyoushe} width={76} style={{ borderRadius: 16 }} />
          <div>
            <b style={{ fontSize: 32 }}>{d.left ? '还可获得 ' + d.left + ' 米游币' : '今日可领积分已用完'}</b>
            <div style={{ fontSize: 19 }}>余额与进度来自当前登录账号</div>
          </div>
        </div>
        {d.tasks.length ? (
          d.tasks.map((r, i) => (
            <div key={i} className='item'>
              <div className='split'>
                <b>{r.name}</b>
                <b style={{ color: r.done ? '#247959' : '#226ec4' }}>
                  {r.done ? '已完成' : r.current !== undefined && r.max !== undefined ? r.current + ' / ' + r.max : r.done === false ? '未完成' : '—'}
                </b>
              </div>
              {r.max !== undefined && r.max > 0 && r.current !== undefined && <Meter value={r.current} max={r.max} />}
            </div>
          ))
        ) : (
          <div className='item'>接口未提供任务明细</div>
        )}
      </div>
      <div className='muted' style={{ marginTop: 18 }}>
        仅查询任务状态，不会执行签到、浏览或点赞。
      </div>
    </RecordFrame>
  );
}
