import { mihoyoConstants } from "../../constants/mihoyo.js";
import { mihoyoKeys } from "../keys.js";
import { syncAccountUids } from "./account.js";
import { extractGameUids } from "./cookie.js";
import { fetchGameRoles } from "./mysApi.js";
import { getIoRedis } from "@alemonjs/db";
import md5 from "md5";

// src/model/mihoyo/stoken.ts
/**
* Stoken 管理服务
* 存储、获取、删除 stoken，以及从 login_ticket / 通行证扫码 获取 stoken
*/
const STOKEN_EXPIRY_SECONDS = 7776e3;
const MHY_WEB_API = "https://api-takumi.mihoyo.com";
const MHY_PASS_API = "https://passport-api.mihoyo.com";
const MHY_APP_VERSION = "2.70.1";
const MHY_PASS_SALT = "JwYDpKvLj6MrMqqYU6jTKF17KNO2PXoS";
const VALID_GAME_BIZ = [
	"hyg_cn",
	"bh3_cn",
	"bh2_cn",
	"hk4e_cn",
	"hk4e_global",
	"hkrpg_cn",
	"hkrpg_global",
	"nap_cn",
	"nap_global"
];
const generateDs2 = (q, b, salt) => {
	const t = Math.floor(Date.now() / 1e3);
	const r = Math.floor(Math.random() * 1e5 + 100001);
	return `${t},${r},${md5(`salt=${salt}&t=${t}&r=${r}&b=${b}&q=${q}`)}`;
};
const fetchMhyApi = async (url, options) => {
	try {
		const res = await fetch(url, {
			method: options.method ?? "GET",
			headers: options.headers ?? {},
			body: options.body,
			signal: AbortSignal.timeout(mihoyoConstants.requestTimeoutMs)
		});
		if (!res.ok) return null;
		return await res.json();
	} catch {
		return null;
	}
};
const getUserStoken = async (userId) => {
	const redis = getIoRedis();
	const key = mihoyoKeys.stokenByUser(userId);
	const raw = await redis.get(key);
	if (!raw) return null;
	return JSON.parse(raw);
};
const saveUserStoken = async (userId, data) => {
	const redis = getIoRedis();
	const key = mihoyoKeys.stokenByUser(userId);
	await redis.setex(key, STOKEN_EXPIRY_SECONDS, JSON.stringify(data));
};
const deleteUserStoken = async (userId) => {
	const redis = getIoRedis();
	const key = mihoyoKeys.stokenByUser(userId);
	return await redis.del(key) > 0;
};
const buildStokenCookie = (data) => {
	if (data.mid) return `stuid=${data.stuid};stoken=${data.stoken};mid=${data.mid};`;
	return `stuid=${data.stuid};stoken=${data.stoken};ltoken=${data.ltoken};`;
};
const fetchStokenByLoginTicket = async (loginTicket, loginUid) => {
	const url = `${`${MHY_WEB_API}/auth/api/getMultiTokenByLoginTicket`}?${`login_ticket=${encodeURIComponent(loginTicket)}&token_types=3&uid=${encodeURIComponent(loginUid)}`}`;
	const res = await fetchMhyApi(url, { headers: {
		"x-rpc-device_id": "zxcvbnmasadfghjk123456",
		"Content-Type": "application/json;charset=UTF-8",
		"User-Agent": `Mozilla/5.0 (iPhone; CPU iPhone OS 14_0_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) miHoYoBBS/${MHY_APP_VERSION}`,
		Referer: "cors",
		"x-rpc-channel": "appstore"
	} });
	if (!res?.data?.list || res.retcode !== 0) return null;
	const list = res.data.list;
	const stokenEntry = list.find((i) => i.name === "stoken");
	const ltokenEntry = list.find((i) => i.name === "ltoken");
	if (!stokenEntry?.token || !ltokenEntry?.token) return null;
	return {
		stoken: stokenEntry.token,
		ltoken: ltokenEntry.token
	};
};
const fetchCookieTokenByStoken = async (stokenCookie) => {
	const url = `${MHY_WEB_API}/auth/api/getCookieAccountInfoBySToken?game_biz=hk4e_cn&${stokenCookie.replace(/;/g, "&")}`;
	return (await fetchMhyApi(url, { headers: {
		Cookie: stokenCookie,
		"User-Agent": "okhttp/4.8.0"
	} }))?.data?.cookie_token ?? null;
};
const fetchLtokenByStoken = async (stokenCookie) => {
	const url = `${MHY_PASS_API}/account/auth/api/getLTokenBySToken?${stokenCookie.replace(/;/g, "&")}`;
	return (await fetchMhyApi(url, { headers: { "User-Agent": "okhttp/4.8.0" } }))?.data?.ltoken ?? null;
};
const fetchGameUidsByStoken = async (stokenCookie) => {
	const cookieToken = await fetchCookieTokenByStoken(stokenCookie);
	if (!cookieToken) return null;
	const stuid = stokenCookie.match(/stuid=([^;]+)/)?.[1] ?? "";
	const fullCk = `ltoken=${stokenCookie.match(/ltoken=([^;]+)/)?.[1] ?? ""};ltuid=${stuid};cookie_token=${cookieToken};account_id=${stuid};`;
	const roleResult = await fetchGameRoles(fullCk);
	if (!roleResult.success) return null;
	const filtered = roleResult.roles.filter((r) => VALID_GAME_BIZ.includes(r.game_biz));
	return {
		uids: extractGameUids(filtered),
		roles: filtered.map((r) => ({
			game_uid: r.game_uid,
			game_biz: r.game_biz,
			region: r.region,
			region_name: r.nickname,
			nickname: r.nickname
		}))
	};
};
const parseCookieMap = (raw) => {
	const map = /* @__PURE__ */ new Map();
	raw.replace(/\s/g, "").split(";").forEach((seg) => {
		const eq = seg.indexOf("=");
		if (eq > 0) map.set(seg.slice(0, eq), seg.slice(eq + 1));
	});
	return map;
};
const bindStoken = async (userId, rawStoken) => {
	const ckMap = parseCookieMap(rawStoken);
	const stoken = ckMap.get("stoken");
	const stuid = ckMap.get("stuid") ?? ckMap.get("uid");
	const ltoken = ckMap.get("ltoken") ?? "";
	const mid = ckMap.get("mid");
	if (!stoken || !stuid) return {
		success: false,
		message: "stoken格式不正确，需包含 stoken 和 stuid 字段"
	};
	let stCookie = `stuid=${stuid};stoken=${stoken};`;
	if (ltoken) stCookie += `ltoken=${ltoken};`;
	if (mid) stCookie += `mid=${mid};`;
	const result = await fetchGameUidsByStoken(stCookie);
	if (!result) {
		const fetchedLtoken = ltoken || await fetchLtokenByStoken(stCookie);
		if (!fetchedLtoken) return {
			success: false,
			message: "stoken已失效或格式不正确，请重新获取"
		};
		stCookie = `stuid=${stuid};stoken=${stoken};ltoken=${fetchedLtoken};`;
		if (mid) stCookie += `mid=${mid};`;
		const retryResult = await fetchGameUidsByStoken(stCookie);
		if (!retryResult) return {
			success: false,
			message: "stoken验证失败，请重新获取"
		};
		const data = {
			stuid,
			stoken,
			ltoken: fetchedLtoken,
			mid,
			uid: retryResult.roles[0]?.game_uid ?? "",
			userId
		};
		await saveUserStoken(userId, data);
		await syncAccountUids(userId, retryResult.uids);
		return {
			success: true,
			message: "stoken绑定成功",
			uids: retryResult.uids
		};
	}
	const mainUid = result.roles[0]?.game_uid ?? "";
	const data = {
		stuid,
		stoken,
		ltoken: ltoken ?? await fetchLtokenByStoken(stCookie) ?? "",
		mid,
		uid: mainUid,
		userId
	};
	await saveUserStoken(userId, data);
	await syncAccountUids(userId, result.uids);
	return {
		success: true,
		message: "stoken绑定成功",
		uids: result.uids
	};
};
const passportQr = (action, device, params) => {
	const body = JSON.stringify(params);
	return fetchMhyApi(`${MHY_PASS_API}/account/ma-cn-passport/app/${action}`, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"x-rpc-app_id": "bll8iq97cem8",
			"x-rpc-client_type": "2",
			"x-rpc-device_id": device,
			"x-rpc-device_name": device.slice(0, 8),
			"x-rpc-device_model": device.slice(0, 16),
			"x-rpc-app_version": MHY_APP_VERSION,
			"x-rpc-game_biz": "bbs_cn",
			"x-rpc-sys_version": "11",
			"x-rpc-sdk_version": "1.3.1.2",
			DS: generateDs2("", body, MHY_PASS_SALT),
			"User-Agent": "okhttp/4.8.0"
		},
		body
	});
};
const qrCodeFetch = async (device) => {
	const res = await passportQr("createQRLogin", device, {});
	const url = res?.data?.url;
	if (res?.retcode !== 0 || typeof url !== "string" || !url) return null;
	const ticket = res.data.ticket || URL.parse(url)?.searchParams.get("ticket");
	return typeof ticket === "string" && ticket ? {
		url,
		ticket
	} : null;
};
const qrCodeQuery = async (device, ticket) => {
	const res = await passportQr("queryQRLoginStatus", device, { ticket });
	if (!res) return null;
	const stat = res.data?.status;
	if (stat === "Expired") return { stat };
	if (res.retcode !== 0) return null;
	if (stat === "Created") return { stat: "Init" };
	if (stat === "Init" || stat === "Scanned") return { stat };
	if (stat !== "Confirmed") return null;
	const user = res.data.user_info;
	const stuid = String(user?.aid || user?.uid || user?.account_id || "");
	const mid = user?.mid;
	const tokens = Array.isArray(res.data.tokens) ? res.data.tokens : [];
	const findToken = (name) => tokens.find((item) => item?.name === name && typeof item.token === "string" && item.token)?.token;
	const first = tokens[0];
	const stoken = findToken("stoken_v2") || findToken("stoken") || (!first?.name && typeof first?.token === "string" ? first.token : "");
	if (!/^\d+$/.test(stuid) || typeof mid !== "string" || !mid || !stoken) return { stat };
	return {
		stat,
		credentials: {
			stuid,
			mid,
			stoken
		}
	};
};
const exchangeQrCredentials = async ({ stuid, mid, stoken }, device) => {
	const exchange = async (type) => {
		const body = JSON.stringify({
			dst_token_type: type,
			src_token: {
				token: stoken,
				token_type: 1
			},
			mid
		});
		const res = await fetchMhyApi(`${MHY_PASS_API}/account/ma-cn-session/app/exchange`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"x-rpc-app_id": "bll8iq97cem8",
				"x-rpc-client_type": "2",
				"x-rpc-device_id": device,
				"x-rpc-device_name": device.slice(0, 8),
				"x-rpc-device_model": device.slice(0, 16),
				"x-rpc-app_version": "2.106.2",
				"x-rpc-game_biz": "bbs_cn",
				"x-rpc-sdk_version": "2.44.0",
				"x-rpc-account_version": "2.44.0",
				"x-rpc-lifecycle_id": device.slice(-10).toLowerCase(),
				DS: generateDs2("", body, MHY_PASS_SALT),
				"User-Agent": "Mozilla/5.0 (Linux; Android 12) AppleWebKit/537.36 Mobile Safari/537.36 miHoYoBBS/2.106.2"
			},
			body
		});
		const token = res?.data?.token?.token;
		if (res?.retcode === 0 && typeof token === "string" && token) return { token };
		const reason = !res ? "网络请求失败" : res.retcode === 0 ? "未返回凭据" : "错误码 " + Number(res.retcode);
		return { message: `获取${type === 2 ? "登录凭据" : "Cookie"}失败（${reason}）` };
	};
	const lt = await exchange(2);
	if (lt.message !== void 0) return lt;
	const ct = await exchange(4);
	if (ct.message !== void 0) return ct;
	const cookie = [lt.token.startsWith("v2_") ? `ltoken_v2=${lt.token};ltuid_v2=${stuid};ltmid_v2=${mid}` : `ltoken=${lt.token};ltuid=${stuid}`, ct.token.startsWith("v2_") ? `cookie_token_v2=${ct.token};account_id_v2=${stuid};account_mid_v2=${mid}` : `cookie_token=${ct.token};account_id=${stuid}`].join(";");
	return {
		stuid,
		mid,
		stoken,
		ltoken: lt.token,
		cookie
	};
};
const QR_SESSION_SECONDS = 300;
const getQrSession = async (userId) => {
	const raw = await getIoRedis().get(mihoyoKeys.qrLoginLock(userId));
	if (!raw) return null;
	return JSON.parse(raw);
};
const updateQrScript = `
if (redis.call('GET',KEYS[1]) or '') ~= ARGV[1] then return 0 end
if ARGV[2] == '' then
  redis.call('DEL',KEYS[1])
elseif ARGV[3] == '0' then
  local ttl = redis.call('PTTL',KEYS[1])
  if ttl <= 0 then return 0 end
  redis.call('PSETEX',KEYS[1],ttl,ARGV[2])
else
  redis.call('SETEX',KEYS[1],ARGV[3],ARGV[2])
end
return 1
`;
async function replaceQrSession(userId, previous, next) {
	const ttl = !next || next.phase === "scanned" ? 0 : next.phase ? 90 : 300;
	return await getIoRedis().eval(updateQrScript, 1, mihoyoKeys.qrLoginLock(userId), previous ? JSON.stringify(previous) : "", next ? JSON.stringify(next) : "", String(ttl)) === 1;
}

export { QR_SESSION_SECONDS, bindStoken, buildStokenCookie, deleteUserStoken, exchangeQrCredentials, fetchCookieTokenByStoken, fetchGameUidsByStoken, fetchLtokenByStoken, fetchStokenByLoginTicket, getQrSession, getUserStoken, qrCodeFetch, qrCodeQuery, replaceQrSession, saveUserStoken };