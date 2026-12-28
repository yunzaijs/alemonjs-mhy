/**
 * 扫码登录 响应处理
 * 命令: /米游社扫码登录 / /米游社扫码状态 / /米游社取消扫码
 */
import QrLoginCard, { type QrStatus } from '@src/img/views/QrLoginCard';
import { startLogin, cancelLogin, pollLogin } from '@src/model/mihoyo/exposeLogin';
import { getQrSession } from '@src/model/mihoyo/stoken';
import { ExposeError } from 'alemonjs';
import type { MihoyoGame } from '@src/model/mihoyo/types';
import { createEvent, EventsEnum } from 'alemonjs';
import { sendCard, type CardEvent, type CardButton } from './cardReply';
import { renderComponentIsHtmlToBuffer } from 'jsxp';

const POLL_INTERVAL_MS = 5000;
const MAX_POLLS = 60;
const watchers = new Map<string, string>();
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const gameNames: Record<MihoyoGame, string> = {
  gs: '原神',
  sr: '星穹铁道',
  zzz: '绝区零'
};

/** 渲染扫码卡片并发送图片 */
const sendQrCard = async (event: CardEvent, qrDataUrl: string, status: QrStatus, uidLines?: string[]) => {
  const rows: CardButton[][] = [
    [
      ['账号中心', '/米游社帮助'],
      ['游戏导航', '/米哈游帮助']
    ]
  ];

  if (status === 'waiting' || status === 'scanned')
    rows.unshift([
      ['扫码状态', '/米游社扫码状态'],
      ['取消扫码', '/米游社取消扫码']
    ]);
  if (status === 'expired' || status === 'error') rows.unshift([['重新登录', '/米游社扫码登录']]);
  if (status === 'confirmed')
    rows.unshift([
      ['原神', '/原神帮助'],
      ['星铁', '/星铁帮助'],
      ['绝区零', '/绝区零帮助']
    ]);
  const fallback = {
    confirmed: '扫码登录成功',
    scanned: '请在手机上确认登录',
    expired: '扫码会话已过期，请重新登录。',
    error: '登录失败，请重新发送 /米游社扫码登录',
    waiting: '二维码加载失败，请重新发送 /米游社扫码登录'
  }[status];

  await sendCard(event, renderComponentIsHtmlToBuffer(QrLoginCard, { data: { qrDataUrl, status, uidLines } }), rows, fallback);
};

export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  if (event.name !== 'private.message.create') {
    await sendCard(event, false, [[['登录教程', '/米游社ck帮助']]], '为了保护账号，请私聊机器人发送 /米游社扫码登录。');

    return;
  }
  const userId = event.UserId;

  const links: CardButton[][] = [
    [
      ['重新登录', '/米游社扫码登录'],
      ['账号中心', '/米游社帮助']
    ]
  ];

  try {
    if (e.MessageText === '/米游社取消扫码') {
      const device = watchers.get(userId);

      await cancelLogin(userId);
      if (watchers.get(userId) === device) watchers.delete(userId);

      return sendCard(event, false, links, '扫码会话已关闭。');
    }
    const statusOnly = e.MessageText === '/米游社扫码状态';
    const session = statusOnly ? await getQrSession(userId) : await startLogin(userId);

    if (!session) return sendQrCard(event, '', statusOnly ? 'expired' : 'error');
    if (session.phase === 'starting' || session.phase === 'confirming')
      return sendCard(event, false, [[['扫码状态', '/米游社扫码状态']]], '登录正在处理中，请稍后查看。');
    let scanned = session.phase === 'scanned';

    await sendQrCard(event, scanned ? '' : session.qrDataUrl, scanned ? 'scanned' : 'waiting');
    if (statusOnly || !session.device || !session.ticket || watchers.get(userId) === session.device) return;
    watchers.set(userId, session.device);
    try {
      for (let i = 0; i < MAX_POLLS; i++) {
        await sleep(POLL_INTERVAL_MS);
        if (watchers.get(userId) !== session.device) return;
        const result = await pollLogin(userId, session);

        if (result.status === 'cancelled') return;
        if (result.status === 'error') {
          if (result.retry) continue;

          return sendQrCard(event, '', 'error');
        }
        if (result.status === 'expired' || result.status === 'Expired') return sendQrCard(event, '', 'expired');
        if (result.status === 'Scanned' && !scanned) {
          scanned = true;
          await sendQrCard(event, '', 'scanned');
        }
        if (result.status === 'Confirmed') {
          const lines: string[] = [];

          for (const game of ['gs', 'sr', 'zzz'] as const) {
            const ids = result.uids?.[game];

            if (ids?.length) lines.push(gameNames[game] + ' · ' + ids.join(', '));
          }

          return sendQrCard(event, '', 'confirmed', lines);
        }
      }

      return sendQrCard(event, '', 'expired');
    } finally {
      if (watchers.get(userId) === session.device) watchers.delete(userId);
    }
  } catch (error) {
    if (error instanceof ExposeError) return sendCard(event, false, [[['扫码状态', '/米游社扫码状态']]], '登录正在处理中，请稍后查看。');
    throw error;
  }
};
