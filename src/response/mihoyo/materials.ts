import { replyText } from '@src/model/replyText';
import { buttonLayout } from './buttonLayout';
import MaterialsCard from '@src/img/views/MaterialsCard';
import { materialMenu } from '@src/model/materials/menu';
import { renderComponentIsHtmlToBuffer } from '@src/model/renderCard';
import { sendCard } from './cardReply';
import { hasBh2, auditBh2 } from '@src/model/materials/bh2';
import { updateBh2Catalog } from '@src/model/mihoyo/bh2Update';
import type { Transfer } from '@src/model/materials/materialMirrors';
import {
  materialStatus,
  materialFailure,
  publishedPack,
  installMaterials,
  checkMaterials,
  uninstallMaterials,
  materialSelection,
  project,
  readMissing,
  keys,
  packs
} from '@src/model/materials/materials';
import { createEvent, EventsEnum, Format, getConfigValue, useMessage } from 'alemonjs';

type Button = [label: string, command: string];
const status: Button = ['素材状态', '/米游素材'];
const check: Button = ['检查素材', '/米游检查素材'];
const update: Button = ['更新素材', '/米游更新素材'];
const repair: Button = ['修复素材', '/米游修复素材'];

const menuButtons: Button[][] = [
  [
    ['装原神', '/米游安装素材 原神'],
    ['装星铁', '/米游安装素材 星铁']
  ],
  [
    ['装绝区零', '/米游安装素材 绝区零'],
    ['装崩坏3', '/米游安装素材 崩坏3']
  ],
  [
    ['装崩坏2', '/米游安装素材 崩坏2'],
    ['装星布', '/米游安装素材 星布谷地']
  ],
  [
    ['装未定资讯', '/米游安装素材 未定事件簿'],
    ['装因缘资讯', '/米游安装素材 因缘精灵']
  ],
  [check, update, repair, ['查缺失', '/米游缺失素材']]
];

export function materialBubble(text: string, stage: 'denied' | 'menu' | 'progress' | 'result', action = '', arg = '', failed = false) {
  const format = Format.create().addText(replyText(text));

  if (stage === 'denied') {
    return format;
  }
  const rows: Button[][] = [];

  if (stage === 'menu') {
    rows.push(...menuButtons);
  } else if (stage === 'progress') {
    rows.push([status]);
  } else {
    const next: Button[] = [];
    const target = arg ? ' ' + arg : '';

    if (failed && action === '检查') {
      next.push(['修复异常', repair[1] + target]);
    } else if (failed && ['安装', '更新', '修复'].includes(action)) {
      next.push(['重试' + action, '/米游' + action + '素材' + target]);
    } else if (action === '安装' && ['原神', '星铁', '绝区零'].includes(arg)) {
      next.push(['加装高清', '/米游安装素材 ' + arg + '高清']);
    }
    next.push(status);
    rows.push(next, [check, update]);
  }
  const group = Format.createButtonGroup();

  for (const row of buttonLayout(rows)) {
    group.addRow();
    for (const [label, cmd] of row) {
      group.addButton(label, cmd, { type: 'command', autoEnter: true, style: 'blue', rawData: {} });
    }
  }
  format.addButtonGroup(group);

  return format;
}

export function transferText({ host, bytes, rate }: Transfer) {
  const source = host === 'github.com' ? 'GitHub 直连' : host;

  return bytes ? source + ' · ' + (bytes / 1048576).toFixed(2) + ' MiB · ' + (rate / 1048576).toFixed(2) + ' MiB/s' : source + ' · 正在连接';
}

export default async (e: EventsEnum) => {
  const event = createEvent({
    event: e,
    selects: ['private.message.create', 'message.create', 'interaction.create', 'private.interaction.create']
  });
  const [message] = useMessage(event);
  const reply = (...args: Parameters<typeof materialBubble>) => message.send({ format: materialBubble(...args), replyId: event.MessageId });

  if (!event.IsMaster) {
    await reply('仅机器人主人可以管理素材。', 'denied');

    return;
  }
  const [, action, arg = ''] = e.MessageText.trim().match(/(?:米游社?|米哈游|喵喵|miao)(安装|更新|检查|修复|卸载|缺失)素材\s*(.*)$/i) ?? [];
  const local = await hasBh2();
  const bh2 = /^(崩坏(?:学园)?[2二]|崩[2二]|bh2)(图鉴)?$/i.test(arg);
  const legacy = /喵喵|miao/i.test(e.MessageText);
  const legacyAll = legacy && arg === '全部';
  // 保持三游旧安装指令的下载范围，新增资讯包仍可按名称单装。
  const originalOnly = legacyAll || (legacy && action === '安装' && ['原神', '星铁', '绝区零', 'zzz'].includes(arg));
  const includeCatalog =
    !legacyAll && (bh2 || ((!arg || arg === '全部') && ['检查', '更新', '修复', '缺失'].includes(action) && local) || (arg === '全部' && action === '安装'));
  const status = await materialStatus();
  const choices = materialSelection(action, arg, status).filter(k => !originalOnly || project(k) === 'alemonjs-miao');
  const reports: string[] = [];

  if (includeCatalog) {
    try {
      if (action === '卸载') reports.push('崩坏2图鉴由独立更新器维护，保留原目录。');
      else if (action === '检查' || action === '缺失') {
        if (!local) reports.push('崩坏2图鉴未安装');
        else {
          const a = await auditBh2();

          reports.push(
            '崩坏2 ' + a.version + ' · ' + a.total + ' 条 · 复用 ' + a.reused + ' · 缺图 ' + a.missing.length + ' · 损坏 ' + a.broken.length,
            ...[...a.missing, ...a.broken].slice(0, 10)
          );
        }
      } else reports.push(await updateBh2Catalog(action === '修复'));
    } catch {
      reports.push('崩坏2图鉴异常，请执行 /米游修复素材 崩坏2');
    }
  }
  if (action === '缺失') {
    const missing = await readMissing(status);

    reports.push('本次启动以来已安装包未命中 ' + missing.length + ' 项' + (missing.length > 12 ? '（仅列前 12 项）' : ''), ...missing.slice(0, 12));
  }
  if (action === '缺失' || bh2 || (!choices.length && reports.length)) return reply(reports.join('\n'), 'result', action, arg);
  if (!choices.length) {
    const fallback = [
      '米游素材 · 已安装 ' + keys.filter(k => status.get(k)!.ready).length + ' 包',
      '崩坏2图鉴 · ' + (local ? '已安装' : '未安装'),
      ...keys.map(key => {
        const { ready, pack, local } = status.get(key)!;
        const p = ready ? pack : (local ?? publishedPack(key));

        return packs[key].label + ' · ' + (ready ? '已安装' : '未安装') + (p ? ' v' + p.version + ' · ' + p.size + ' MiB' : '');
      }),
      '',
      '【按需安装】',
      '/米游安装素材 原神',
      '/米游安装素材 星铁装备',
      '/米游安装素材 绝区零高清',
      '游戏名安装常规包，高清和原神七圣召唤单选。全部包含高清，崩坏3高清约 970 MiB。',
      '',
      '【维护】',
      '/米游缺失素材',
      '/米游检查素材',
      '/米游修复素材',
      '/米游更新素材',
      '/米游卸载素材 星铁高清'
    ].join('\n');

    if (action) return reply(fallback, 'menu');
    const image = materialMenu(local, status).then(data => renderComponentIsHtmlToBuffer(MaterialsCard, { data }));

    return sendCard(event, image, menuButtons, fallback);
  }
  const config = getConfigValue<Record<string, { githubMirrors?: string[]; autoGithubMirrors?: boolean }>>();
  const results: string[] = reports;

  const settings = { ...config?.['alemonjs-miao'], ...config?.['alemonjs-mhy'] };
  const initial = reports.length;
  let failed = false;
  let notices = 0;
  let nextNotice = Date.now() + 8000;
  let sending: Promise<unknown> | undefined;

  await reply('正在' + action + '素材，共 ' + choices.length + ' 包', 'progress');
  for (const key of choices) {
    try {
      if (action === '检查') {
        results.push(await checkMaterials(key));
      } else if (action === '卸载') {
        results.push(await uninstallMaterials(key));
      } else {
        let last: Transfer | undefined;
        const result = await installMaterials(key, settings?.githubMirrors, action === '更新', action === '修复', {
          automatic: settings?.autoGithubMirrors,
          report(progress) {
            last = progress;
            if (notices >= 2 || !progress.bytes || Date.now() < nextNotice) {
              return;
            }
            notices++;
            nextNotice = Date.now() + 30000;
            const text = '下载中 ' + (results.length - initial + 1) + '/' + choices.length + ' · ' + packs[key].label + '\n' + transferText(progress);

            sending = Promise.resolve(sending)
              .then(() => reply(text, 'progress'))
              .catch(() => undefined);
          }
        });

        results.push(result + (last?.bytes ? '\n' + transferText(last) : ''));
      }
    } catch (error) {
      failed = true;
      logger.error('[mhy] 素材处理失败', error);
      results.push(packs[key].label + action + '失败 · ' + materialFailure(error) + (action === '检查' ? '，请修复该包' : ''));
    }
  }
  await sending;
  await reply((choices.length > 1 ? action + '完成 · ' + choices.length + ' 个包\n\n' : '') + results.join('\n\n'), 'result', action, arg, failed);
};
