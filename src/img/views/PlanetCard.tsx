import React from 'react';
import { residents } from '@src/assets/img/stickers.js';
import { Portrait, RecordFrame, Grid, Metrics, Empty } from './RecordFrame.js';
import type { Planet } from '@src/model/mihoyo/planet';

export default function PlanetCard({ data }: { data: { planet: Planet; cmd: string } }) {
  const { planet: p, cmd } = data;
  const overview = !['居邻', '收藏', '图鉴进度'].includes(cmd);
  const colors = ['#eb914b', '#69a753', '#d2677f', '#34a99f', '#9369c0', '#4789be'];

  return (
    <RecordFrame game='hyg' title={p.name} uid={p.uid} server={[p.galaxy, p.land].filter(Boolean).join(' · ')}>
      {overview && (
        <Metrics
          items={[
            ['入住天数', p.days],
            ['露卡树等级', p.tree],
            ['房屋评分', p.house],
            ['入住居邻', p.neighbors?.length]
          ]}
        />
      )}
      {(overview || cmd === '居邻') && (
        <>
          <h2>入住居邻{p.neighbors && <small style={{ marginLeft: 'auto' }}>{p.neighbors.length} 位</small>}</h2>
          {p.neighbors?.length ? (
            <Grid cols={3}>
              {p.neighbors.map((n, i) => (
                <div className='box row' key={i} style={{ padding: '13px 12px', gap: 10, overflowWrap: 'anywhere' }}>
                  <Portrait
                    size={58}
                    src={n.icon}
                    fallback={
                      residents.get(n.name) ?? (
                        <b
                          style={{
                            background: colors[i % 6],
                            color: 'white',
                            borderRadius: '50%',
                            display: 'grid',
                            placeItems: 'center',
                            width: 58,
                            height: 58,
                            flexShrink: 0,
                            boxShadow: 'inset 0 -4px #0001'
                          }}
                        >
                          {Array.from(n.name)[0]}
                        </b>
                      )
                    }
                  />
                  <div>
                    <b>{n.name}</b>
                    {cmd === '居邻' && <div style={{ color: '#a14a57', fontSize: 19 }}>♥ {n.favor ?? '—'}</div>}
                  </div>
                </div>
              ))}
            </Grid>
          ) : (
            <Empty>{p.neighbors ? '暂无居邻' : '居邻数据暂不可用'}</Empty>
          )}
        </>
      )}
      {cmd !== '居邻' && (
        <>
          <h2>
            万象收藏
            <small style={{ marginLeft: 'auto' }}>
              已收集 {p.current ?? '—'} / {p.total ?? '—'}
            </small>
          </h2>
          <div className='box' style={{ display: 'grid', gridTemplateColumns: '160px 1fr', alignItems: 'center', gap: 26 }}>
            <div style={{ display: 'grid', justifyItems: 'center', gap: 10 }}>
              <div
                style={{ background: 'conic-gradient(#39aa8c ' + (p.percent ?? 0) + '%,#dceee4 0)', width: 152, height: 152, padding: 13, borderRadius: '50%' }}
              >
                <b
                  className='accent'
                  style={{ background: '#fff', width: '100%', height: '100%', display: 'grid', placeItems: 'center', fontSize: 27, borderRadius: '50%' }}
                >
                  {p.percent === null ? '—' : p.percent + '%'}
                </b>
              </div>
              <small>图鉴进度</small>
            </div>
            <div>
              {p.items.map((item, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', alignItems: 'center', gap: 12, padding: '10px 0', fontSize: 21 }}>
                  <span>{item.name}</span>
                  <div style={{ background: '#deeee5', borderRadius: 9, overflow: 'hidden' }}>
                    <div
                      style={{
                        height: 12,
                        background: colors[i % 6],
                        borderRadius: 9,
                        width: (item.total ? Math.min(100, ((item.current ?? 0) * 100) / item.total) : 0) + '%'
                      }}
                    />
                  </div>
                  <b>
                    {item.current ?? '—'} / {item.total ?? '—'}
                  </b>
                </div>
              ))}
              {!p.items.length && <small>暂无分类进度</small>}
            </div>
          </div>
        </>
      )}
    </RecordFrame>
  );
}
