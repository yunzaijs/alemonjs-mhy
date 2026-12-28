import React from 'react';
import { RecordFrame } from './RecordFrame.js';
import type { MihoyoGame } from '@src/model/mihoyo/types';

export interface ResultData {
  game: MihoyoGame | 'bh3' | 'hyg' | 'bh2' | 'mhy';
  title: string;
  picture?: string;
  lines: string[];
}
export default function ResultCard({ data }: { data: ResultData }) {
  return (
    <RecordFrame game={data.game} title={data.title}>
      <div className='box' style={{ overflowWrap: 'anywhere' }}>
        {data.picture && (
          <img
            data-optional-image=''
            src={data.picture}
            style={
              data.game === 'bh2' || data.game === 'bh3'
                ? { display: 'block', margin: '8px auto 20px', maxWidth: '100%', width: 204, maxHeight: 284, objectFit: 'contain', borderRadius: 16 }
                : { width: '100%', display: 'block' }
            }
          />
        )}
        {data.lines.map((line, i) => (
          <div key={i} className='item' style={{ fontSize: i ? 22 : 26, fontWeight: i ? 500 : 750, whiteSpace: 'pre-wrap' }}>
            {line}
          </div>
        ))}
      </div>
    </RecordFrame>
  );
}
