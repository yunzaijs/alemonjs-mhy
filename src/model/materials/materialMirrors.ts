import type { GitHttpRequest, GitHttpResponse } from 'isomorphic-git';

export const defaultMirrors = ['https://gh-proxy.com', 'https://gh-proxy.org', 'https://ghproxy.net'];
export type Transfer = { host: string; bytes: number; rate: number };
export type ReportTransfer = (progress: Transfer) => void;

async function probe(url: string) {
  const start = performance.now();

  try {
    const res = await fetch(url + '/info/refs?service=git-upload-pack', { redirect: 'error', signal: AbortSignal.timeout(4000) });

    if (!res.ok || !res.body) {
      await res.body?.cancel();

      return;
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let text = '';

    try {
      while (text.length < 131072) {
        const part = await reader.read();

        if (part.done) {
          break;
        }
        text += decoder.decode(part.value, { stream: true });
      }
    } finally {
      await reader.cancel();
    }
    if (text.startsWith('001e# service=git-upload-pack') && text.includes('refs/heads/materials-')) {
      return { url, ms: performance.now() - start };
    }
  } catch {
    /* 不可用的节点在本轮跳过 */
  }
}

let cache: { origin: string; until: number; result: Promise<string[]> } | undefined;

function ranked(origin: string) {
  if (cache?.origin !== origin || cache.until < Date.now()) {
    const result = Promise.all(defaultMirrors.map(prefix => probe(prefix + '/' + origin))).then(items =>
      items
        .filter(x => x !== undefined)
        .sort((a, b) => a.ms - b.ms)
        .map(x => x.url)
    );

    cache = { origin, until: Date.now() + 120000, result };
  }

  return cache.result;
}

// 仅在离线包和自定义镜像都没能完成安装后，才探测公共镜像。
export async function* downloadSources(configured: string[], local: boolean, automatic: boolean) {
  if (local) {
    yield '';
  }
  const origin = configured[configured.length - 1];
  const custom = configured.slice(0, -1);

  yield* custom;
  if (automatic) {
    for (const url of await ranked(origin)) {
      if (!custom.includes(url)) {
        yield url;
      }
    }
  }
  yield origin;
}

export async function transferClient(url: string, report?: ReportTransfer) {
  const { request } = await import('isomorphic-git/http/node');
  const host = new URL(url).host;
  // 高清包超过 140 MiB，持续有数据时允许慢速下载。无数据仍在 20 秒后切换。
  const total = AbortSignal.timeout(15 * 60 * 1000);

  report?.({ host, bytes: 0, rate: 0 });

  return {
    request: async (args: GitHttpRequest): Promise<GitHttpResponse> => {
      const idle = new AbortController();
      const timer = setTimeout(() => idle.abort(), 20000);

      timer.unref();
      try {
        const res = await request({ ...args, signal: AbortSignal.any([total, idle.signal]) });
        const body = res.body;

        if (!body) {
          clearTimeout(timer);

          return res;
        }
        const start = performance.now();
        let bytes = 0;

        async function* stream(input: AsyncIterableIterator<Uint8Array>) {
          try {
            for await (const chunk of input) {
              timer.refresh();
              if (args.method === 'POST') {
                bytes += chunk.byteLength;
                if (bytes > 320 * 1024 * 1024) {
                  throw Error('超过容量限制');
                }
                report?.({ host, bytes, rate: (bytes * 1000) / Math.max(1, performance.now() - start) });
              }
              yield chunk;
            }
          } finally {
            clearTimeout(timer);
          }
        }

        return { ...res, body: stream(body) };
      } catch (error) {
        clearTimeout(timer);
        throw error;
      }
    }
  };
}
