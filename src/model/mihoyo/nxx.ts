import { generateDs } from './mysApi';
import { requestRecord } from './recordRequest';

export type NxxMetric = [string, string];
export async function lawyerRecord(ck: string, ltuid: string, uid: string, region: string): Promise<{ items: NxxMetric[]; notice?: string }> {
  if (!/^\d+$/.test(ltuid)) return { items: [], notice: '无法识别米游社账号，请重新扫码登录。' };
  const q = 'uid=' + ltuid;
  const result = await requestRecord('https://api-takumi-record.mihoyo.com/game_record/card/wapi/getGameRecordCard?' + q, ck, generateDs(q, '', 'cn'));

  if ('error' in result) return { items: [], notice: result.error };
  const list = result.data.list;

  if (!Array.isArray(list)) return { items: [], notice: '战绩卡数据异常，请稍后重试。' };
  const card = list.find(x => Number(x?.game_id) === 4 && String(x.game_role_id ?? x.game_uid) === uid && (!x.region || x.region === region));

  if (!card) return { items: [], notice: '米游社未返回此角色的未定战绩卡，仅展示角色资料。' };
  if (card.is_public === false || card.is_public === 0 || card.is_public === '0' || card.is_public === 'false')
    return { items: [], notice: '战绩卡未公开，仅展示角色资料。' };
  const items: NxxMetric[] = [];

  for (const field of Array.isArray(card.data) ? card.data : []) {
    if (typeof field?.name === 'string' && field.name.trim() && ['string', 'number'].includes(typeof field.value) && String(field.value).trim())
      items.push([field.name.slice(0, 24), String(field.value).slice(0, 48)]);
  }

  return items.length ? { items } : { items, notice: '战绩卡暂无可展示的统计。' };
}
