import { bh2ImageEntry, localDirectory, readCatalog } from "../mihoyo/bh2Catalog.js";
import { materialFormat } from "./materialFormat.js";
import { access, readFile } from "node:fs/promises";
import { join } from "node:path";

// src/model/materials/bh2.ts
async function hasBh2() {
	return access(join(await localDirectory(), "manifest.json")).then(() => true, () => false);
}
async function auditBh2() {
	const dir = await localDirectory();
	const { entries, manifest } = await readCatalog(dir);
	const missing = [];
	const broken = [];
	const images = /* @__PURE__ */ new Set();
	let reused = 0;
	for (const item of entries) {
		const { image } = bh2ImageEntry(item, entries);
		if (!image) {
			missing.push(item.name);
			continue;
		}
		if (!item.image) reused++;
		if (images.has(image)) continue;
		images.add(image);
		const data = await readFile(join(dir, "resources", image)).catch(() => null);
		if (!data || !materialFormat(data, false)) broken.push(item.name);
	}
	return {
		version: manifest.version,
		total: entries.length,
		images: images.size,
		reused,
		missing,
		broken
	};
}

export { auditBh2, hasBh2 };