/**
 * 扫码登录 响应处理
 * 命令: /米游社扫码登录 / /米游社扫码状态 / /米游社取消扫码
 */
import QrLoginCard, { type QrStatus } from '@src/img/views/QrLoginCard';
import { startLogin, cancelLogin, pollLogin } from '@src/model/mihoyo/exposeLogin';
import { getQrSession, type QrSession, QR_SESSION_SECONDS } from '@src/model/mihoyo/stoken';
import { ExposeError } from 'alemonjs';
import { accountRoleLines } from '@src/constants/gameDirectory';
import { createEvent, EventsEnum } from 'alemonjs';
import { gameRows, sendCard, type CardEvent, type CardButton } from './cardReply';
import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';

const POLL_INTERVAL_MS = 5000;
const MAX_POLLS = Math.ceil((QR_SESSION_SECONDS * 1000) / POLL_INTERVAL_MS);
const watchers = new Map<string, string>();
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** 渲染扫码卡片并发送图片 */
const sendQrCard = async (
  event: CardEvent & { UserId: string },
  qrDataUrl: string,
  status: QrStatus,
  uidLines?: string[],
  session?: QrSession,
  errorMessage?: string
) => {
  const rows: CardButton[][] = [
    [
      ['账号中心', '/米游社帮助'],
      ['游戏导航', '/米哈游帮助']
    ]
  ];

  if (status === 'waiting' || status === 'scanned')
    rows.unshift([['扫码状态', '/米游社扫码状态'], ...(session?.cancelId ? [['取消扫码', '/米游社取消扫码 ' + session.cancelId] as const] : [])]);
  if (status === 'expired' || status === 'error') rows.unshift([['重新登录', '/米游社扫码登录']]);
  const detailed = status === 'confirmed' && ((uidLines?.length ?? 0) > 1 || uidLines?.some(line => line.includes(',')));

  if (detailed) rows.unshift(...gameRows);
  else if (status === 'confirmed') rows.unshift([['便签', '/米哈游便签']]);
  const fallback = {
    confirmed: '扫码登录成功',
    scanned: '请在手机上确认登录',
    expired: '二维码已过期，请重新扫码。',
    error: errorMessage || '登录失败，请重新扫码。',
    waiting: '二维码加载失败，请重新发送 /米游社扫码登录'
  }[status];

  // JSXP 生图和 QQ 媒体上传都可能与另一个登录、取消或确认同时完成。
  const beforeSend = async () => {
    const current = await getQrSession(event.UserId);

    // 终态会话已释放。若又发起登录，不再补发上一轮的结果。
    if (!session) return !current;
    if (!current || current.device !== session.device) return false;

    return status === 'scanned' ? current.phase === 'scanned' : !current.phase;
  };

  const image = status === 'waiting' || detailed ? renderComponentIsHtmlToBuffer(QrLoginCard, { data: { qrDataUrl, status, uidLines, errorMessage } }) : false;
  const message = status === 'confirmed' ? [fallback, ...(uidLines ?? [])].join('\n') : fallback;

  await sendCard(event, image, rows, message, beforeSend);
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
    if (e.MessageText?.startsWith('/米游社取消扫码')) {
      const device = watchers.get(userId);

      const result = await cancelLogin(userId, e.MessageText.split(' ')[1]);

      if (result.status === 'stale')
        return sendCard(
          event,
          false,
          [
            [
              ['扫码状态', '/米游社扫码状态'],
              ['账号中心', '/米游社帮助']
            ]
          ],
          '此按钮对应的扫码会话已结束，未取消其他会话。'
        );
      if (watchers.get(userId) === device) watchers.delete(userId);

      return sendCard(event, false, links, '扫码会话已关闭。');
    }
    const statusOnly = e.MessageText === '/米游社扫码状态';
    const session = statusOnly ? await getQrSession(userId) : await startLogin(userId);

    if (!session) return sendQrCard(event, '', statusOnly ? 'expired' : 'error');
    if (session.phase === 'starting' || session.phase === 'confirming')
      return sendCard(event, false, [[['扫码状态', '/米游社扫码状态']]], '登录正在处理中，请稍后查看。');
    let scanned = session.phase === 'scanned';

    const display = () => sendQrCard(event, scanned ? '' : session.qrDataUrl, scanned ? 'scanned' : 'waiting', undefined, session);

    if (statusOnly || !session.device || !session.ticket || watchers.get(userId) === session.device) return display();
    watchers.set(userId, session.device);
    try {
      await display();
      for (let i = 0; i < MAX_POLLS; i++) {
        await sleep(POLL_INTERVAL_MS);
        if (watchers.get(userId) !== session.device) return;
        const result = await pollLogin(userId, session);

        if (watchers.get(userId) !== session.device || result.status === 'cancelled') return;
        if (result.status === 'error') {
          if (result.retry) continue;

          return sendQrCard(event, '', 'error', undefined, undefined, result.message);
        }
        if (result.status === 'expired' || result.status === 'Expired') return sendQrCard(event, '', 'expired');
        if (result.status === 'Scanned' && !scanned) {
          scanned = true;
          await display();
        }
        if (result.status === 'Confirmed') {
          return sendQrCard(event, '', 'confirmed', accountRoleLines(result.uids));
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
