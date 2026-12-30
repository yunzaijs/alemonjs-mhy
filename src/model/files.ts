import { createFileStore } from '@alemonjs/db';
import { getConfigValue } from 'alemonjs';
import { resolve, join, posix } from 'node:path';
import fs, { existsSync, lstatSync, readFileSync } from 'node:fs';
import * as native from 'node:fs/promises';

// 显式的外部目录和旧版数据不能交给 FileStore（它只允许插件目录内的相对路径）。
const externalRoots = new Set<string>();

export function externalDirectory(path?: string) {
  if (!path) return;
  const root = resolve(path).replaceAll('\\', '/');

  externalRoots.add(root);

  return root;
}
export function legacyDirectory(path: string) {
  return existsSync(path) ? externalDirectory(path) : undefined;
}

const plugin = 'alemonjs-mhy';
let binding: { store: ReturnType<typeof createFileStore>; root: string } | undefined;

function managed() {
  if (!binding) {
    const config = getConfigValue<Record<string, { filesDir?: string }>>();
    const root = resolve((config.db || config['@alemonjs/db'])?.filesDir || 'data/files');

    binding = { store: createFileStore(plugin), root };
  }

  return binding;
}

function external(path: string) {
  if (!posix.isAbsolute(path) && !/^[A-Za-z]:\//.test(path)) return false;
  const normalized = resolve(path).replaceAll('\\', '/');

  for (const root of externalRoots) {
    if (normalized === root || normalized.startsWith(root.endsWith('/') ? root : root + '/')) return true;
  }
  throw Error('未配置的外部目录');
}

// 只供旧版同步 API、Git、ZIP 流和 FileStore 尚不支持的目录操作使用。
function nativePath(path: string) {
  if (external(path)) return path;
  const { root } = managed();
  let target = root;

  for (const part of ['', plugin, ...path.split('/')]) {
    if (part === '.' || part === '..' || /[\\:]/.test(part)) throw Error('非法存储路径');
    target = join(target, part);
    const info = lstatSync(target, { throwIfNoEntry: false });

    if (info && !info.isDirectory() && !(info.isFile() && info.nlink === 1)) throw Error('存储路径不允许链接或特殊文件');
  }

  return target;
}

export const files = {
  readFile: (path: string) => (external(path) ? native.readFile(path) : managed().store.readFile(path)),
  text(path: string) {
    return external(path) ? native.readFile(path, 'utf8') : managed().store.readFile(path, 'utf8');
  },
  writeFile: (path: string, data: string | Uint8Array) =>
    external(path) ? native.writeFile(path, data, { mode: 0o600 }) : managed().store.writeFile(path, data),
  async mkdir(path: string) {
    if (external(path)) await native.mkdir(path, { recursive: true, mode: 0o700 });
    else await managed().store.mkdir(path);
  },
  readdir: (path: string) => (external(path) ? native.readdir(path) : managed().store.readdir(path)),
  stat: (path: string) => (external(path) ? native.lstat(path) : managed().store.stat(path)),
  exists: (path: string) =>
    external(path)
      ? native.access(path).then(
          () => true,
          () => false
        )
      : managed().store.exists(path),
  unlink: (path: string) => (external(path) ? native.unlink(path) : managed().store.unlink(path)),
  async rename(from: string, to: string) {
    if (external(from) !== external(to)) throw Error('不能跨存储目录移动');
    if (external(from)) await native.rename(from, to);
    else await managed().store.rename(from, to);
  }
};

export const compatibility = {
  readSync: (path: string) => readFileSync(nativePath(path)),
  existsSync: (path: string) => existsSync(nativePath(path)),
  async stage(dir: string, prefix: 'release-' | '.install-') {
    await files.mkdir(dir);
    const path = await native.mkdtemp(join(nativePath(dir), prefix));

    return posix.join(dir, path.slice(path.lastIndexOf(prefix)));
  },
  async removeStage(path: string) {
    if (!/^(release-|\.install-)[A-Za-z0-9]+$/.test(posix.basename(path))) throw Error('非法临时目录');
    await native.rm(nativePath(path), { recursive: true, force: true });
  },
  removeEmpty: (path: string) => native.rmdir(nativePath(path)),
  touch: (path: string, atime: number, mtime: number) => native.utimes(nativePath(path), atime, mtime),
  // Git 的 noCheckout 工作区和 yauzl 的随机读取仅限临时目录。
  gitWorkspace(dir: string) {
    if (!/^\.install-[a-zA-Z0-9]+$/.test(posix.basename(dir))) throw Error('非法 Git 工作目录');

    return { fs, dir: nativePath(dir) };
  },
  archivePath(path: string) {
    if (!/\/release-[a-zA-Z0-9]+\/package\.zip$/.test(path)) throw Error('非法图鉴路径');

    return nativePath(path);
  },
  writeStream(path: string, exclusive = false) {
    if (!/\/release-[a-zA-Z0-9]+\//.test(path)) throw Error('非法图鉴目录');

    return fs.createWriteStream(nativePath(path), { flags: exclusive ? 'wx' : 'w', mode: 0o600 });
  }
};
