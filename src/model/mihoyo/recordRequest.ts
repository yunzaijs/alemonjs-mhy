import { mihoyoConstants } from '@src/constants/mihoyo';
type Fields = Record<string, unknown>;
export async function requestRecord(url: string, ck: string, DS: string): Promise<{ data: Fields } | { error: string }> {
  try {
    const response = await fetch(url, {
      headers: {
        Cookie: ck,
        DS,
        'x-rpc-app_version': '2.102.1',
        'x-rpc-client_type': '5',
        'X-Requested-With': 'com.mihoyo.hyperion',
        'User-Agent': 'Mozilla/5.0 (Linux; Android 13) Mobile miHoYoBBS/2.102.1',
        Referer: 'https://webstatic.mihoyo.com/',
        Origin: 'https://webstatic.mihoyo.com'
      },
      signal: AbortSignal.timeout(mihoyoConstants.requestTimeoutMs),
      redirect: 'error'
    });

    if (response.ok) {
      const { retcode, data } = (await response.json()) as { retcode: number; data?: Fields };

      if (retcode === 0 && data && typeof data === 'object') return { data } as const;
      if ([-100, -10001, 10001].includes(retcode)) return { error: '登录已失效，请私聊发送 /米游社扫码登录。' } as const;
      if (retcode === 10041) return { error: '米游社暂时限制查询（10041），请在米游社 App 中查看，稍后再试。' } as const;
      if ([1034, 10035].includes(retcode)) return { error: '米游社要求验证，请在米游社完成验证后稍后再试。' } as const;
    }
  } catch {
    /* 不向聊天转发请求错误和凭据 */
  }

  return { error: '米游社战绩暂时不可用，请稍后再试。' } as const;
}
