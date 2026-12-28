import React from 'react';
import HTML from './HTML.js';
import { games } from '@src/constants/gameDirectory';
import { GAME_ICONS, UI_ICONS } from '@src/assets/img/index.js';

export type QrStatus = 'waiting' | 'scanned' | 'confirmed' | 'expired' | 'error';

export interface QrLoginCardProps {
  data: {
    /** 二维码 base64 DataURL */
    qrDataUrl: string;
    /** 当前状态 */
    status: QrStatus;
    errorMessage?: string;
    /** 绑定成功后的 UID 信息 */
    uidLines?: string[];
  };
}
const states = {
  waiting: ['等待扫码', '打开米游社 App，使用「扫一扫」登录。', '扫码'],
  scanned: ['已扫码', '请在手机上核对登录请求并确认。', '确认'],
  confirmed: ['登录成功', '可发送 /米哈游帮助 选择游戏。', '完成'],
  expired: ['二维码已过期', '发送 /米游社扫码登录 获取新二维码。', '过期'],
  error: ['登录未完成', '请重新发送 /米游社扫码登录。', '重试']
};

export default function QrLoginCard({ data: d }: QrLoginCardProps) {
  const [title, hint, mark] = states[d.status];
  const color = d.status === 'error' || d.status === 'expired' ? '#b24b24' : d.status === 'confirmed' ? '#008966' : '#1567ce';

  return (
    <HTML style={{ width: '620px', margin: 0 }}>
      <div style={{ background: 'linear-gradient(160deg,#d5f3ff,#f5faff 55%)', padding: '26px', borderRadius: 28, fontSize: 22, color: '#203858' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, color: '#173451', fontWeight: 800, fontSize: 32, marginBottom: 22 }}>
          <img src={UI_ICONS.miyoushe} width={66} style={{ borderRadius: 16 }} />
          米游社 · 账号登录
        </div>
        <div style={{ background: 'white', padding: '30px 20px', borderRadius: 22, boxShadow: '0 6px 24px #197fbd10' }}>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginBottom: 21 }}>
            {['扫码', '手机确认', '登录完成'].map((label, i) => (
              <b
                key={label}
                style={{
                  color: i <= ['waiting', 'scanned', 'confirmed'].indexOf(d.status) ? color : '#8594a1',
                  fontSize: 19,
                  borderBottom: '4px solid',
                  padding: '6px 16px'
                }}
              >
                {i + 1} {label}
              </b>
            ))}
          </div>
          {d.status === 'waiting' && d.qrDataUrl ? (
            <img src={d.qrDataUrl} width={300} height={300} style={{ margin: '0 auto 20px' }} />
          ) : (
            <div style={{ color, background: color + '12', padding: '12px 24px', borderRadius: 36, display: 'inline-block', fontSize: 24, marginBottom: 12 }}>
              {mark}
            </div>
          )}
          <div style={{ fontSize: 36, fontWeight: 800, color }}>{title}</div>
          <div style={{ marginTop: 12 }}>{d.status === 'error' && d.errorMessage ? d.errorMessage : hint}</div>
          {d.status === 'confirmed' &&
            d.uidLines?.map(line => {
              const g = games.find(g => line.startsWith(g.name + ' ·'));

              return (
                <div
                  key={line}
                  style={{
                    display: 'flex',
                    gap: 14,
                    alignItems: 'center',
                    textAlign: 'left',
                    background: '#edf6ff',
                    borderRadius: 12,
                    padding: 12,
                    marginTop: 12,
                    overflowWrap: 'anywhere'
                  }}
                >
                  {g && <img width={40} style={{ borderRadius: 10 }} src={GAME_ICONS[g.id]} />}
                  {line}
                </div>
              );
            })}
        </div>
        <div style={{ background: '#f1faff', textAlign: 'left', marginTop: 16, padding: '16px 20px', fontSize: 19, borderRadius: 16 }}>
          仅限本人私聊使用，请勿转发二维码。登录后机器人会保存 Cookie 和 Stoken，可在 /米游社帮助 查看解绑指令。
        </div>
      </div>
    </HTML>
  );
}
