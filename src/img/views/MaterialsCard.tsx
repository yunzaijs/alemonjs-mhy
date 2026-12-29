import React from 'react';
import HTML from './HTML';
import { BG_IMAGES, GAME_ICONS, UI_ICONS } from '@src/assets/img/index';
import type { MaterialMenu } from '@src/model/materials/menu';

const styles = `
.mat{background:#f2efe8;color:#293950;text-align:left;padding-bottom:22px;font-size:21px}
.mat header{position:relative;overflow:hidden;color:white;padding:30px 38px 36px;background:#192f47}
.mat .land{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 44%}
.mat .veil{position:absolute;inset:0;background:linear-gradient(97deg,#112237fa,#152a42dc 43%,#1a37552b)}
.mat .headline{position:relative;display:flex;align-items:center;gap:14px;font-size:40px;font-weight:bold;letter-spacing:2px}
.mat .headline img{height:50px;width:50px;border-radius:14px}
.mat .stats{position:relative;display:flex;gap:40px;margin-top:19px}
.mat .stats div{display:grid;gap:4px}
.mat .stats span{font-size:19px;color:#f4e0bd}
.mat .stats strong{font-size:30px}
.mat .groups{display:grid;grid-template-columns:1fr 1fr;gap:14px;padding:18px 20px}
.mat article{background:white;border-radius:19px;padding:15px 18px;border:1px solid #e3dacc}
.mat .heading,.mat .line{display:flex;align-items:center;gap:9px}
.mat .heading{margin-bottom:9px;font-size:25px}
.mat .heading img{width:46px;height:46px;border-radius:14px;object-fit:cover;background:#efe7d9}
.mat .heading small{margin-left:auto;font-size:19px;color:#816545}
.mat .line{border-top:1px solid #eee9e0;line-height:38px;white-space:nowrap}
.mat .version{font-size:17px;color:#806b56}
.mat .size{margin-left:auto;font-size:19px;font-variant-numeric:tabular-nums}
.mat .state{color:#757c88;font-size:17px;min-width:63px;text-align:center;line-height:26px;background:#f2f3f5;border-radius:7px}
.mat .ok{background:#e0f3eb;color:#197154}
.mat .warn{background:#fff0d7;color:#9c581b}
.mat .wide{grid-column:1/-1}
.mat .wide .rows{display:grid;grid-template-columns:1fr 1fr;column-gap:52px}
.mat footer{padding:0 31px;color:#68563f;font-size:20px;line-height:1.65}
`;

export default function MaterialsCard({ data }: { data: MaterialMenu }) {
  return (
    <HTML style={{ width: '920px', margin: 0 }}>
      <style dangerouslySetInnerHTML={{ __html: styles }} />
      <div className='mat'>
        <header>
          <img className='land' src={BG_IMAGES.bgGs} />
          <div className='veil' />
          <div className='headline'>
            <img src={UI_ICONS.miyoushe} />
            米游素材管理
          </div>
          <div className='stats'>
            <div>
              <span>已安装素材包</span>
              <strong>
                {data.ready} / {data.total}
              </strong>
            </div>
            <div>
              <span>已装包大小</span>
              <strong>{data.size} MiB</strong>
            </div>
            <div>
              <span>本次启动未命中</span>
              <strong>{data.missing} 项</strong>
            </div>
          </div>
        </header>
        <section className='groups'>
          {data.groups.map(g => (
            <article key={g.id} className={g.id === 'bh3' ? 'wide' : ''}>
              <div className='heading'>
                <img src={g.id === 'common' ? UI_ICONS.miyoushe : GAME_ICONS[g.id]} />
                <b>{g.name}</b>
                <small>{g.id === 'bh2' ? '独立更新' : g.rows.filter(r => r.installed).length + ' / ' + g.rows.length}</small>
              </div>
              <div className='rows'>
                {g.rows.map(r => (
                  <div className='line' key={r.label}>
                    <span>{r.label}</span>
                    <span className='version'>{r.version}</span>
                    <span className='size'>{r.size}</span>
                    <span className={'state ' + (r.warn ? 'warn' : r.installed ? 'ok' : '')}>{r.status}</span>
                  </div>
                ))}
              </div>
              {g.id === 'bh2' && (
                <div style={{ fontSize: 19, color: '#786b59', marginTop: 12 }}>
                  图鉴单独统计，不计入上方包数和大小。
                  <br />
                  发送 /米游检查素材 崩坏2 核对配图。
                </div>
              )}
            </article>
          ))}
        </section>
        <footer>
          <b>/米游安装素材 原神</b>&emsp;按游戏安装常规包，高清和七圣召唤单独安装。
          <br />
          按包安装示例&emsp;/米游安装素材 星铁装备&emsp; ·&emsp; /米游安装素材 崩坏3高清1
          <br />
          /米游检查素材&emsp; ·&emsp; /米游修复素材&emsp; ·&emsp; /米游更新素材&emsp; ·&emsp; /米游缺失素材
        </footer>
      </div>
    </HTML>
  );
}
