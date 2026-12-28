import { bindUserCookie } from "./account.js";
import { QR_SESSION_SECONDS, exchangeQrCredentials, getQrSession, qrCodeFetch, qrCodeQuery, replaceQrSession, saveUserStoken } from "./stoken.js";
import { ExposeError } from "alemonjs";
import { randomBytes } from "node:crypto";
import QRCode from "qrcode";

// src/model/mihoyo/exposeLogin.ts
function busy() {
	throw new ExposeError("FORBIDDEN", "登录会话正在处理中，请稍后重试");
}
async function startLogin(userId) {
	const current = await getQrSession(userId);
	if (current) {
		if (current.phase === "starting" || current.phase === "confirming") busy();
		return current;
	}
	const device = randomBytes(16).toString("hex").toUpperCase();
	const pending = {
		device,
		ticket: "",
		qrDataUrl: "",
		phase: "starting"
	};
	if (!await replaceQrSession(userId, null, pending)) busy();
	try {
		const qr = await qrCodeFetch(device);
		if (!qr) return null;
		const qrDataUrl = await QRCode.toDataURL(qr.url, {
			width: 300,
			margin: 2,
			color: {
				dark: "#4a3a20",
				light: "#ffffff"
			}
		});
		const session = {
			device,
			cancelId: randomBytes(8).toString("hex"),
			ticket: qr.ticket,
			qrDataUrl,
			expiresAt: Date.now() + 300 * 1e3
		};
		return await replaceQrSession(userId, pending, session) ? session : null;
	} finally {
		await replaceQrSession(userId, pending, null);
	}
}
async function cancelLogin(userId, cancelId) {
	const session = await getQrSession(userId);
	if (cancelId && session?.cancelId !== cancelId) return { status: "stale" };
	if (session?.phase === "confirming") busy();
	if (session && !await replaceQrSession(userId, session, null)) busy();
	return { status: "cancelled" };
}
async function pollLogin(userId, expected) {
	const session = await getQrSession(userId);
	if (!session) return { status: expected?.expiresAt && Date.now() < expected.expiresAt ? "cancelled" : "expired" };
	if (expected && session.device !== expected.device) return { status: "cancelled" };
	if (session.phase === "starting" || session.phase === "confirming") busy();
	const result = await qrCodeQuery(session.device, session.ticket);
	if (!result) {
		const latest = await getQrSession(userId);
		if (latest?.device !== session.device || latest.phase === "confirming") return { status: "cancelled" };
		return {
			status: "error",
			message: "查询扫码状态失败",
			retry: true
		};
	}
	if (result.stat === "Expired") return { status: await replaceQrSession(userId, session, null) ? "Expired" : "cancelled" };
	if (result.stat === "Scanned" && session.phase !== "scanned") {
		const next = {
			...session,
			phase: "scanned",
			qrDataUrl: ""
		};
		if (await replaceQrSession(userId, session, next)) return { status: "Scanned" };
	}
	if (result.stat === "Init" || result.stat === "Scanned") {
		const latest = await getQrSession(userId);
		if (latest?.device !== session.device || latest.phase === "confirming") return { status: "cancelled" };
		return { status: latest.phase === "scanned" ? "Scanned" : "Init" };
	}
	if (result.stat !== "Confirmed" || !result.credentials) {
		if (!await replaceQrSession(userId, session, null)) return { status: "cancelled" };
		return {
			status: "error",
			message: "登录确认信息无效，请重新扫码"
		};
	}
	const confirming = {
		...session,
		phase: "confirming",
		qrDataUrl: ""
	};
	if (!await replaceQrSession(userId, session, confirming)) return { status: "cancelled" };
	try {
		const tokens = await exchangeQrCredentials(result.credentials);
		if (!tokens) return {
			status: "error",
			message: "换取登录凭据失败"
		};
		if ((await getQrSession(userId))?.device !== session.device) return { status: "expired" };
		const bound = await bindUserCookie(userId, "ltoken=" + tokens.ltoken + ";ltuid=" + tokens.stuid + ";cookie_token=" + tokens.cookieToken + ";account_id=" + tokens.stuid + ";");
		if (!bound.success) return {
			status: "error",
			message: bound.message
		};
		await saveUserStoken(userId, {
			stuid: tokens.stuid,
			stoken: tokens.stoken,
			ltoken: tokens.ltoken,
			mid: tokens.mid,
			uid: bound.uids?.gs[0] ?? bound.uids?.sr[0] ?? bound.uids?.zzz[0] ?? bound.uids?.hyg?.[0] ?? bound.uids?.bh2?.[0] ?? bound.uids?.bh3?.[0] ?? "",
			userId
		});
		return {
			status: "Confirmed",
			message: bound.message,
			uids: bound.uids
		};
	} finally {
		await replaceQrSession(userId, confirming, null);
	}
}
async function login(userId, mode) {
	if (mode === "cancel") return cancelLogin(userId);
	if (mode === "start") {
		const session = await startLogin(userId);
		if (!session) return {
			status: "error",
			message: "获取二维码失败"
		};
		return session.phase === "scanned" ? { status: "Scanned" } : {
			status: "waiting",
			qrDataUrl: session.qrDataUrl
		};
	}
	const result = await pollLogin(userId);
	return {
		status: result.status,
		..."message" in result ? { message: result.message } : {}
	};
}

export { cancelLogin, login, pollLogin, startLogin };