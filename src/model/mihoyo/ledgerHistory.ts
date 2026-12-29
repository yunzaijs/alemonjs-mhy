import { getIoRedis } from '@alemonjs/db';
import { mihoyoKeys } from '../keys';
import { getUserMainUid, getUserCookie } from './account';
import { formatLedgerMonth } from './ledger';
import { queryMihoyoApi } from './query';
type Game = 'gs' | 'sr';
type Period = { year: number; month: number };
type Totals = { amount: number; extra: number; at: number };
export function ledgerState(period: Period, at?: number, now = Date.now()) {
  if (!at) return '未收录';
  const end = Date.UTC(period.year, period.month, 1) - 28800000;

  return at >= end ? '已结月' : now < end ? '本月累计' : '月中快照';
}
export function ledgerPeriods(text: string, now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Shanghai' }))) {
  const year = now.getFullYear();
  const target = text.match(/(今年|去年|20\d\d年)/)?.[1];
  const selected = target === '今年' ? year : target === '去年' ? year - 1 : Number(target?.slice(0, 4));
  const recent = Array.from({ length: 3 }, (_, offset) => {
    const date = new Date(year, now.getMonth() - offset, 1);

    return { year: date.getFullYear(), month: date.getMonth() + 1 };
  });
  const periods = target
    ? Array.from({ length: selected > year ? 0 : selected === year ? now.getMonth() + 1 : 12 }, (_, i) => ({ year: selected, month: i + 1 }))
    : recent.slice().reverse();

  return { title: target ? selected + '年' : '近三个月', periods, recent };
}
export function ledgerTotals(game: Game, period: Period, data: Record<string, unknown>) {
  const month = String(data?.data_month ?? '').replace('-', '');

  if (
    month &&
    (!/^\d{1,2}$|^\d{6}$/.test(month) || Number(month.slice(-2)) !== period.month || (month.length === 6 && Number(month.slice(0, 4)) !== period.year))
  )
    return;
  const values = data?.month_data as Record<string, unknown> | undefined;
  const amount = game === 'gs' ? values?.current_primogems : values?.current_hcoin;
  const extra = game === 'gs' ? values?.current_mora : values?.current_rails_pass;

  if (typeof amount === 'number' && typeof extra === 'number' && Number.isSafeInteger(amount) && Number.isSafeInteger(extra) && amount >= 0 && extra >= 0)
    return { amount, extra, at: Date.now() };
}
export async function readMonth(userId: string, game: Game, period: Period, expected?: string) {
  const result = await queryMihoyoApi({ userId, game, api: 'ys_ledger', query: { month: formatLedgerMonth(period, game) }, cached: false });
  const totals = result.success && result.uid && (!expected || expected === result.uid) ? ledgerTotals(game, period, result.data) : undefined;

  let saved = false;

  if (totals && result.uid) {
    const key = mihoyoKeys.ledgerMonth(userId, game, result.uid, period.year, period.month);

    try {
      saved = (await getIoRedis().setex(key, 800 * 86400, JSON.stringify(totals))) === 'OK';
    } catch {
      // 历史写入失败仍返回本次已获取的官方数据。
    }
  }

  return { result, totals, saved };
}
export async function ledgerHistory(userId: string, game: Game, text: string) {
  const uid = await getUserMainUid(userId, game);
  const owns = async () => !!uid && (await getUserCookie(userId))?.uids?.[game]?.includes(uid);

  if (!uid || !(await owns())) return '请先登录并切换至当前账号已绑定的角色。';
  const { periods, recent, title } = ledgerPeriods(text);

  if (!periods.length) return '暂时不能查询未来年份。';
  const months = await Promise.all(
    periods.map(async period => {
      if (recent.some(p => p.year === period.year && p.month === period.month)) {
        const fresh = await readMonth(userId, game, period, uid).catch(() => null);

        if (fresh?.totals) return { ...period, ...fresh.totals, stored: false };
      }
      try {
        const raw = await getIoRedis().get(mihoyoKeys.ledgerMonth(userId, game, uid, period.year, period.month));
        const cached: Totals = JSON.parse(raw || 'null');

        if (cached && [cached.amount, cached.extra, cached.at].every(v => Number.isSafeInteger(v) && v >= 0)) return { ...period, ...cached, stored: true };
      } catch {
        /* 单月损坏不影响其他月份 */
      }

      return { ...period, amount: undefined, extra: undefined, stored: false, at: undefined };
    })
  );

  if (uid !== (await getUserMainUid(userId, game)) || !(await owns())) return '角色已切换，请重新查询。';

  return { game, uid, title, months };
}
