import { extraArt } from '../../src/model/materials/bh3Art.ts';
import { armors } from '../../src/model/mihoyo/bh3Data.ts';
import { mkdtempSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

// 与 bundles 同级的专用安装目录。验证不动机器人的在用版本。
const dir = mkdtempSync(resolve('data/alemonjs-miao/.verify-'));
process.env.MHY_MATERIAL_DIR = dir;
try {
  const { keys, project, installMaterials, bundled, checkMaterials, publishedPack, currentPack, artwork } =
    await import('../../src/model/materials/materials.ts');
  for (const k of keys) {
    if (project(k) !== 'alemonjs-mhy') continue;
    assert.deepEqual(bundled(k), publishedPack(k));
    await installMaterials(k);
    assert.deepEqual(currentPack(k), publishedPack(k));
    console.log(await checkMaterials(k));
  }
  for (const row of [...armors, ...extraArt])
    for (const kind of ['portrait', 'background']) assert.ok(artwork('bh3', 'art' + (row.id % 8), '#' + row.id, kind), row.name);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
