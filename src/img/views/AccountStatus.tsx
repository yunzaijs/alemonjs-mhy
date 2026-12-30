import React from 'react';
import { GAME_ICONS } from '@src/assets/img/index.js';
import { mihoyoConstants } from '@src/constants/mihoyo';
import { RecordFrame, Grid } from './RecordFrame.js';

export interface StatusData {
  login: string;
  token: string;
  roles: { game: keyof typeof mihoyoConstants.games; uid?: string; message: string }[];
}

export default function AccountStatus({ data }: { data: StatusData }) {
  const normal = data.roles.filter(r => r.message === '正常').length;
  const inactive = data.roles.filter(r => !r.uid).length;
  const attention = data.roles.length - normal - inactive;

  return (
    <RecordFrame game='mhy' title='米哈游账号状态' caption='仅本人可见 · 当前登录与角色核验'>
      <h2>登录凭据</h2>
      <Grid>
        {[
          ['Cookie', data.login],
          ['Stoken', data.token]
        ].map(([name, state]) => (
          <div className='box' key={name}>
            <div style={{ fontSize: 21, color: '#567692', marginBottom: 8 }}>{name}</div>
            <strong style={{ fontSize: 24, color: '#175785', overflowWrap: 'anywhere' }}>{state}</strong>
          </div>
        ))}
      </Grid>
      {data.roles.length ? (
        <>
          <h2>
            当前角色登录状态{' '}
            <small style={{ fontSize: 20, color: '#577793', marginLeft: 'auto' }}>
              {[normal + ' 正常', attention && attention + ' 待处理', inactive && inactive + ' 未选择'].filter(Boolean).join(' · ')}
            </small>
          </h2>
          <div className='box'>
            {data.roles.map(({ game, uid, message }, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', padding: '15px 0', gap: 15, borderTop: i ? '1px solid #d8e6f1' : 'none' }}>
                <img src={GAME_ICONS[game]} width={58} height={58} style={{ borderRadius: 15 }} />
                <div style={{ minWidth: 224 }}>
                  <strong style={{ fontSize: 23 }}>{mihoyoConstants.games[game].name}</strong>
                  {uid && <div style={{ fontSize: 19, color: '#627993' }}>UID {uid}</div>}
                </div>
                <b
                  style={{
                    marginLeft: 'auto',
                    fontSize: 21,
                    color: message === '正常' ? '#117861' : uid ? '#9b5022' : '#667989',
                    textAlign: 'right',
                    overflowWrap: 'anywhere'
                  }}
                >
                  {message}
                </b>
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          <h2>连接游戏账号</h2>
          <div className='box'>
            请私聊机器人发送 <b>/米游社扫码登录</b>，用米游社 App 扫码确认。
          </div>
        </>
      )}
    </RecordFrame>
  );
}
