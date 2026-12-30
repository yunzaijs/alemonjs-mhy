import aliases from '../../assets/artworkAliases.json';
import { downloadSources, transferClient, type ReportTransfer } from './materialMirrors.js';
import published from '../../assets/material-manifests.json';
import { artKey, faceAliases, libraries, library, type Library, type ArtGame } from './artworkKeys.js';
import { facePattern, iconPattern, materialFormat, parseCatalog, blobPattern } from './materialFormat.js';
import { createHash } from 'node:crypto';
import { files, compatibility, externalDirectory, legacyDirectory } from '../files';
import { posix } from 'node:path';

const { join, dirname } = posix;
const { mkdir, rename, readFile, writeFile, unlink } = files;
const { readSync } = compatibility;

const indexed = Object.fromEntries(
  Object.entries(libraries).map(([key, [label, slug]]) => [
    key,
    { label, branch: 'materials-' + slug, revision: 'absent-' + key, count: 0, size: '0.0', digest: '' }
  ])
) as Record<Library, { label: string; branch: string; revision: string; count: number; size: string; digest: string }>;

export const packs = {
  ...indexed,
  gs: {
    label: '原神头像',
    branch: 'materials-gs',
    revision: '834d334423595d84623d70cbd1071d108ae0ea59',
    count: 117,
    size: '3.3',
    digest: '8ab896d74e2f0b55502ae8835cdf234308d3d0a9b6eb44d42395923fdfc29dbe'
  },
  sr: {
    label: '星铁头像',
    branch: 'materials-sr',
    revision: '1ed1541fc7f66ac02b3f8363c38e1ab0fcd1d77c',
    count: 90,
    size: '3.2',
    digest: '84459ba31925416360717754f391c31c9480641278f565a5a52568dcd2440dbe'
  },
  icons: {
    label: '星铁图标',
    branch: 'materials',
    revision: 'ba05bf18bf9a14b18c6bbfe017af7de82417c245',
    count: 1420,
    size: '23.1',
    digest: 'a436ef7862b86352922e98a403c0da56c5c1eff78befae65d90c70edae726487'
  }
};
export type Pack = keyof typeof packs;
export const keys = Object.keys(packs) as Pack[];
const custom = externalDirectory(process.env.MHY_MATERIAL_DIR ?? process.env.MIAO_MATERIAL_DIR);
// 旧版喵喵与米游共享安装目录。已安装的包沿用原位置，新增包默认交给 FileStore。
const legacy = 'data/alemonjs-miao/materials';
const locations = new Map<Pack, string>();

function root(key: Pack) {
  if (custom) return custom;
  let dir = locations.get(key);

  if (!dir) {
    const old = legacyDirectory(join(legacy, key + '.json')) || legacyDirectory(join(legacy, packs[key].revision, 'complete'));

    dir = old ? externalDirectory(legacy)! : 'materials';
    locations.set(key, dir);
  }

  return dir;
}
const bundle = (key: Pack) => {
  const branch = packs[key].branch;

  if (custom) return externalDirectory(join(custom, '..', 'bundles', branch))!;

  return legacyDirectory(join(legacy, '..', 'bundles', branch)) ?? join('bundles', branch);
};
const indexes = new Map<Pack, Record<string, string>>();
const isLibrary = (key: Pack): key is Library => Object.hasOwn(libraries, key);
const sha = (data: Buffer) => createHash('sha256').update(data).digest('hex');

export const project = (key: Pack) => (/^(bh3|hyg|hna|nxx|gsCards|gsNews|srNews|zzzNews)/.test(key) ? 'alemonjs-mhy' : 'alemonjs-miao');

type Manifest = { key: Pack; version: number; count: number; digest: string; size: string };
const pointer = (key: Pack) => join(root(key), key + '.json');
const target = (pack: Manifest) => join(root(pack.key), pack.version === 1 ? packs[pack.key].revision : pack.key + '-' + pack.digest);

function valid(key: Pack, data: Manifest) {
  return (
    data?.key === key &&
    Number.isSafeInteger(data.version) &&
    data.version >= 2 &&
    Number.isInteger(data.count) &&
    data.count > 0 &&
    data.count <= 20000 &&
    typeof data.digest === 'string' &&
    /^[a-f0-9]{64}$/.test(data.digest) &&
    typeof data.size === 'string' &&
    /^\d{1,3}\.\d$/.test(data.size)
  );
}

function complete(pack: Manifest) {
  if (!pack.digest) {
    return false;
  }
  try {
    return readSync(join(target(pack), 'complete')).toString() === pack.digest;
  } catch {
    return false;
  }
}
function baseline(key: Pack): Manifest {
  const { count, digest, size } = packs[key];

  return { key, version: 1, count, digest, size };
}
const active = new Map<Pack, Manifest>();

// 同步入口供喵喵旧版渲染器和校验脚本调用。插件内部使用下面的异步读取。
export function currentPack(key: Pack) {
  if (!active.has(key)) {
    try {
      const pack = JSON.parse(readSync(pointer(key)).toString());

      if (valid(key, pack)) {
        active.set(key, pack);
      }
    } catch {
      // 旧版使用提交号目录，无需迁移。
    }
    if (!active.has(key)) {
      active.set(key, baseline(key));
    }
  }

  return active.get(key)!;
}
export function installed(key: Pack) {
  return complete(currentPack(key));
}

async function loadPack(key: Pack) {
  const cached = active.get(key);

  if (cached) return cached;
  let found = baseline(key);

  try {
    const info = JSON.parse(await files.text(pointer(key)));

    if (valid(key, info)) found = info;
  } catch (error) {
    if (!(error instanceof SyntaxError) && (error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  if (!active.has(key)) active.set(key, found);

  return active.get(key)!;
}
async function isComplete(pack: Manifest) {
  return !!pack.digest && (await files.text(join(target(pack), 'complete')).catch(() => '')) === pack.digest;
}
async function loadBundle(key: Pack): Promise<Manifest | undefined> {
  try {
    const info = JSON.parse(await files.text(join(bundle(key), 'materials.json')));

    if (valid(key, info)) return info;
  } catch {
    /* 未提供离线包 */
  }
}
export async function materialStatus() {
  return new Map(
    await Promise.all(
      keys.map(async key => {
        const pack = await loadPack(key);
        const [ready, local, pointed] = await Promise.all([isComplete(pack), loadBundle(key), files.exists(pointer(key))]);

        return [key, { pack, ready, local, pointed }] as const;
      })
    )
  );
}

// 校验清单只信任官方仓库，Git 镜像只负责传输图片。
export function publishedPack(key: Pack): Manifest {
  return { ...published[key], key };
}

async function latest(key: Pack): Promise<Manifest | undefined> {
  const branch = packs[key].branch;
  const urls = [
    'https://raw.githubusercontent.com/yunzaijs/' + project(key) + '/' + branch + '/materials.json',
    'https://api.github.com/repos/yunzaijs/' + project(key) + '/contents/materials.json?ref=' + branch
  ];

  for (const url of urls) {
    let pack: Manifest;

    try {
      const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(5000), headers: { Accept: 'application/vnd.github.raw+json' } });

      if (res.status === 404 && !isLibrary(key)) {
        return baseline(key);
      }
      if (!res.ok) {
        throw Error('HTTP ' + res.status);
      }
      pack = await res.json();
    } catch (error) {
      globalThis.logger?.warn('[mhy] 清单请求失败', key, new URL(url).host, error);
      continue;
    }
    if (!valid(key, pack)) {
      throw Error('素材清单无效');
    }

    return pack;
  }

  return undefined;
}

export function artwork(game: ArtGame, type: string, name: string, detail = '') {
  if (!name) {
    return;
  }
  const key = library(game, type);

  if (!isLibrary(key)) return;
  const pack = currentPack(key);

  if (!pack.digest) {
    return;
  }
  let index = indexes.get(key);

  if (!index) {
    try {
      index = parseCatalog(readSync(join(target(pack), 'catalog.json')));
      indexes.set(key, index);
    } catch {
      return;
    }
  }

  const file = lookup(index, game, type, name, detail);

  return file ? imageData(key, file) : undefined;
}

function lookup(index: Record<string, string>, game: ArtGame, type: string, name: string, detail: string) {
  const raw = String(name).trim();
  const numeric = /^#?(\d+)$/.exec(raw)?.[1];
  const canonical =
    game === 'gs' && type === 'item' && Object.hasOwn(aliases.ores, raw)
      ? aliases.ores[raw as keyof typeof aliases.ores]
      : game === 'sr' && numeric && ['artifact', 'part'].includes(type)
        ? ((aliases.sets as Record<string, string>)[numeric] ?? raw)
        : raw;
  const label = game === 'zzz' && type === 'artifact' ? canonical.replace(/\s*[[【（(][1-6][\]】）)]$/, '') : canonical;
  const file =
    (numeric ? index[artKey(game, type, '#' + numeric, detail)] : undefined) ??
    index[artKey(game, type, label, detail)] ??
    (label !== raw ? index[artKey(game, type, raw, detail)] : undefined) ??
    (game === 'zzz' && type === 'face' && Object.hasOwn(faceAliases, numeric ? '#' + numeric : raw)
      ? index[artKey(game, type, faceAliases[numeric ? '#' + numeric : raw], detail)]
      : undefined);

  return file;
}

export async function readArtwork(game: ArtGame, type: string, name: string, detail = '') {
  const key = library(game, type);

  if (!name || !isLibrary(key)) return;
  try {
    const pack = await loadPack(key);

    if (!pack.digest) return;
    let index = indexes.get(key);

    if (!index) {
      index = parseCatalog(await readFile(join(target(pack), 'catalog.json')));
      if (active.get(key) === pack) indexes.set(key, index);
    }
    const path = lookup(index, game, type, name, detail);

    if (path && blobPattern.test(path)) return encodeImage(key, path, await readFile(join(target(pack), path)));
  } catch {
    /* 本地素材缺失时由调用方使用在线图片 */
  }
}
export function imageData(key: Pack, path: string) {
  if (isLibrary(key) ? !blobPattern.test(path) : !(key === 'icons' ? iconPattern : facePattern).test(path)) {
    return undefined;
  }
  try {
    const data = readSync(join(target(currentPack(key)), path));

    return encodeImage(key, path, data);
  } catch {
    return undefined;
  }
}
function encodeImage(key: Pack, path: string, data: Buffer) {
  if (isLibrary(key) && 'files/' + sha(data) !== path) return;
  const type = materialFormat(data, key === 'icons', key.startsWith('bh3Art'));

  return type ? 'data:image/' + type + ';base64,' + data.toString('base64') : undefined;
}

export function resolveIcon(name: string) {
  return imageData('icons', name) ?? '';
}

export function sources(mirrors: unknown, key: Pack = 'common') {
  const repository = 'https://github.com/yunzaijs/' + project(key) + '.git';
  const urls = new Set<string>();

  if (Array.isArray(mirrors)) {
    for (const value of mirrors) {
      if (typeof value !== 'string') {
        continue;
      }
      try {
        const prefix = new URL(value.trim());

        if (prefix.protocol === 'https:' && !prefix.username && !prefix.password && !prefix.search && !prefix.hash) {
          urls.add(prefix.href.replace(/\/+$/, '') + '/' + repository);
        }
      } catch {
        continue;
      }
    }
  }
  urls.add(repository);

  return [...urls];
}

async function download(pack: Manifest, url: string, dir: string, report?: ReportTransfer) {
  const output = join(dir, 'verified');

  if (!url) {
    const from = bundle(pack.key);
    const paths = await filesAt(from, pack.key);

    for (const folder of new Set(paths.map(dirname))) {
      await mkdir(join(output, folder));
    }
    let bytes = 0;

    for (const path of paths) {
      const source = join(from, path);
      const info = await files.stat(source);

      bytes += info.size;
      if (!info.isFile() || bytes > 256 * 1024 * 1024) throw Error('超过容量限制');
      await writeFile(join(output, path), await readFile(source));
    }
  } else {
    await clone(pack, url, dir, output, report);
  }
  await verify(output, pack);
  await writeFile(join(output, 'complete'), pack.digest);
  const dest = target(pack);
  const backup = join(root(pack.key), '.previous-' + pack.key + '-' + dir.split('.install-').pop());
  let moved = false;

  try {
    await rename(dest, backup);
    moved = true;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw e;
    }
  }
  try {
    await rename(output, dest);
  } catch (error) {
    if (moved) {
      await rename(backup, dest);
    }
    throw error;
  }
  if (moved) {
    // 只回收已替换的受管文件。自定义文件和操作失败的备份保留在安装目录。
    try {
      for (const path of await filesAt(backup, pack.key)) {
        await unlink(join(backup, path));
      }
      await unlink(join(backup, 'complete')).catch(() => undefined);
      for (const folder of ['files', 'icon/item', 'icon/skill', 'icon', 'face', '']) {
        await compatibility.removeEmpty(join(backup, folder)).catch(() => undefined);
      }
    } catch {
      globalThis.logger?.warn('[mhy] 已保留旧素材目录', backup);
    }
  }
}
function allowed(key: Pack, path: string) {
  return isLibrary(key) ? path === 'catalog.json' || blobPattern.test(path) : (key === 'icons' ? iconPattern : facePattern).test(path);
}
async function filesAt(dir: string, key: Pack) {
  const paths: string[] = [];
  const folders = isLibrary(key) ? ['', 'files'] : key === 'icons' ? ['icon/item', 'icon/skill'] : ['face'];

  for (const folder of folders) {
    const entries = await files.readdir(join(dir, folder)).catch(error => {
      if (error.code !== 'ENOENT') throw error;

      return [];
    });

    for (const entry of entries) {
      const path = join(folder, entry);

      if (allowed(key, path)) paths.push(path);
    }
  }

  return paths.sort();
}
async function verify(dir: string, pack: Manifest) {
  const paths = await filesAt(dir, pack.key);
  const indexed = isLibrary(pack.key);

  if (paths.length !== pack.count + Number(indexed)) {
    throw Error('数量不匹配');
  }
  const hash = createHash('sha256');
  let total = 0;

  for (const path of paths) {
    const data = await readFile(join(dir, path));

    total += data.length;
    if (total > 256 * 1024 * 1024) {
      throw Error('超过容量限制');
    }
    if (path === 'catalog.json') {
      const rows = parseCatalog(data);

      for (const id of Object.keys(rows)) {
        const [game, type] = id.split('|');

        if (library(game as ArtGame, type) !== pack.key) {
          throw Error('素材分区错误');
        }
      }
      const refs = new Set(Object.values(rows));

      if (refs.size !== pack.count || paths.some(p => p !== path && !refs.has(p))) {
        throw Error('索引引用不完整');
      }
    } else if (!materialFormat(data, pack.key === 'icons', pack.key.startsWith('bh3Art')) || (indexed && path !== 'files/' + sha(data))) {
      throw Error('图片损坏 ' + path);
    }
    hash.update(path + '\0').update(data);
  }
  if (hash.digest('hex') !== pack.digest) {
    throw Error('素材校验失败');
  }
}
export async function checkMaterials(key: Pack) {
  const pack = await loadPack(key);

  if (pack.version === 1 && (await files.exists(pointer(key)))) throw Error('安装清单异常');
  if (!pack.digest || (pack.version === 1 && !(await isComplete(pack)))) {
    return packs[key].label + '未安装';
  }
  await verify(target(pack), pack);
  if (!(await isComplete(pack))) {
    throw Error('安装标记异常');
  }

  return packs[key].label + ' v' + pack.version + ' 完整，共 ' + pack.count + ' 张';
}
async function clone(pack: Manifest, url: string, dir: string, output: string, report?: ReportTransfer) {
  const git = await import('isomorphic-git');
  const { key } = pack;
  // isomorphic-git 的内部 .git 工作区需要原生 fs 适配；校验后的文件通过 FileStore 写入。
  const options = { ...compatibility.gitWorkspace(dir), cache: {} };

  await git.clone({
    ...options,
    url,
    ref: packs[key].branch,
    depth: 1,
    singleBranch: true,
    noTags: true,
    noCheckout: true,
    http: await transferClient(url, report)
  });
  const oid = await git.resolveRef({ ...options, ref: 'HEAD' });

  if (pack.version === 1 && oid !== packs[key].revision) {
    throw new Error('素材版本不匹配');
  }
  const paths = (await git.listFiles({ ...options, ref: 'HEAD' })).filter(path => allowed(key, path)).sort();

  if (paths.length !== pack.count + Number(isLibrary(key))) {
    throw Error('数量不匹配');
  }
  for (const folder of new Set(paths.map(dirname))) {
    await mkdir(join(output, folder));
  }
  let bytes = 0;

  for (const path of paths) {
    const { blob } = await git.readBlob({ ...options, oid, filepath: path });

    bytes += blob.length;
    if (bytes > 256 * 1024 * 1024) {
      throw Error('素材格式或大小异常');
    }
    await writeFile(join(output, path), blob);
  }
}
export function bundled(key: Pack): Manifest | undefined {
  try {
    const info = JSON.parse(readSync(join(bundle(key), 'materials.json')).toString());

    if (valid(key, info)) {
      return info;
    }
  } catch {}
}
async function install(key: Pack, mirrors: unknown, update: boolean, repair: boolean, options: DownloadOptions) {
  const { label } = packs[key];
  const previous = await loadPack(key);
  const exists = await isComplete(previous);

  if (exists && !update && !repair) {
    return label + '已安装，跳过下载';
  }
  if (!exists && update && !repair) {
    return label + '未安装，已跳过';
  }
  if (exists && repair) {
    try {
      return await checkMaterials(key);
    } catch {
      /* 只重装损坏的包 */
    }
  }
  const local = await loadBundle(key);
  let remote = local && (!update || repair) && local.version >= previous.version ? local : await latest(key);

  if (!remote) {
    const pinned = publishedPack(key);

    if (local && (!exists || local.version > previous.version || repair)) {
      remote = local;
    } else if (pinned.version > previous.version || (!exists && pinned.version === previous.version)) {
      remote = pinned;
    } else if (repair && previous.version >= 2) {
      remote = previous;
    } else {
      throw Error('GitHub Raw 和 API 清单均不可用');
    }
  }
  const pack = local && local.version > remote.version ? local : remote;

  if (local && local.version === remote.version && local.digest !== remote.digest) {
    throw Error('离线包与远端同版本内容不一致');
  }

  if (!pack.digest) {
    throw Error('缺少发布清单');
  }
  if (pack.version < previous.version) {
    throw Error('远端版本较旧，拒绝回退');
  }
  if (pack.version === previous.version) {
    if (pack.digest !== previous.digest) {
      throw Error('同版本素材校验值发生变化');
    }

    if (exists && !repair) {
      return label + '已是最新版本 v' + pack.version;
    }
  }

  let reason = '';

  for await (const url of downloadSources(sources(mirrors, key), local?.digest === pack.digest, options.automatic !== false)) {
    const dir = await compatibility.stage(root(key), '.install-');

    try {
      if (repair || !(await isComplete(pack))) {
        await download(pack, url, dir, options.report);
      } else {
        await verify(target(pack), pack);
      }
      if (pack.version > 1) {
        const tmp = join(dir, 'active.json');

        await writeFile(tmp, JSON.stringify(pack));
        await rename(tmp, pointer(key));
      }
      indexes.delete(key);
      active.set(key, pack);

      return label + (repair ? '已修复' : exists ? '已更新' : '已安装') + '至 v' + pack.version + '，共 ' + pack.count + ' 张';
    } catch (error) {
      const detail = materialFailure(error);

      if (!reason || !detail.startsWith('Git ')) {
        reason = detail;
      }
      globalThis.logger?.warn('[mhy] 素材下载失败', key, url ? new URL(url).host : 'local', error);
    } finally {
      await compatibility.removeStage(dir);
    }
  }
  throw new Error('所有下载源均失败', { cause: reason });
}

// 回复只显示已知错误，避免把本机路径或镜像地址发到群里。
export function materialFailure(error: unknown): string {
  const code = (error as NodeJS.ErrnoException)?.code;

  if (code === 'ENOSPC') {
    return '磁盘空间不足';
  }
  if (code === 'EACCES' || code === 'EPERM' || code === 'EROFS') {
    return '素材目录不可写';
  }
  if (error instanceof Error) {
    if (error.message === '所有下载源均失败' && typeof error.cause === 'string') {
      return error.cause;
    }
    if (code === 'HttpError') {
      return 'Git 下载请求被拒绝，请检查镜像与分支';
    }
    if (code === 'NotFoundError' || code === 'RemoteRefNotFoundError') {
      return 'Git 素材分支不存在或尚未同步';
    }
    if (code && ['ENOTFOUND', 'ECONNRESET', 'EAI_AGAIN', 'ECONNREFUSED'].includes(code)) {
      return 'Git 连接失败，请检查网络或镜像';
    }
    if (error.message.startsWith('图片损坏')) {
      return '图片损坏';
    }
    if (
      [
        'GitHub Raw 和 API 清单均不可用',
        '素材清单无效',
        '数量不匹配',
        '素材校验失败',
        '素材版本不匹配',
        '素材分区错误',
        '索引引用不完整',
        '素材索引无效',
        '超过容量限制',
        '素材格式或大小异常',
        '远端版本较旧，拒绝回退',
        '同版本素材校验值发生变化',
        '离线包与远端同版本内容不一致',
        '安装标记异常'
      ].includes(error.message)
    ) {
      return error.message;
    }
    if (error.name === 'TimeoutError' || error.name === 'AbortError' || code === 'ETIMEDOUT') {
      return 'Git 下载超时，请检查镜像';
    }
  }

  return 'Git 下载或文件处理失败，请查看机器人日志';
}

const pending = new Map<Pack, Promise<string>>();

type DownloadOptions = { automatic?: boolean; report?: ReportTransfer };
export function installMaterials(key: Pack, mirrors: unknown = [], update = false, repair = false, options: DownloadOptions = {}) {
  const current = pending.get(key);

  if (current) {
    return current;
  }
  const task = install(key, mirrors, update, repair, options).finally(() => pending.delete(key));

  pending.set(key, task);

  return task;
}

export function uninstallMaterials(key: Pack) {
  if (pending.has(key)) {
    return Promise.reject(Error('素材包正在使用'));
  }
  const task = removeCurrent(key).finally(() => pending.delete(key));

  pending.set(key, task);

  return task;
}
async function removeCurrent(key: Pack) {
  const pack = await loadPack(key);

  if (!pack.digest || (pack.version === 1 && !(await isComplete(pack)))) {
    return packs[key].label + '未安装';
  }
  // 只移除当前指针和通过校验的本插件文件，保留旧目录和未知文件。
  await checkMaterials(key);
  const dir = target(pack);
  const paths = await filesAt(dir, key);

  if (pack.version > 1) {
    await unlink(pointer(key));
  }
  active.delete(key);
  indexes.delete(key);
  for (const path of [...paths, 'complete']) {
    await unlink(join(dir, path));
  }

  return packs[key].label + '已卸载';
}

export function materialSelection(action?: string, arg = '', status?: Awaited<ReturnType<typeof materialStatus>>): Pack[] {
  if (!action) {
    return [];
  }
  const ready = (k: Pack) => (status ? status.get(k)!.ready : installed(k));
  const current = () =>
    keys.filter(k =>
      status
        ? status.get(k)!.ready || status.get(k)!.pointed || status.get(k)!.pack.version > 1
        : installed(k) || currentPack(k).version > 1 || compatibility.existsSync(pointer(k))
    );

  if (!arg) {
    return ['更新', '修复', '检查'].includes(action) ? current() : [];
  }
  if (arg === '全部') {
    return action === '安装' ? keys.filter(isLibrary) : current();
  }
  if (/^(崩坏3|崩坏三|崩三|崩3)高清$/.test(arg)) return keys.filter(k => k.startsWith('bh3Art'));
  arg = arg.replace(/^(崩坏三|崩三|崩3)/, '崩坏3').replace(/^崩坏[：:]?因缘精灵/, '因缘精灵');
  const groups: Record<string, string> = {
    崩坏3: 'bh3',
    bh3: 'bh3',
    hyg: 'hyg',
    hna: 'hna',
    nxx: 'nxx',
    星布: 'hyg',
    星穹铁道: 'sr',
    星布谷地: 'hyg',
    因缘精灵: 'hna',
    未定事件簿: 'nxx',
    未定: 'nxx',
    崩坏星穹铁道: 'sr',
    原神: 'gs',
    星铁: 'sr',
    绝区零: 'zzz',
    zzz: 'zzz'
  };

  if (Object.hasOwn(groups, arg)) {
    const game = groups[arg];

    return keys.filter(k =>
      isLibrary(k)
        ? (k.startsWith(game) && (!/Art\d*$|^gsCards$/.test(k) || (action !== '安装' && ready(k)))) ||
          (k === 'common' && ['gs', 'sr', 'zzz'].includes(game) && action === '安装')
        : action !== '安装' && ready(k) && (k === game || (game === 'sr' && k === 'icons'))
    );
  }
  const aliases: Record<string, Pack> = { 崩坏3圣痕: 'bh3Equip', 崩坏3武器: 'bh3Equip', 原神圣遗物: 'gsEquip', 星铁遗器: 'srEquip', 绝区零驱动盘: 'zzzEquip' };

  if (Object.hasOwn(aliases, arg)) {
    return [aliases[arg]];
  }

  if (action === '安装' && arg === '星铁图标') {
    return ['srRole', 'srItem'];
  }

  return keys.filter(k => k === arg || packs[k].label === arg);
}

const misses = new Map<string, number>();

export function reportMissing(feature: string, game: ArtGame, type: string, name?: string, id?: string | number) {
  if (!isLibrary(library(game, type)) || !installed(library(game, type))) {
    return;
  }
  recordMissing(feature, game, type, name, id);
}
export async function recordArtworkMiss(feature: string, game: ArtGame, type: string, name?: string, id?: string | number) {
  const key = library(game, type);
  const pack = active.get(key);

  if (isLibrary(key) && pack && (await isComplete(pack))) recordMissing(feature, game, type, name, id);
}
function recordMissing(feature: string, game: ArtGame, type: string, name?: string, id?: string | number) {
  const safe = String(name ?? '').trim();
  const code = /^\d{1,7}$/.test(String(id)) ? String(id) : '';
  const title = safe.length <= 48 && !/[:/\\\r\n@]|\d{8}/.test(safe) ? safe : '';

  if (!title && !code) {
    return;
  }
  const key = [feature, game, type, title, code].join('|');
  const now = Date.now();

  if (now - (misses.get(key) ?? 0) < 600000) {
    return;
  }
  if (misses.size >= 256) {
    misses.delete(misses.keys().next().value!);
  }
  misses.set(key, now);
  globalThis.logger?.warn('[mhy] 本地素材未命中', { feature, game, type, name: title, id: code });
}
export function missingMaterials() {
  return [...misses.keys()]
    .reverse()
    .filter(k => {
      const [, game, type, name, id] = k.split('|');

      return installed(library(game as ArtGame, type)) && !(id && artwork(game as ArtGame, type, '#' + id)) && !artwork(game as ArtGame, type, name);
    })
    .map(k => k.split('|').filter(Boolean).join(' · '));
}

export async function readMissing(status: Awaited<ReturnType<typeof materialStatus>>) {
  const rows: string[] = [];

  for (const k of [...misses.keys()].reverse()) {
    const [, game, type, name, id] = k.split('|');
    const kind = game as ArtGame;

    if (!status.get(library(kind, type))?.ready) continue;
    if (id && (await readArtwork(kind, type, '#' + id))) continue;
    if (!(await readArtwork(kind, type, name))) rows.push(k.split('|').filter(Boolean).join(' · '));
  }

  return rows;
}
