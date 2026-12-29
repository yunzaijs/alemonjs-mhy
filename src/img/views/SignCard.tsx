import React from 'react';
import { Metrics, RecordFrame } from './RecordFrame.js';
import { CHARACTER_ICONS, GAME_ICONS } from '@src/assets/img/index.js';
import type { SignRoleResult } from '@src/model/mihoyo/sign';

type SignData = {
  game: 'bh2' | 'nxx' | 'gs' | 'sr' | 'bh3' | 'hyg' | 'zzz' | 'mhy';
  games: Array<{ id: string; unavailable?: boolean; name: string; roles: SignRoleResult[] }>;
};
export default function SignCard({ data }: { data: SignData }) {
  const all = data.games.flatMap(g => g.roles);

  return (
    <RecordFrame
      game={data.game}
      title='游戏签到'
      caption={data.game === 'mhy' ? '今日签到 · 按游戏角色统计' : undefined}
      overview={
        data.game === 'mhy' ? (
          <Metrics
            items={[
              ['本次成功', all.filter(r => r.signed && !r.alreadySigned).length],
              ['今日已签过', all.filter(r => r.alreadySigned).length],
              ['未成功', all.filter(r => !r.signed).length]
            ]}
          />
        ) : undefined
      }
    >
      {data.games.map(({ id, name, roles, unavailable }) => (
        <section key={id} style={{ marginBottom: 22 }}>
          <h2>
            <img
              src={id === 'gs' ? CHARACTER_ICONS.paimon : id === 'sr' ? CHARACTER_ICONS.march7 : GAME_ICONS[id as keyof typeof GAME_ICONS]}
              width={44}
              style={{ borderRadius: 12 }}
            />
            {name}
            {!!roles.length && (
              <small style={{ marginLeft: 'auto' }}>
                已签 {roles.filter(r => r.signed).length} / {roles.length}
              </small>
            )}
          </h2>
          <div className='box' style={{ overflowWrap: 'anywhere' }}>
            {roles.length ? (
              roles.map(role => (
                <div className='item' key={role.uid}>
                  <div className='split'>
                    <b>{role.nickname}</b>
                    <b style={{ flexShrink: 0, color: role.signed ? '#247959' : '#bb4635' }}>
                      {role.alreadySigned ? '今日已签到' : role.signed ? '签到成功' : '签到失败'}
                    </b>
                  </div>
                  <div className='split'>
                    <small>UID {role.uid}</small>
                    {role.signed && <small>累计 {role.totalDays} 天</small>}
                  </div>
                  {role.signed && role.reward && (
                    <div className='accent row' style={{ marginTop: 10 }}>
                      {role.icon ? <img data-optional-image='' src={role.icon} alt='' width={54} height={54} style={{ objectFit: 'contain' }} /> : '✦'} 今日奖励{' '}
                      {role.reward}
                    </div>
                  )}
                  {!role.signed && <div style={{ marginTop: 10 }}>{role.error || '请稍后重试'}</div>}
                </div>
              ))
            ) : (
              <small>{unavailable ? '角色列表获取失败，未执行签到' : '未绑定' + name + '角色'}</small>
            )}
          </div>
        </section>
      ))}
    </RecordFrame>
  );
}
