import { randomBytes } from 'node:crypto';
import QRCode from 'qrcode';
import { ExposeError } from 'alemonjs';
import { bindUserCookie } from './account';
import { QR_SESSION_SECONDS, getQrSession, replaceQrSession, qrCodeFetch, qrCodeQuery, exchangeQrCredentials, saveUserStoken, type QrSession } from './stoken';

function busy(): never {
  throw new ExposeError('FORBIDDEN', '登录会话正在处理中，请稍后重试');
}

// 在请求二维码之前预留会话，取消或超时后返回的二维码不能重新生效。
export async function startLogin(userId: string): Promise<QrSession | null> {
  const current = await getQrSession(userId);

  if (current) {
    if (current.phase === 'starting' || current.phase === 'confirming') busy();

    return current;
  }
  const device = randomBytes(16).toString('hex').toUpperCase();
  const pending: QrSession = { device, ticket: '', qrDataUrl: '', phase: 'starting' };

  if (!(await replaceQrSession(userId, null, pending))) busy();
  try {
    const qr = await qrCodeFetch(device);

    if (!qr) return null;
    const qrDataUrl = await QRCode.toDataURL(qr.url, { width: 300, margin: 2, color: { dark: '#4a3a20', light: '#ffffff' } });
    const session = { device, cancelId: randomBytes(8).toString('hex'), ticket: qr.ticket, qrDataUrl, expiresAt: Date.now() + QR_SESSION_SECONDS * 1000 };

    return (await replaceQrSession(userId, pending, session)) ? session : null;
  } finally {
    await replaceQrSession(userId, pending, null);
  }
}

export async function cancelLogin(userId: string, cancelId?: string) {
  const session = await getQrSession(userId);

  if (cancelId && session?.cancelId !== cancelId) return { status: 'stale' } as const;
  if (session?.phase === 'confirming') busy();
  if (session && !(await replaceQrSession(userId, session, null))) busy();

  return { status: 'cancelled' } as const;
}

export async function pollLogin(userId: string, expected?: QrSession) {
  const session = await getQrSession(userId);

  if (!session) {
    const closedEarly = expected?.expiresAt && Date.now() < expected.expiresAt;

    return { status: closedEarly ? 'cancelled' : 'expired' } as const;
  }
  if (expected && session.device !== expected.device) return { status: 'cancelled' } as const;
  if (session.phase === 'starting' || session.phase === 'confirming') busy();
  const result = await qrCodeQuery(session.device, session.ticket);

  if (!result) {
    const latest = await getQrSession(userId);

    if (latest?.device !== session.device || latest.phase === 'confirming') return { status: 'cancelled' } as const;

    return { status: 'error', message: '查询扫码状态失败', retry: true } as const;
  }
  if (result.stat === 'Expired') {
    return { status: (await replaceQrSession(userId, session, null)) ? 'Expired' : 'cancelled' } as const;
  }
  if (result.stat === 'Scanned' && session.phase !== 'scanned') {
    const next: QrSession = { ...session, phase: 'scanned', qrDataUrl: '' };

    if (await replaceQrSession(userId, session, next)) return { status: 'Scanned' } as const;
  }
  if (result.stat === 'Init' || result.stat === 'Scanned') {
    const latest = await getQrSession(userId);

    if (latest?.device !== session.device || latest.phase === 'confirming') return { status: 'cancelled' } as const;

    return { status: latest.phase === 'scanned' ? 'Scanned' : 'Init' } as const;
  }
  if (result.stat !== 'Confirmed' || !result.credentials) {
    if (!(await replaceQrSession(userId, session, null))) return { status: 'cancelled' } as const;

    return { status: 'error', message: '登录确认信息无效，请重新扫码' } as const;
  }
  // 仅持有确认权的请求可以写入登录凭据。
  const confirming: QrSession = { ...session, phase: 'confirming', qrDataUrl: '' };

  if (!(await replaceQrSession(userId, session, confirming))) return { status: 'cancelled' } as const;
  try {
    const tokens = await exchangeQrCredentials(result.credentials);

    if (!tokens) return { status: 'error', message: '换取登录凭据失败' } as const;
    if ((await getQrSession(userId))?.device !== session.device) return { status: 'expired' } as const;
    const bound = await bindUserCookie(
      userId,
      'ltoken=' + tokens.ltoken + ';ltuid=' + tokens.stuid + ';cookie_token=' + tokens.cookieToken + ';account_id=' + tokens.stuid + ';'
    );

    if (!bound.success) return { status: 'error', message: bound.message } as const;
    await saveUserStoken(userId, {
      stuid: tokens.stuid,
      stoken: tokens.stoken,
      ltoken: tokens.ltoken,
      mid: tokens.mid,
      uid: bound.uids?.gs[0] ?? bound.uids?.sr[0] ?? bound.uids?.zzz[0] ?? bound.uids?.hyg?.[0] ?? bound.uids?.bh2?.[0] ?? bound.uids?.bh3?.[0] ?? '',
      userId
    });

    return { status: 'Confirmed', message: bound.message, uids: bound.uids } as const;
  } finally {
    await replaceQrSession(userId, confirming, null);
  }
}

// 对外只返回公开状态，设备、票据、凭据和 UID 不进入 Expose 响应。
export async function login(userId: string, mode: 'start' | 'poll' | 'cancel') {
  if (mode === 'cancel') return cancelLogin(userId);
  if (mode === 'start') {
    const session = await startLogin(userId);

    if (!session) return { status: 'error', message: '获取二维码失败' };

    return session.phase === 'scanned' ? { status: 'Scanned' } : { status: 'waiting', qrDataUrl: session.qrDataUrl };
  }
  const result = await pollLogin(userId);

  return { status: result.status, ...('message' in result ? { message: result.message } : {}) };
}
