import React from 'react';
import { BG_IMAGES, UI_ICONS } from '@src/assets/img/index.js';
import HTML from './HTML.js';
import GenshinHelp from './GenshinHelp.js';
import GameHelp from './GameHelp.js';
import { AccountHelp, ServiceHeader, serviceStyles } from './ServiceHelp.js';

const games = [
  { name: '原神', command: '/原神帮助', desc: '树脂便笺  ·  角色总览  ·  深境螺旋', art: BG_IMAGES.bgGs, position: '50% 27%', color: '#56415e' },
  { name: '崩坏：星穹铁道', command: '/星铁帮助', desc: '开拓力  ·  星琼收支  ·  虚构叙事', art: BG_IMAGES.bgSr, position: '50% 24%', color: '#1a305b' },
  { name: '绝区零', command: '/绝区零帮助', desc: '电量查询  ·  代理人  ·  邦布图鉴', art: BG_IMAGES.bgZzz, position: '50% 24%', color: '#232b32' }
];
const services = [
  [UI_ICONS.miyoushe, '账号中心', '/米游社帮助'],
  [UI_ICONS.bind, '登录教程', '/米游社ck帮助'],
  [UI_ICONS.primogem, '充值教程', '/米游社充值记录帮助']
];

function Hub() {
  return (
    <HTML style={{ width: '1000px', margin: 0 }}>
      <style dangerouslySetInnerHTML={{ __html: serviceStyles }} />
      <div className='mys'>
        <ServiceHeader title='米哈游助手' subtitle='选择游戏或服务，发送对应指令' tag='游戏导航' />
        <main>
          {games.map(({ name, desc, art, position, color, command }, i) => (
            <div key={name} className='banner' style={{ background: color }}>
              <img src={art} style={{ objectPosition: position, width: art === BG_IMAGES.bgSr ? '55%' : '69%' }} />
              <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(90deg,${color} 15%,${color}f5 40%,transparent 65%)` }} />
              <div style={{ position: 'relative' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                  <strong style={{ fontSize: 37 }}>{name}</strong>
                  <span style={{ font: 'italic 22px Georgia', opacity: 0.68 }}> / 0{i + 1}</span>
                </div>
                <div style={{ fontSize: 21, color: '#f1f5ff', margin: '2px 0 12px' }}>{desc}</div>
                <b style={{ background: '#ffffff', color }}>{command}</b>
              </div>
            </div>
          ))}
          <h2>米游社服务</h2>
          <div className='tools'>
            {services.map(([icon, label, cmd]) => (
              <div key={cmd}>
                <strong>
                  <img src={icon} />
                  {label}
                </strong>
                <b>{cmd}</b>
              </div>
            ))}
          </div>
          <footer>
            首次使用，请私聊机器人发送 <b>/米游社扫码登录</b>
          </footer>
        </main>
      </div>
    </HTML>
  );
}
type HelpGame = 'hub' | 'gs' | 'sr' | 'zzz' | 'mhy';
export default function MihoyoHelp({ data }: { data?: { game?: HelpGame; full?: boolean } }) {
  const game = data?.game ?? 'hub';

  switch (game) {
    case 'hub':
      return <Hub />;
    case 'gs':
      return <GenshinHelp full={data?.full} />;
    case 'mhy':
      return <AccountHelp />;
    default:
      return <GameHelp game={game} />;
  }
}
