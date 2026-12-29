import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { keys, project, packs, publishedPack } from '../../src/model/materials/materials.ts';

// 发布前从 Git 对象核验实际待发内容，不依赖已检出的工作树分支。
let files = 0;
const online = process.argv.includes('--remote');
const errors = [];
for (const key of keys) {
  const repo = project(key);
  const cwd = repo === 'alemonjs-mhy' ? '.' : process.env.MIAO_DIR || '../alemonjs-miao';
  const branch = packs[key].branch;
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    if (online) {
      const url = 'https://raw.githubusercontent.com/yunzaijs/' + repo + '/' + branch + '/materials.json';
      const response = await fetch(url, { signal: AbortSignal.timeout(15000), redirect: 'error' });
      if (!response.ok) throw Error('HTTP ' + response.status);
      const m = await response.json();
      const pinned = publishedPack(key);
      assert.ok(m.key === key && Number.isSafeInteger(m.version) && m.version >= pinned.version, '版本缺失或回退');
      if (m.version === pinned.version) assert.deepEqual(m, pinned);
      else console.log(branch, '可更新至 v' + m.version);
      continue;
    }
    const ref = 'refs/heads/' + branch;
    const manifest = JSON.parse(git('show', ref + ':materials.json'));
    assert.deepEqual(manifest, publishedPack(key));
    if (repo !== 'alemonjs-mhy') continue;
    const tree = git('ls-tree', '-r', ref).trimEnd().split('\n');
    assert.equal(tree.filter(line => line.includes('\tfiles/')).length, manifest.count);
    for (const line of tree) {
      const match = /^100644 blob ([0-9a-f]{40})\t(catalog\.json|materials\.json|README\.md|files\/[a-f0-9]{64})$/.exec(line);
      assert.ok(match, '分支文件异常');
      const [, oid, path] = match;
      const data = readFileSync(join(cwd, 'data/alemonjs-miao/bundles', branch, path));
      assert.equal(
        createHash('sha1')
          .update('blob ' + data.length + '\0')
          .update(data)
          .digest('hex'),
        oid,
        path
      );
      if (path.startsWith('files/')) files++;
    }
  } catch (e) {
    errors.push(repo + '/' + branch + ' ' + e.message.split('\n')[0]);
  }
}
console.log(online ? '远端清单' : '本地分支', keys.length, '异常', errors.length, '逐文件核对', files);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}
