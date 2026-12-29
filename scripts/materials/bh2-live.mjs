import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// HEAD 是精简版，只有 Release 与机器人实际安装的全量图鉴一致。
const dir = await mkdtemp(join(tmpdir(), 'mhy-bh2-audit-'));
process.env.BH2_CATALOG_DIR = dir;
try {
  const { updateBh2Catalog } = await import('../../src/model/mihoyo/bh2Update.ts');
  const { auditBh2 } = await import('../../src/model/materials/bh2.ts');
  const status = await updateBh2Catalog(true);
  assert.match(status, /已加载图鉴/);
  const a = await auditBh2();
  console.log(a.version, a.total, '条目', a.images, '原图', a.reused, '复用');
  assert.deepEqual(a.missing, []);
  assert.deepEqual(a.broken, []);
} finally {
  await rm(dir, { recursive: true, force: true });
}
