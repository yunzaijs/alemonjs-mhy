import React from 'react';
import { RecordFrame, Meter } from './RecordFrame.js';
import { UI_ICONS, SR_ICONS } from '@src/assets/img/index.js';

export interface GsDailyNoteData {
  game: 'gs';
  uid: string;
  current_resin: number;
  max_resin: number;
  resin_recovery_time: string;
  finished_task_num: number;
  total_task_num: number;
  current_expedition_num: number;
  max_expedition_num: number;
  expeditions: Array<{ status: string; remained_time: string }>;
  current_home_coin: number;
  max_home_coin: number;
  home_coin_recovery_time: string;
  transformer?: {
    obtained: boolean;
    recovery_time: { reached: boolean; Day: number; Hour: number; Minute: number };
  };
}

export interface SrDailyNoteData {
  game: 'sr';
  uid: string;
  current_stamina: number;
  max_stamina: number;
  stamina_recover_time: number;
  current_reserve_stamina: number;
  current_train_score: number;
  max_train_score: number;
  accepted_expedition_num: number;
  total_expedition_num: number;
  expeditions: Array<{ status: string; remaining_time: number; name: string }>;
}

export interface ZzzDailyNoteData {
  game: 'zzz';
  uid: string;
  energy: { progress: { max: number; current: number }; restore: number };
  vitality: { max: number; current: number };
  card_sign: string;
}

export type DailyNoteData = GsDailyNoteData | SrDailyNoteData | ZzzDailyNoteData;

export interface DailyNoteCardProps {
  data: DailyNoteData;
}
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const SECONDS_PER_DAY = 86400;

const formatTime = (seconds: number): string => {
  if (seconds <= 0) {
    return '已满';
  }
  if (seconds >= SECONDS_PER_DAY) {
    const d = Math.floor(seconds / SECONDS_PER_DAY);
    const h = Math.floor((seconds % SECONDS_PER_DAY) / SECONDS_PER_HOUR);

    return `${d}天${h}小时`;
  }
  const h = Math.floor(seconds / SECONDS_PER_HOUR);
  const m = Math.floor((seconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);

  return h > 0 ? `${h}小时${m}分` : `${m}分钟`;
};

export const formatRecoverAt = (seconds: number): string => {
  if (seconds <= 0) {
    return '';
  }
  const target = new Date(Date.now() + seconds * 1000);
  const now = new Date();
  const isToday = target.getDate() === now.getDate();
  const prefix = isToday
    ? '今天'
    : target.toDateString() === new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toDateString()
      ? '明天'
      : target.getMonth() + 1 + '月' + target.getDate() + '日';
  const hh = String(target.getHours()).padStart(2, '0');
  const mm = String(target.getMinutes()).padStart(2, '0');

  return `${prefix} ${hh}:${mm}`;
};

function DailyItem({ name, value, hint, icon }: { name: string; value: string; hint?: string; icon?: string }) {
  return (
    <div className='item split'>
      <div>
        <div className='row' style={{ gap: 7 }}>
          {icon && <img src={icon} width={31} height={31} />}
          <b>{name}</b>
        </div>
        {hint && <small>{hint}</small>}
      </div>
      <b className='accent'>{value}</b>
    </div>
  );
}
export function noteMeter(d: DailyNoteData | { game: 'bh3'; current_stamina: number; max_stamina: number; stamina_recover_time: number }) {
  if (d.game === 'bh3') return ['体力', '', d.current_stamina, d.max_stamina, d.stamina_recover_time] as const;

  return d.game === 'gs'
    ? (['原粹树脂', UI_ICONS.resin, d.current_resin, d.max_resin, Number(d.resin_recovery_time)] as const)
    : d.game === 'sr'
      ? (['开拓力', SR_ICONS.power, d.current_stamina, d.max_stamina, d.stamina_recover_time] as const)
      : (['电量', '', d.energy?.progress?.current, d.energy?.progress?.max, d.energy?.restore] as const);
}
export default function DailyNoteCard({ data: d }: DailyNoteCardProps) {
  const [label, icon, cur, max, time] = noteMeter(d);
  const jobs = d.game === 'zzz' ? [] : (d.expeditions ?? []);
  const done = jobs.filter(job => Number('remaining_time' in job ? job.remaining_time : job.remained_time) <= 0).length;
  const trans = d.game === 'gs' && d.transformer?.obtained ? d.transformer.recovery_time : null;

  const recover = cur >= max ? '已回满' : time > 0 ? formatRecoverAt(time) + ' 回满' : '暂无恢复时间';

  if (d.game === 'zzz')
    return (
      <RecordFrame
        title='实时便笺'
        game='zzz'
        uid={d.uid}
        overview={
          <>
            <div className='box split'>
              <div className='metric'>
                <strong>
                  {d.vitality.current} / {d.vitality.max}
                </strong>
                <small>今日活跃度</small>
              </div>
              {d.card_sign && (
                <div className='metric'>
                  <strong>{d.card_sign === 'Done' ? '已完成' : d.card_sign === 'NotDone' ? '未完成' : '—'}</strong>
                  <small>刮刮卡</small>
                </div>
              )}
            </div>
            <div className='tear' />
            <div className='battery row'>
              <svg width='75' height='88' viewBox='0 0 75 88'>
                <g transform='rotate(21 37 44)' stroke='#101726' strokeWidth='3'>
                  <rect x='28' y='4' width='19' height='10' rx='4' fill='#bcc9d2' />
                  <rect x='14' y='10' width='47' height='71' rx='12' fill='#222b40' />
                  <path d='M15 23H60V66H15Z' fill='#228ffe' />
                  <path d='M19 27H25V62H19Z' fill='#7dd6ff' stroke='none' />
                  <ellipse cx='37' cy='16' rx='19' ry='5' fill='#8297ad' />
                  <path d='M38 30L26 48H36L31 62L51 40H41L47 30Z' fill='#ffdd07' strokeWidth='1.5' />
                </g>
              </svg>
              <div>
                <b style={{ fontSize: 32 }}>
                  {cur}/{max}
                </b>
                <div>{recover}</div>
              </div>
              <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                {cur < max && time > 0 ? (
                  <>
                    <b>距回满</b>
                    <div>{formatTime(time)}</div>
                  </>
                ) : null}
              </div>
            </div>
          </>
        }
      >
        <div className='box'>
          <div className='split'>
            <b>今日进度</b>
            <b className='accent'>
              {d.vitality.max > 0 ? (d.vitality.current >= d.vitality.max ? '活跃度已满' : '还差 ' + (d.vitality.max - d.vitality.current) + ' 活跃度') : '—'}
            </b>
          </div>
          <Meter value={d.vitality.current} max={d.vitality.max} />
        </div>
      </RecordFrame>
    );

  return (
    <RecordFrame title='实时便笺' game={d.game} uid={d.uid}>
      <div className='box note'>
        <div className='resource'>
          <div className='charge'>
            <img src={icon} width={78} height={78} />
            <div>
              <b>{label}</b>
              <div className='accent'>
                <strong className='big'>{cur}</strong>
                <span style={{ fontSize: 26 }}>/{max}</span>
              </div>
              <small>{recover}</small>
            </div>
          </div>
          {d.game === 'sr' && (
            <div className='charge'>
              <img src={SR_ICONS.daily} width={66} />
              <div>
                后备开拓力<div style={{ fontSize: 32, fontWeight: 800 }}>{d.current_reserve_stamina}</div>
              </div>
            </div>
          )}
        </div>
        <div style={{ flex: 1 }}>
          {d.game === 'gs' && (
            <>
              <DailyItem icon={UI_ICONS.sign} name='每日委托' value={d.finished_task_num + ' / ' + d.total_task_num} />
              <DailyItem
                icon={UI_ICONS.starglitter}
                name='洞天宝钱'
                value={d.current_home_coin + ' / ' + d.max_home_coin}
                hint={Number(d.home_coin_recovery_time) > 0 ? formatTime(Number(d.home_coin_recovery_time)) + '后存满' : undefined}
              />
            </>
          )}
          {d.game === 'sr' && (
            <>
              <DailyItem name='每日实训' value={d.current_train_score + ' / ' + d.max_train_score} />
            </>
          )}
          <DailyItem
            icon={d.game === 'gs' ? UI_ICONS.team : undefined}
            name={d.game === 'gs' ? '探索派遣' : '委托派遣'}
            value={
              d.game === 'gs'
                ? (d.current_expedition_num ?? jobs.length) + ' / ' + (d.max_expedition_num ?? '—')
                : (d.accepted_expedition_num ?? jobs.length) + ' / ' + (d.total_expedition_num ?? '—')
            }
            hint={jobs.length ? (done === jobs.length ? '可领取奖励' : done + ' 项已完成') : undefined}
          />
          {trans && (
            <DailyItem
              icon={UI_ICONS.guide}
              name='参量质变仪'
              value={trans.reached ? '可使用' : trans.Day + '天 ' + trans.Hour + '小时 ' + trans.Minute + '分'}
            />
          )}
          {cur < max && time > 0 && <DailyItem name='距回满' value={formatTime(time)} />}
        </div>
      </div>
    </RecordFrame>
  );
}
