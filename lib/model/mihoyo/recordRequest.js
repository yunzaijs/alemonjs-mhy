import { mihoyoConstants } from "../../constants/mihoyo.js";

// src/model/mihoyo/recordRequest.ts
async function requestRecord(url, ck, DS) {
	try {
		const response = await fetch(url, {
			headers: {
				Cookie: ck,
				DS,
				"x-rpc-app_version": "2.102.1",
				"x-rpc-client_type": "5",
				"X-Requested-With": "com.mihoyo.hyperion",
				"User-Agent": "Mozilla/5.0 (Linux; Android 13) Mobile miHoYoBBS/2.102.1",
				Referer: "https://webstatic.mihoyo.com/",
				Origin: "https://webstatic.mihoyo.com"
			},
			signal: AbortSignal.timeout(mihoyoConstants.requestTimeoutMs),
			redirect: "error"
		});
		if (response.ok) {
			const { retcode, data } = await response.json();
			if (retcode === 0 && data && typeof data === "object") return { data };
			if ([
				-100,
				-10001,
				10001
			].includes(retcode)) return { error: "登录已失效，请私聊发送 /米游社扫码登录。" };
			if (retcode === 10041) return { error: "米游社暂时限制查询（10041），请在米游社 App 中查看，稍后再试。" };
			if ([1034, 10035].includes(retcode)) return { error: "米游社要求验证，请在米游社完成验证后稍后再试。" };
		}
	} catch {}
	return { error: "米游社战绩暂时不可用，请稍后再试。" };
}

export { requestRecord };