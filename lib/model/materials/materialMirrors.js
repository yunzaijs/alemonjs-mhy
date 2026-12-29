// src/model/materials/materialMirrors.ts
const defaultMirrors = [
	"https://gh-proxy.com",
	"https://gh-proxy.org",
	"https://ghproxy.net"
];
async function probe(url) {
	const start = performance.now();
	try {
		const res = await fetch(url + "/info/refs?service=git-upload-pack", {
			redirect: "error",
			signal: AbortSignal.timeout(4e3)
		});
		if (!res.ok || !res.body) {
			await res.body?.cancel();
			return;
		}
		const reader = res.body.getReader();
		const decoder = new TextDecoder();
		let text = "";
		try {
			while (text.length < 131072) {
				const part = await reader.read();
				if (part.done) break;
				text += decoder.decode(part.value, { stream: true });
			}
		} finally {
			await reader.cancel();
		}
		if (text.startsWith("001e# service=git-upload-pack") && text.includes("refs/heads/materials-")) return {
			url,
			ms: performance.now() - start
		};
	} catch {}
}
let cache;
function ranked(origin) {
	if (cache?.origin !== origin || cache.until < Date.now()) {
		const result = Promise.all(defaultMirrors.map((prefix) => probe(prefix + "/" + origin))).then((items) => items.filter((x) => x !== void 0).sort((a, b) => a.ms - b.ms).map((x) => x.url));
		cache = {
			origin,
			until: Date.now() + 12e4,
			result
		};
	}
	return cache.result;
}
async function* downloadSources(configured, local, automatic) {
	if (local) yield "";
	const origin = configured[configured.length - 1];
	const custom = configured.slice(0, -1);
	yield* custom;
	if (automatic) {
		for (const url of await ranked(origin)) if (!custom.includes(url)) yield url;
	}
	yield origin;
}
async function transferClient(url, report) {
	const { request } = await import("isomorphic-git/http/node");
	const host = new URL(url).host;
	const total = AbortSignal.timeout(9e5);
	report?.({
		host,
		bytes: 0,
		rate: 0
	});
	return { request: async (args) => {
		const idle = new AbortController();
		const timer = setTimeout(() => idle.abort(), 2e4);
		timer.unref();
		try {
			const res = await request({
				...args,
				signal: AbortSignal.any([total, idle.signal])
			});
			const body = res.body;
			if (!body) {
				clearTimeout(timer);
				return res;
			}
			const start = performance.now();
			let bytes = 0;
			async function* stream(input) {
				try {
					for await (const chunk of input) {
						timer.refresh();
						if (args.method === "POST") {
							bytes += chunk.byteLength;
							if (bytes > 335544320) throw Error("超过容量限制");
							report?.({
								host,
								bytes,
								rate: bytes * 1e3 / Math.max(1, performance.now() - start)
							});
						}
						yield chunk;
					}
				} finally {
					clearTimeout(timer);
				}
			}
			return {
				...res,
				body: stream(body)
			};
		} catch (error) {
			clearTimeout(timer);
			throw error;
		}
	} };
}

export { defaultMirrors, downloadSources, transferClient };