import React from 'react';
import { RecordFrame, Metrics } from './RecordFrame.js';
import { GAME_ICONS } from '@src/assets/img/index.js';
import { noteMeter, formatRecoverAt, type DailyNoteData } from './DailyNoteCard.js';
import { mihoyoConstants } from '@src/constants/mihoyo';
type Note =
  | DailyNoteData
  | { game: 'bh3'; current_stamina: number; max_stamina: number; stamina_recover_time: number; current_train_score: number; max_train_score: number };
export type NoteEntry = { nickname?: string; game: Note['game']; note?: Note; error?: string };
const themes = {
  gs: ['#f5efe4', '#39445a', '#a47a41', '✦ 每日委托'],
  sr: ['#eeeeef', '#24242a', '#b2701b', '每日实训'],
  zzz: ['#1d1e20', '#ffffff', '#ffdf00', '今日活跃'],
  bh3: ['#e4f4ff', '#153756', '#0575c2', '训练值']
};

export function summarizeNote({ game, note: d, error }: NoteEntry) {
  if (!d) return { game, error: error || '暂不可用' };
  const [label, , cur, max, time] = noteMeter(d);

  if (!(Number.isFinite(cur) && cur >= 0 && Number.isFinite(max) && max > 0)) return { game, error: '暂未返回体力数据' };
  const [done, total] =
    d.game === 'gs'
      ? [d.finished_task_num, d.total_task_num]
      : d.game === 'zzz'
        ? [d.vitality?.current, d.vitality?.max]
        : [d.current_train_score, d.max_train_score];

  return {
    game,
    label,
    cur,
    max,
    full: cur >= max,
    task: Number.isFinite(done) && total > 0 ? done + ' / ' + total : '—',
    recover: cur >= max ? '已回满' : time > 0 ? formatRecoverAt(time) + ' 回满' : '恢复时间未知'
  };
}
export default function NoteOverview({ data }: { data: NoteEntry[] }) {
  const notes = data.map(d => ({ ...summarizeNote(d), nickname: d.nickname }));

  return (
    <RecordFrame
      game='mhy'
      title='实时便签'
      caption={notes[0]?.nickname ? '米哈游助手 · 本人绑定角色' : '米哈游助手 · 当前角色'}
      overview={
        <Metrics
          items={[
            ['已获取', notes.filter(x => !x.error).length],
            ['已回满', notes.filter(x => x.full).length],
            ['待处理', notes.filter(x => x.error).length]
          ]}
        />
      }
    >
      <h2>今日体力</h2>
      {notes.map(n => {
        const [bg, ink, tint, task] = themes[n.game];

        return (
          <section
            key={n.nickname ?? n.game}
            style={{
              position: 'relative',
              overflow: 'hidden',
              background: bg,
              color: ink,
              padding: '22px 26px',
              marginBottom: 18,
              borderRadius: n.game === 'sr' ? 4 : 20,
              border: '2px solid ' + tint + '55'
            }}
          >
            {n.game === 'sr' && (
              <div style={{ position: 'absolute', top: -20, right: -22, width: 90, height: 55, background: '#cbb995', transform: 'rotate(45deg)' }} />
            )}
            <div className='row'>
              <img width={58} height={58} src={GAME_ICONS[n.game]} style={{ borderRadius: 15 }} />
              <b style={{ fontSize: 28 }}>
                {mihoyoConstants.games[n.game].name} {n.nickname}
              </b>
              <b style={{ marginLeft: 'auto', padding: '6px 14px', borderRadius: 12, color: n.full ? bg : tint, background: n.full ? tint : 'transparent' }}>
                {n.recover}
              </b>
            </div>
            {n.cur === undefined ? (
              <div style={{ marginTop: 14 }}>{n.error}</div>
            ) : (
              <>
                <div className='split' style={{ margin: '16px 0 10px' }}>
                  <span>
                    {n.label} <b style={{ fontSize: 36, color: tint }}>{n.cur}</b> / {n.max}
                  </span>
                  <span>
                    {task} <b>{n.task}</b>
                  </span>
                </div>
                <div style={{ borderRadius: 9, background: ink + '22', overflow: 'hidden' }}>
                  <div style={{ height: 10, width: Math.min(100, (n.cur / n.max) * 100) + '%', background: tint }} />
                </div>
              </>
            )}
          </section>
        );
      })}
    </RecordFrame>
  );
}

export function noteText(entries: NoteEntry[]) {
  return entries
    .map(entry => {
      const s = summarizeNote(entry),
        d = entry.note;
      const title = [{ gs: '原神', sr: '星铁', zzz: '绝区零', bh3: '崩坏3' }[entry.game], entry.nickname].filter(Boolean).join(' · ');

      if (s.error || !d) return title + '\n' + (s.error || '暂不可用');

      return [
        title,
        s.label + ' ' + s.cur + ' / ' + s.max,
        s.recover,
        themes[entry.game][3] + ' ' + s.task,
        d.game === 'gs' && Number.isFinite(d.current_expedition_num) && '探索派遣 ' + d.current_expedition_num + ' / ' + d.max_expedition_num,
        d.game === 'gs' && Number.isFinite(d.current_home_coin) && '洞天财瓮 ' + d.current_home_coin + ' / ' + d.max_home_coin,
        d.game === 'sr' && Number.isFinite(d.current_reserve_stamina) && '储备开拓力 ' + d.current_reserve_stamina
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n\n');
}
