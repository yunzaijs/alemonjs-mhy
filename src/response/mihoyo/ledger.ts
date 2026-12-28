import { rulesByGame } from '@src/constants/mihoyo';
import { resolveGame } from '@src/model/mw';
import { sendCard, gameHelp, type CardButton, gamePrefix } from './cardReply';
import { resolveLedgerMonth, formatLedgerMonth } from '@src/model/mihoyo/ledger';
/**
 * 札记 / 原石统计 / 星琼统计
 * 命令: #札记 / #原石 / #星琼 / #原石6月
 */
import LedgerCard, { type LedgerData } from '@src/img/views/LedgerCard.js';
import { queryMihoyoApi } from '@src/model/mihoyo/query';
import type { MihoyoGame } from '@src/model/mihoyo/types';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from 'jsxp';

const GAME_NAMES: Record<MihoyoGame, string> = {
  gs: '原神',
  sr: '星穹铁道',
  zzz: '绝区零'
};

const MONTH_CN: Record<string, number> = {
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
  十: 10,
  十一: 11,
  十二: 12
};

const parseMonth = (text: string): number => {
  const cleaned = text.trim();

  if (!cleaned) {
    return new Date().getMonth() + 1;
  }

  const monthStr = cleaned.replace(/月$/, '');

  // 数字月份
  const num = Number(monthStr);

  if (!isNaN(num) && num >= 1 && num <= 12) {
    return num;
  }

  // 中文月份
  if (MONTH_CN[monthStr] !== undefined) {
    return MONTH_CN[monthStr];
  }

  return NaN;
};

// ─── 入口 ────────────────────────────────────────────

export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['message.create', 'private.message.create']
  });

  const userId = event.UserId;
  const text = e.MessageText ?? '';
  const game = resolveGame(text);

  if (game === 'bh3') return;

  if (game === 'zzz') return sendCard(event, false, [[gameHelp(game)]], '绝区零暂不支持此查询。');

  const month = parseMonth(rulesByGame[game].ledger.exec(text)?.[1] ?? '');

  const period = resolveLedgerMonth(month);

  if (!period) {
    await sendCard(
      event,
      false,
      [[['本月', gamePrefix[game] + '札记'], gameHelp(game)]],
      Number.isNaN(month) ? '月份应为 1 至 12，例如 ' + gamePrefix[game] + '札记6月' : '札记仅支持本月和前两个月。'
    );

    return;
  }
  // 星铁月份格式为 YYYYMM
  const queryMonth = formatLedgerMonth(period, game);

  const result = await queryMihoyoApi({
    userId,
    game,
    api: 'ys_ledger',
    query: { month: queryMonth },
    cached: false
  });

  if (!result.success) return sendCard(event, false, [[['登录教程', '/米游社ck帮助'], gameHelp(game)]], `[${GAME_NAMES[game]}札记] ${result.message}`);

  const cardData = { ...result.data, game, uid: result.uid ?? '' } as LedgerData;
  const cmd = game === 'gs' ? '/原神札记' : '/星铁星琼';
  const current = new Date().getMonth();
  const rows: CardButton[][] = [
    [
      ['前月', cmd + (((current + 10) % 12) + 1) + '月'],
      ['上月', cmd + (current || 12) + '月'],
      ['本月', cmd],
      ['体力', gamePrefix[game] + '体力'],
      gameHelp(game)
    ]
  ];

  await sendCard(event, renderComponentIsHtmlToBuffer(LedgerCard, { data: cardData }), rows);
};
