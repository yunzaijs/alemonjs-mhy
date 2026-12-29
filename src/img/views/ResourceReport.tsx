import React from 'react';
import { RecordFrame, Meter } from './RecordFrame';
import type { ResourceRow } from '@src/model/mihoyo/resourceReport';
export interface ResourceData {
  game: 'hyg' | 'bh2' | 'zzz';
  uid: string;
  title: string;
  items: ResourceRow[];
  subtitle: string;
  facts?: [string, string][];
}
export default function ResourceReport({ data: d }: { data: ResourceData }) {
  const nap = d.game === 'zzz';

  return (
    <RecordFrame game={d.game} title={d.title} uid={d.uid}>
      <h2>{nap ? '本月获取' : '资源快照'}</h2>
      <div className='box'>
        {d.items.map((r, i) => (
          <div key={r.name + i} style={{ padding: '14px 4px', borderTop: i ? '1px solid #9b94b343' : '' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: r.max ? 12 : 0 }}>
              <b
                style={{ background: nap ? '#ffe000' : 'var(--accent)', color: nap ? '#131313' : 'white', padding: '3px 10px', borderRadius: 6, fontSize: 18 }}
              >
                {String(i + 1).padStart(2, '0')}
              </b>
              <strong style={{ flex: 1, fontSize: 25 }}>{r.name}</strong>
              <strong style={{ fontSize: 36, color: nap ? '#ffe000' : 'var(--accent)' }}>
                {r.count.toLocaleString('zh-CN')}
                {r.max ? <small> / {r.max}</small> : null}
              </strong>
            </div>
            {r.max ? <Meter value={r.count} max={r.max} /> : null}
          </div>
        ))}
        {!d.items.length && <strong>米游社本次未返回体力或资源数值</strong>}
        <div className='muted' style={{ marginTop: 12, fontSize: 19 }}>
          {d.subtitle}
        </div>
      </div>
      {!!d.facts?.length && (
        <>
          <h2>档案记录</h2>
          <div className='box'>
            {d.facts.map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: 10 }}>
                <span>{k}</span>
                <b>{v}</b>
              </div>
            ))}
          </div>
        </>
      )}
    </RecordFrame>
  );
}
