import { sendResult } from './resultReply';
import { sendCard, gameHelp, type CardButton } from './cardReply';
import { createEvent, EventsEnum } from 'alemonjs';
import { getEHk4eToken, getBirthdayStars, claimBirthdayDraw } from '@src/model/mihoyo/birthday';
import { getUserCookie, getUserMainUid } from '@src/model/mihoyo/account';
import { resolveMihoyoRegion } from '@src/model/mihoyo/region';
export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const actions: CardButton[][] = [[['角色', '/原神角色'], gameHelp('gs')]];
  const userId = event.UserId;

  const game = 'gs' as const;

  const cookieData = await getUserCookie(userId);

  if (!cookieData) {
    return sendCard(event, false, actions, '[留影叙佳期] 请先绑定Cookie');
  }

  const uid = await getUserMainUid(userId, game);

  if (!uid) {
    return sendCard(event, false, actions, '[留影叙佳期] 请先绑定原神UID');
  }

  const region = resolveMihoyoRegion(uid, game);
  const gameBiz = region.type === 'cn' ? 'hk4e_cn' : 'hk4e_global';

  // 获取 token
  const token = await getEHk4eToken(cookieData.ck, uid, region.server, gameBiz);

  if (!token) {
    return sendCard(event, false, actions, '[留影叙佳期] 获取token失败，请刷新Cookie后重试');
  }

  // 获取今日生日角色
  const roles = await getBirthdayStars(uid, token, cookieData.ck, region.server, gameBiz);

  if (roles.length === 0) {
    return sendCard(event, false, actions, '[留影叙佳期] 今天没有生日角色哦~');
  }

  // 逐个处理生日角色
  for (const role of roles) {
    let picture: string | undefined;

    if (role.take_picture) {
      try {
        const imgRes = await fetch(role.take_picture, { signal: AbortSignal.timeout(5000) });

        const mime = imgRes.headers.get('content-type')?.split(';')[0].trim();

        if (imgRes.ok && mime && ['image/png', 'image/jpeg', 'image/webp'].includes(mime)) {
          const bytes = Buffer.from(await imgRes.arrayBuffer());

          if (bytes.length) picture = 'data:' + mime + ';base64,' + bytes.toString('base64');
        }
      } catch {
        // 图片获取失败，跳过
      }
    }

    // 领取生日卡片
    const result = await claimBirthdayDraw(uid, token, cookieData.ck, region.server, gameBiz, role.role_id);
    const status = result === 'success' ? role.name + '的生日卡片领取成功' : role.name + ' · ' + result;

    await sendResult(event, 'gs', '留影叙佳期', status, actions, picture);
  }
};
