import React from 'react';
import { GUIDE_ART } from '@src/assets/img/index.js';
import type { GuideGame } from '@src/constants/extraGuides';

// Keep campaign copy outside the visible window of each fixed carousel image.
const crops = {
  hyg: ['#10615f', 'left', '53%', '41%'],
  bh3: ['#154479', 'left', '38%', '23%'],
  bh2: ['#38296d', 'right', '50%', '30%'],
  nxx: ['#423345', 'right', '51%', '30%'],
  hna: ['#373b93', 'right', '47%', '24%']
} as const;

export function GameScene({ game }: { game: GuideGame }) {
  const [background, side, width, focus] = crops[game];

  return (
    <div aria-hidden='true' style={{ position: 'absolute', inset: 0, background }}>
      <div style={{ position: 'absolute', right: 0, top: 0, height: '100%', width, overflow: 'hidden' }}>
        <img
          alt=''
          src={GUIDE_ART[game]}
          style={{
            position: 'absolute',
            top: 0,
            right: side === 'right' ? 0 : 'auto',
            left: side === 'left' ? 0 : 'auto',
            width: 10000 / parseFloat(width) + '%',
            maxWidth: 'none',
            height: '100%',
            objectFit: 'cover',
            objectPosition: side + ' ' + focus
          }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `linear-gradient(90deg,${background} ${100 - parseFloat(width)}%,transparent 79%),linear-gradient(0deg,#12163a66,transparent 45%)`
        }}
      />
    </div>
  );
}
