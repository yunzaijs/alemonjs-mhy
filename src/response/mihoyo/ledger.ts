import { archivePreference } from '@src/model/mihoyo/monthlyArchive';
import { rulesByGame } from '@src/constants/mihoyo';
import { resolveGame } from '@src/model/mw';
import { queryFailure, sendCard, gameHelp, type CardButton, gamePrefix } from './cardReply';
import { resolveLedgerMonth } from '@src/model/mihoyo/ledger';
/**
 * 札记 / 原石统计 / 星琼统计
 * 命令: /札记 / /原石 / /星琼 / /原石6月
 */
import LedgerCard, { type LedgerData } from '@src/img/views/LedgerCard.js';
import { ledgerHistory, readMonth } from '@src/model/mihoyo/ledgerHistory';
import { IncomeReport } from '@src/img/views/ServiceReports';
import type { MihoyoGame } from '@src/model/mihoyo/types';
import { createEvent, EventsEnum } from 'alemonjs';
import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';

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

  const coin = game === 'gs' ? '原石' : '星琼',
    base = gamePrefix[game],
    stats = coin + '统计';

  if (text.endsWith('月末归档')) {
    if (event.name !== 'private.message.create') return sendCard(event, false, [[gameHelp(game)]], '请在私聊管理月末归档。');
    const status = await archivePreference(userId, game, text);

    return sendCard(
      event,
      false,
      [
        [
          ['开启', base + '开启月末归档'],
          ['关闭', base + '关闭月末归档'],
          ['今年', base + '今年' + stats]
        ]
      ],
      status
    );
  }
  if (text.endsWith('统计')) {
    const report = await ledgerHistory(userId, game, text);
    const nav: CardButton[][] = [
      [
        ['近三月', base + stats],
        ['今年', base + '今年' + stats],
        ['去年', base + '去年' + stats]
      ],
      [['本月', base + coin], gameHelp(game)]
    ];

    if (typeof report === 'string') return sendCard(event, false, nav, report);

    return sendCard(
      event,
      renderComponentIsHtmlToBuffer(IncomeReport, { data: report }),
      nav,
      report.months.map(m => m.year + '.' + m.month + ' ' + coin + ' ' + (m.amount ?? '未收录')).join('\n')
    );
  }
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
  const { result } = await readMonth(userId, game, period);

  if (!result.success) return queryFailure(event, game, e.MessageText.trim(), `[${GAME_NAMES[game]}札记] ${result.message}`);

  const cardData = { ...result.data, game, uid: result.uid ?? '' } as LedgerData;
  const cmd = game === 'gs' ? '/原神札记' : '/星铁星琼';
  const current = new Date().getMonth();
  const rows: CardButton[][] = [
    [
      ['前月', cmd + (((current + 10) % 12) + 1) + '月'],
      ['上月', cmd + (current || 12) + '月'],
      ['本月', cmd],
      ['统计', base + stats],
      ['体力', gamePrefix[game] + '体力'],
      gameHelp(game)
    ]
  ];

  await sendCard(
    event,
    renderComponentIsHtmlToBuffer(LedgerCard, { data: cardData }),
    rows,
    [
      cardData.data_month + ' · 收支',
      cardData.game === 'gs'
        ? '原石 ' + (cardData.month_data?.current_primogems ?? '—') + '\n摩拉 ' + (cardData.month_data?.current_mora ?? '—')
        : '星琼 ' + (cardData.month_data?.current_hcoin ?? '—') + '\n通票 ' + (cardData.month_data?.current_rails_pass ?? '—'),
      ...(cardData.month_data?.group_by ?? []).slice(0, 5).map(x => (x.action_name || x.action) + ' ' + x.num)
    ].join('\n')
  );
};
