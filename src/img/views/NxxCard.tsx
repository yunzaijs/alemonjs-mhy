import React from 'react';
import { RecordFrame } from './RecordFrame';
import type { NxxMetric } from '@src/model/mihoyo/nxx';

export interface NxxData {
  title: string;
  uid?: string;
  level?: number;
  server?: string;
  notice?: string;
  section?: string;
  items?: NxxMetric[];
  roles?: { no?: number; available?: boolean; uid: string; name: string; level?: number; selected: boolean }[];
}
export default function NxxCard({ data: d }: { data: NxxData }) {
  return (
    <RecordFrame game='nxx' title={d.title} uid={d.uid} level={d.level} server={d.server} caption='未名市 · 律师档案'>
      <style>
        {
          '.rec.nxx .file{background:linear-gradient(115deg,#fffaf5,#f4e9e7);border:1px solid #dfc9c2;border-radius:14px;padding:22px;color:#513649;overflow-wrap:anywhere}.rec.nxx .line{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:17px 6px}.rec.nxx .line+.line{border-top:1px solid #e4d5cf}.rec.nxx .line b{font-size:28px;text-align:right}.rec.nxx .line small{display:block;color:#856875;margin-top:5px}'
        }
      </style>
      <h2>{d.roles ? '我的角色' : (d.section ?? '个人战绩')}</h2>
      <div className='file'>
        {d.roles?.map((r, i) => (
          <div className='line' key={r.uid}>
            <div>
              <strong>
                {r.no ?? i + 1} · {r.name}
              </strong>
              <small>
                UID {r.uid}
                {r.level ? ' · Lv.' + r.level : ''}
              </small>
            </div>
            <b>{r.selected ? '当前角色' : r.available ? '可绑定' : ''}</b>
          </div>
        ))}
        {d.items?.map(([k, v], i) => (
          <div className='line' key={i}>
            <span>{k}</span>
            <b>{v}</b>
          </div>
        ))}
        {d.notice && (
          <div className='line' style={{ whiteSpace: 'pre-line' }}>
            {d.notice}
          </div>
        )}
      </div>
    </RecordFrame>
  );
}
