import React from 'react';
import { Metrics, RecordFrame } from './RecordFrame.js';
import { estimateNote, estimateValue, type PayLogData } from '@src/model/mihoyo/payLog';

export default function PayLogCard({ data }: { data: PayLogData }) {
  return (
    <RecordFrame game='gs' title='充值记录' uid={data.uid} server='客服链接授权角色'>
      <Metrics
        items={[
          ['创世结晶', data.crystal.toLocaleString('zh-CN')],
          ['收入记录', data.records + ' 条'],
          ['估算金额', estimateValue(data)]
        ]}
      />
      <div style={{ fontSize: 21, color: 'var(--accent)', marginTop: 16, textAlign: 'center' }}>{estimateNote(data)}</div>
    </RecordFrame>
  );
}
