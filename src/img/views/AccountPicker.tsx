import { resolveMihoyoRegion } from '@src/model/mihoyo/region';
import React from 'react';
import { RecordFrame } from './RecordFrame';
import { GAME_ICONS } from '@src/assets/img/index';
import type { RecordGame } from '@src/model/mihoyo/types';
export interface PickerData {
  game: RecordGame | 'bh2' | 'hyg';
  rows: { uid: string; index: number; selected: boolean }[];
  page: number;
  pages: number;
  login: string;
  title: string;
  summary?: string;
}
export default function AccountPicker({ data: d }: { data: PickerData }) {
  return (
    <RecordFrame game={d.game} title={d.title} caption={d.login + ' · 第 ' + d.page + ' / ' + d.pages + ' 页'}>
      <h2>
        绑定角色
        {d.summary && (
          <span className='accent' style={{ float: 'right', fontSize: 21 }}>
            {d.summary}
          </span>
        )}
      </h2>
      <div className='box'>
        {d.rows.map(({ uid, index, selected }, i) => (
          <div key={uid} style={{ display: 'flex', alignItems: 'center', gap: 18, padding: '19px 8px', borderTop: i ? '1px solid #99897044' : undefined }}>
            <img src={GAME_ICONS[d.game]} width={54} height={54} style={{ borderRadius: 14 }} />
            <b style={{ fontSize: 24, opacity: 0.68 }}>{String(index).padStart(2, '0')}</b>
            <div>
              <strong style={{ fontSize: 30, letterSpacing: 1 }}>UID {uid}</strong>
              {(d.game === 'gs' || d.game === 'sr' || d.game === 'zzz') && <div style={{ fontSize: 18, opacity: 0.76 }}>{regionLabel(uid, d.game)}</div>}
            </div>
            <b className='accent' style={{ marginLeft: 'auto', fontSize: 21 }}>
              {index === 1 ? '当前角色' : selected ? '已选序号' : '切换 ' + index}
            </b>
          </div>
        ))}
      </div>
    </RecordFrame>
  );
}

function regionLabel(uid: string, game: RecordGame) {
  const { server, type } = resolveMihoyoRegion(uid, game);

  if (type === 'global') return '国际服';
  if (game === 'gs') return server === 'cn_qd01' ? '世界树' : '天空岛';

  return server.includes('_qd') ? '渠道服' : '国服';
}
