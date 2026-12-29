import React from 'react';
import { BG_IMAGES, SR_ICONS as sr, ZZZ_ICONS as z } from '@src/assets/img/index.js';
import HTML from './HTML.js';

const rail = [
  [
    [sr.power, '开拓力', '/星铁体力'],
    [sr.avatar, '角色总览', '/星铁角色'],
    [sr.jade, '星琼收支', '/星铁星琼'],
    [sr.abyss, '忘却之庭', '/星铁深渊'],
    [sr.fiction, '虚构叙事', '/星铁虚构叙事'],
    [sr.activity, '活动日历', '/星铁日历'],
    [sr.avatar, '角色列表', '/星铁角色列表'],
    [sr.abyss, '角色练度', '/星铁练度'],
    [sr.daily, '每日签到', '/星铁签到']
  ],
  [
    [sr.notice, '列车公告', '/星铁公告'],
    [sr.news, '版本资讯', '/星铁资讯'],
    [sr.activity, '近期活动', '/星铁活动']
  ],
  [
    [sr.shop, '可用兑换码', '/星铁兑换码'],
    [sr.mail, '兑换奖励', '/星铁兑换码使用 <CDK>'],
    [sr.account, '绑定角色', '/星铁绑定uid <UID>'],
    [sr.unbind, '解绑角色', '/星铁删除uid <序号>']
  ]
];
const street = [
  [
    [z.power, '电量查询', '/绝区零电量'],
    [z.agent, '代理人', '/绝区零角色'],
    [z.bangboo, '邦布图鉴', '/邦布'],
    [z.explore, '绳匠档案', '/绝区零探索'],
    [z.code, '可用兑换码', '/绝区零兑换码'],
    [z.event, '活动日历', '/绝区零日历'],
    [z.event, '绳网月报', '/绝区零绳网月报'],
    [z.agent, '代理人列表', '/绝区零代理人列表'],
    [z.explore, '代理人练度', '/绝区零练度'],
    [z.myid, '我的角色', '/绝区零我的uid']
  ],
  [
    [z.event, '每日签到', '/绝区零签到'],
    [z.notice, '游戏公告', '/绝区零公告'],
    [z.news, '版本资讯', '/绝区零资讯'],
    [z.event, '近期活动', '/绝区零活动']
  ],
  [
    [z.bind, '绑定角色', '/绝区零绑定uid <UID>'],
    [z.unbind, '解绑角色', '/绝区零删除uid <序号>']
  ]
];
const styles = `
.game{position:relative;overflow:hidden;text-align:left;color:#fff;border-radius:22px;background:#12192e}
.game *{box-sizing:border-box}
.game header{position:relative;height:285px;padding:26px 50px;overflow:hidden}
.game header .scene{position:absolute;right:0;top:0;width:64%;height:100%;object-fit:cover;object-position:50% 22%;mask-image:linear-gradient(90deg,transparent,#000 36%)}
.game header .brand{width:165px;height:72px;object-fit:contain;object-position:left center;position:relative}
.game h1{position:relative;font-size:60px;line-height:1.3;margin:14px 0 9px;font-weight:900;letter-spacing:3px;text-shadow:0 4px 18px #111729}
.game header small{position:relative;font:bold 16px system-ui;letter-spacing:4px;color:#ebce93}
.game main{position:relative;margin:-24px 26px 0;background:linear-gradient(145deg,#243252,#12192c 68%);padding:25px 25px 18px;border:1px solid #b89965;border-radius:0 32px 0 32px}
.game h2{display:flex;align-items:center;gap:16px;font-size:27px;letter-spacing:2px;line-height:36px;font-weight:800;margin:0 0 15px}
.game h2 i{font:italic bold 26px Georgia;color:#e7c990}
.game h2:after{content:'';flex:1;height:8px;border-right:9px double #e7c990;background:linear-gradient(transparent 42%,#b39b72 42% 58%,transparent 58%)}
.game section+section{margin-top:25px}
.game .items{display:grid;grid-template-columns:repeat(3,1fr);gap:13px}
.game article{display:flex;align-items:center;gap:15px;padding:0 15px;height:94px;background:linear-gradient(110deg,#3c5075,#273651);border:1px solid #657291;border-radius:4px 14px 4px 14px}
.game article img{width:54px;height:54px;object-fit:contain}
.game article strong{font-size:23px;line-height:30px;margin-bottom:5px;display:block}
.game b{display:inline-block;font-size:21px;line-height:34px;white-space:nowrap;color:#1b2436;background:#f4d79e;padding:0 13px;border-radius:3px;clip-path:polygon(0 0,100% 0,100% 39%,97% 50%,100% 61%,100% 100%,0 100%,0 61%,3% 50%,0 39%)}
.game p{margin:18px 0 0;font-size:19px;color:#ced6ea}
.game footer{display:flex;justify-content:space-between;align-items:center;padding:24px 36px 30px;font-size:21px}
.game footer b{margin-left:10px;line-height:38px}
.street{background-color:#111;background-image:radial-gradient(#343434 1.6px, transparent 2px);background-size:9px 9px}
.street header{background:#151515;border-bottom:12px solid #dcff00}
.street header .scene{object-position:50% 28%;width:70%}
.street header .brand{width:178px}
.street h1{font-size:64px;transform:skew(-10deg);text-shadow:4px 4px #060606}
.street header small{background:#dfff16;color:#121212;padding:3px 12px;letter-spacing:2px}
.street main{margin:0 25px;background:none;border:none;padding:24px 10px 4px}
.street h2{transform:skew(-9deg);color:white}
.street h2 i{font:900 23px system-ui;background:#deff00;padding:1px 12px;color:#090909}
.street h2:after{border:none;height:12px;background:repeating-linear-gradient(-60deg,#6b6c64 0 7px,transparent 7px 13px);mask-image:linear-gradient(90deg,black,transparent)}
.street article{background:#292a2b;border:2px solid #44464a;border-radius:0;clip-path:polygon(0 0,100% 0,100% 81%,94% 100%,0 100%)}
.street b{background:#e2ff22;color:#101010;clip-path:none;border-radius:16px 3px;padding:0 14px}
.street p{color:#ddd}
`;

export default function GameHelp({ game }: { game: 'sr' | 'zzz' }) {
  const train = game === 'sr';
  const titles = train ? ['开拓日常', '列车资讯', '兑换与角色'] : ['常用委托', '新艾利都快讯', '角色管理'];

  return (
    <HTML style={{ width: '1000px', margin: 0 }}>
      <style dangerouslySetInnerHTML={{ __html: styles }} />
      <div className={train ? 'game' : 'game street'}>
        <header>
          <img className='scene' src={train ? BG_IMAGES.bgSr : BG_IMAGES.bgZzz} />
          <img className='brand' src={train ? sr.logo : BG_IMAGES.zzzLogo} />
          <h1>{train ? '星铁助手' : '绝区零助手'}</h1>
          <small>{train ? 'ASTRAL EXPRESS  /  列车终端' : 'NEW ERIDU  /  委托看板'}</small>
        </header>
        <main>
          {(train ? rail : street).map((items, i) => (
            <section key={titles[i]}>
              <h2>
                <i>0{i + 1}</i>
                {titles[i]}
              </h2>
              <div className='items' style={i === 2 ? { gridTemplateColumns: '1fr 1fr' } : undefined}>
                {items.map(([icon, label, cmd]) => (
                  <article key={cmd}>
                    <img src={icon} />
                    <div>
                      <strong>{label}</strong>
                      <b>{cmd}</b>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
          {!train && (
            <article style={{ marginTop: 13 }}>
              <img src={z.codeuse} />
              <strong>兑换奖励</strong>
              <b>/绝区零兑换码使用 &lt;CDK&gt;</b>
            </article>
          )}
          <p>请替换尖括号及其中的内容。发送 {train ? '/星铁我的uid' : '/绝区零我的uid'} 查看角色序号。</p>
        </main>
        <footer>
          <div>
            游戏导航<b>/米哈游帮助</b>
          </div>
          <div>
            账号中心<b>/米游社帮助</b>
          </div>
          <div>
            私聊登录<b>/米游社扫码登录</b>
          </div>
        </footer>
      </div>
    </HTML>
  );
}
