import type { Role } from '@src/model/mihoyo/bh2';
import React from 'react';
import { RecordFrame } from './RecordFrame.js';
export type Bh2Tile = { name: string; label: string; picture?: string };
export default function Bh2Grid({ data }: { data: { title: string; lines: string[]; tiles: Bh2Tile[]; columns: number } }) {
  return (
    <RecordFrame game='bh2' title={data.title}>
      <div className='box' style={{ overflowWrap: 'anywhere' }}>
        {data.lines.map((line, i) => (
          <div className='item' key={i} style={{ fontSize: 21 }}>
            {line}
          </div>
        ))}
        <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(' + data.columns + ',minmax(0,1fr))', padding: '14px 0' }}>
          {data.tiles.map((tile, i) => (
            <div
              key={i}
              style={{
                borderRadius: 14,
                background: 'linear-gradient(155deg,#fff,#f5e9fe)',
                border: '2px solid #decdf5',
                boxShadow: '0 3px #dfd1ec',
                textAlign: 'center',
                padding: 9,
                overflowWrap: 'anywhere'
              }}
            >
              {tile.picture && (
                <img
                  data-optional-image=''
                  src={tile.picture}
                  style={{ display: 'block', width: '100%', height: 112, objectFit: 'contain', borderRadius: 10, marginBottom: 6 }}
                />
              )}
              <div style={{ color: '#76457e', fontSize: 18, fontWeight: 700 }}>{tile.label}</div>
              <strong style={{ fontSize: 19 }}>{tile.name}</strong>
            </div>
          ))}
        </div>
      </div>
    </RecordFrame>
  );
}

export function SchoolAccounts({ data }: { data: { title: string; roles: Role[]; active?: string } }) {
  return (
    <RecordFrame game='bh2' title={data.title}>
      <div className='grid'>
        {data.roles.map(role => (
          <div className='box' key={role.game_uid} style={{ overflowWrap: 'anywhere' }}>
            <div className='row'>
              <b style={{ fontSize: 27 }}>{role.nickname || '学员'}</b>
              <span className='tag'>Lv.{role.level ?? '—'}</span>
              {String(role.game_uid) === data.active && (
                <span style={{ marginLeft: 'auto', background: '#7448a7', color: 'white', borderRadius: 16, padding: '3px 12px', flexShrink: 0 }}>当前</span>
              )}
            </div>
            <div className='split' style={{ marginTop: 10 }}>
              <small>{role.region_name || role.region}</small>
              <b className='accent'>UID {role.game_uid}</b>
            </div>
          </div>
        ))}
      </div>
    </RecordFrame>
  );
}
