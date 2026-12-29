import React from 'react';
import { BG_IMAGES, UI_ICONS } from '@src/assets/img/index.js';
import HTML from './HTML.js';
import GenshinHelp from './GenshinHelp.js';
import GameHelp from './GameHelp.js';
import { AccountHelp, ServiceHeader, serviceStyles } from './ServiceHelp.js';

import { navigationGames as games, community } from '@src/constants/gameDirectory';
import { GameScene } from './GameScene.js';
import type { GuideGame } from '@src/constants/extraGuides';
import ExtraHelp from './ExtraHelp.js';
const scenes = { gs: BG_IMAGES.bgGs, sr: BG_IMAGES.bgSr, zzz: BG_IMAGES.bgZzz };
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
          {games.map(({ id, name, desc, color, command }, i) => (
            <div key={name} className='banner' style={{ background: color }}>
              {id === 'gs' || id === 'sr' || id === 'zzz' ? (
                <img src={scenes[id]} style={{ objectPosition: '50% 26%', width: id === 'sr' ? '55%' : '69%' }} />
              ) : (
                <GameScene game={id} />
              )}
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
          <section className='line'>
            <strong>{community.name}</strong>
            <span>{community.desc}</span>
            <b>{community.command}</b>
          </section>
          <section className='line' style={{ marginTop: 14 }}>
            <strong>跨游戏</strong>
            <b>/米哈游便签</b>
            <b>/全部签到</b>
          </section>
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
type HelpGame = GuideGame | 'hub' | 'gs' | 'sr' | 'zzz' | 'mhy';
export default function MihoyoHelp({ data }: { data?: { game?: HelpGame; full?: boolean; master?: boolean } }) {
  const game = data?.game ?? 'hub';

  switch (game) {
    case 'bh3':
    case 'bh2':
    case 'hyg':
    case 'nxx':
    case 'hna':
      return <ExtraHelp game={game} master={data?.master} />;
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
