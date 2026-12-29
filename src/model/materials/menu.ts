import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { localDirectory } from '../mihoyo/bh2Catalog';
import { keys, packs, currentPack, installed, bundled, publishedPack, missingMaterials, type Pack } from './materials';
const names = {
  gs: '原神',
  sr: '星穹铁道',
  zzz: '绝区零',
  common: '公共与旧版',
  bh3: '崩坏3',
  hyg: '星布谷地',
  bh2: '崩坏学园2',
  nxx: '未定事件簿',
  hna: '因缘精灵'
};

type Group = keyof typeof names;
function group(k: Pack): Group {
  if (['common', 'gs', 'sr', 'icons'].includes(k)) return 'common';

  return k.replace(/[A-Z].*$/, '') as Group;
}
async function catalog(local: boolean) {
  const row = { label: '角色与装备图鉴', version: '', size: '', status: '未安装', installed: false, warn: false };

  if (!local) return row;
  try {
    const m = JSON.parse(await readFile(join(await localDirectory(), 'manifest.json'), 'utf8'));

    if (!m.version || !Number.isInteger(m.entries)) throw Error();

    return { ...row, version: 'v' + m.version, size: m.entries + ' 条', installed: true, status: '已安装' };
  } catch {
    return { ...row, status: '异常', warn: true };
  }
}
export async function materialMenu(local: boolean) {
  let ready = 0,
    size = 0;
  const bh2 = await catalog(local);
  const groups = (Object.keys(names) as Group[]).map(id => {
    const rows =
      id === 'bh2'
        ? [bh2]
        : keys
            .filter(k => group(k) === id)
            .map(k => {
              const active = installed(k);
              const current = currentPack(k);
              const available = bundled(k) ?? publishedPack(k);
              const info = active ? current : available;
              const update = active && available.version > current.version;
              const broken = !active && current.version > 1;

              if (active) {
                ready++;
                size += Number(info.size);
              }
              const label = id === 'common' ? packs[k].label : packs[k].label.replace(/^(原神|星铁|绝区零|崩坏3|星布谷地|未定事件簿|因缘精灵)/, '');

              return {
                label,
                version: 'v' + info.version,
                size: info.size + ' MiB',
                installed: active,
                warn: update || broken,
                status: broken ? '待修复' : update ? '可更新' : active ? '已安装' : '未安装'
              };
            });

    return { id, name: names[id], rows };
  });

  return { groups, ready, total: keys.length, size: size.toFixed(1), missing: missingMaterials().length };
}
export type MaterialMenu = Awaited<ReturnType<typeof materialMenu>>;
