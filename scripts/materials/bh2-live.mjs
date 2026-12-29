import { parseCatalog, bh2ImageEntry } from '../../src/model/mihoyo/bh2Catalog.ts';
import assert from 'node:assert/strict';
const root = 'https://raw.githubusercontent.com/l52312516-cell/Honkai-Academy-2-Illustrated-Guide/HEAD/';
async function get(path) {
  const r = await fetch(root + path, { signal: AbortSignal.timeout(60000), redirect: 'error' });
  if (!r.ok) throw Error('崩坏2图鉴 HTTP ' + r.status);
  return Buffer.from(await r.arrayBuffer());
}
const manifest = JSON.parse(await get('manifest.json'));
const entries = parseCatalog(manifest, await get('data/catalog.json'));
const missing = entries.filter(e => !bh2ImageEntry(e, entries).image);
console.log('崩坏2在线图鉴', manifest.version, entries.length, '条目，未配图', missing.length);
assert.deepEqual(missing.map(e => e.name).slice(0, 20), []);
