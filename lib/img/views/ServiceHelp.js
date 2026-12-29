import { community, navigationGames } from "../../constants/gameDirectory.js";
import { GAME_ICONS, UI_ICONS } from "../../assets/img/index.js";
import HTML from "./HTML.js";
import React from "react";

// src/img/views/ServiceHelp.tsx
const serviceStyles = `
.mys{color:#203456;background:linear-gradient(165deg,#cff2ff,#f3faff 50%,#deefff);border-radius:32px;overflow:hidden;text-align:left}
.mys *{box-sizing:border-box}
.mys header{background:radial-gradient(ellipse at 100% 130%,#aff9ff,transparent 62%),linear-gradient(115deg,#2463eb,#19bffe);padding:34px 50px 45px;position:relative;color:white;overflow:hidden}
.mys header:before,.mys header:after{content:'';position:absolute;right:-170px;top:-90px;width:600px;height:340px;border:2px solid #ffffff7a;border-radius:50%;transform:rotate(-28deg)}
.mys header:after{right:-80px;top:20px;border-width:38px;opacity:.35}
.mys header img{position:absolute;width:170px;height:170px;top:34px;right:97px;transform:rotate(10deg);border-radius:42px;box-shadow:0 16px 35px #1360c743;border:6px solid #ffffffb8;z-index:1}
.mys header small{font-size:19px;letter-spacing:3px;color:#defbff}
.mys h1{font-size:60px;line-height:1.28;margin:8px 0 5px;letter-spacing:2px;font-weight:900}
.mys main{position:relative;margin:-17px 30px 0}
.mys .banner{height:194px;overflow:hidden;position:relative;border-radius:24px;color:white;padding:21px 36px;margin-bottom:16px;box-shadow:0 7px 14px #245ab51a}
.mys .banner img{position:absolute;right:0;top:0;width:69%;height:100%;object-fit:cover}
.mys b{display:inline-block;background:#e5f3ff;color:#115dc8;font-size:22px;border-radius:12px;line-height:40px;padding:0 15px;white-space:nowrap}
.mys h2{font-size:28px;line-height:34px;padding-left:15px;border-left:7px solid #268aff;margin:27px 0 16px;font-weight:800}
.mys .tools{display:grid;grid-template-columns:1fr 1fr 1.12fr;gap:15px}
.mys .tools>div,.mys section{background:white;border-radius:22px;padding:22px;box-shadow:0 6px 16px #245ab510}
.mys .tools strong{display:flex;align-items:center;gap:12px;font-size:26px;margin-bottom:13px}
.mys .tools img{width:40px;height:40px;border-radius:10px;object-fit:contain}
.mys footer{display:flex;justify-content:center;align-items:center;gap:18px;padding:26px 0 30px;font-size:22px;color:#365577}
.mys footer b,.mys .primary b{background:#1677e9;color:white}
.mys section{padding:8px 28px}
.mys .line,.mys .primary{display:flex;align-items:center;justify-content:space-between;font-size:24px;min-height:74px}
.mys .line+.line{border-top:1px solid #e0edf9}
.mys .primary{padding:23px 28px;gap:24px}
.mys .primary strong,.mys .step strong{font-size:27px;line-height:1.5;display:block}
.mys p{font-size:21px;color:#556e89;margin:4px 0;line-height:1.55}
.mys .step{display:flex;gap:22px;padding:23px 0;align-items:flex-start}
.mys .step+.step{border-top:1px dashed #b4d7f8}
.mys .step i{font: bold 24px/48px system-ui;background:#e4f4ff;color:#1276e2;width:48px;text-align:center;border-radius:50%;flex:none}
.mys .tip{color:#894b1f;background:#fff3da;border-radius:16px;padding:18px 24px;font-size:21px;margin-top:22px}
`;
function ServiceHeader({ title, subtitle, tag }) {
	return /* @__PURE__ */ React.createElement("header", null, /* @__PURE__ */ React.createElement("small", null, "✦ ", tag), /* @__PURE__ */ React.createElement("h1", null, title), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 23 } }, subtitle), /* @__PURE__ */ React.createElement("img", { src: UI_ICONS.miyoushe }));
}
const accountGroups = [
	{
		title: "登录与绑定",
		items: [
			["查看扫码状态", "/米游社扫码状态"],
			["取消本次扫码", "/米游社取消扫码"],
			["Cookie 教程", "/米游社ck帮助"],
			["手动绑定说明", "/米游社绑定ck"],
			["查看绑定信息", "/米游社我的ck"],
			["账号状态", "/米哈游状态"]
		]
	},
	{
		title: "社区与记录",
		items: [
			["米游币任务", "/米游币查询"],
			["全部游戏签到", "/全部签到"],
			["学园签到", "/崩坏2签到"],
			["未定签到", "/未定签到"],
			["社区签到", "/米游社签到"],
			["充值记录", "/米游社充值记录"],
			["刷新统计", "/米游社更新充值记录"],
			["充值教程", "/米游社充值记录帮助"]
		]
	},
	{
		title: "Stoken 管理 · 仅在私聊中操作",
		items: [["绑定说明", "/米游社绑定stoken"], ["绑定状态", "/米游社我的stoken"]]
	},
	{
		title: "解除绑定",
		items: [["删除 Cookie", "/米游社删除ck"], ["删除 Stoken", "/米游社删除stoken"]]
	}
];
function AccountHelp() {
	return /* @__PURE__ */ React.createElement(HTML, { style: {
		width: "1000px",
		margin: 0
	} }, /* @__PURE__ */ React.createElement("style", { dangerouslySetInnerHTML: { __html: serviceStyles } }), /* @__PURE__ */ React.createElement("div", { className: "mys" }, /* @__PURE__ */ React.createElement(ServiceHeader, {
		title: "米游社账号中心",
		subtitle: "管理登录状态、社区签到和充值记录",
		tag: "账号服务"
	}), /* @__PURE__ */ React.createElement("main", null, /* @__PURE__ */ React.createElement("section", { className: "primary" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, "扫码登录"), /* @__PURE__ */ React.createElement("p", null, "私聊机器人，用米游社 App 扫码确认。")), /* @__PURE__ */ React.createElement("b", null, "/米游社扫码登录")), /* @__PURE__ */ React.createElement("h2", null, "游戏帮助"), /* @__PURE__ */ React.createElement("div", { style: {
		display: "grid",
		gridTemplateColumns: "repeat(3,1fr)",
		gap: 12
	} }, navigationGames.map((g) => /* @__PURE__ */ React.createElement("section", {
		key: g.id,
		style: {
			display: "flex",
			alignItems: "center",
			gap: 12,
			padding: 16
		}
	}, /* @__PURE__ */ React.createElement("img", {
		src: GAME_ICONS[g.id],
		width: 67,
		height: 67,
		style: { borderRadius: 16 }
	}), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", { style: { fontSize: 25 } }, g.name), /* @__PURE__ */ React.createElement("div", { style: {
		color: "#1263c2",
		fontSize: 22,
		fontWeight: 700
	} }, g.command))))), /* @__PURE__ */ React.createElement("section", {
		className: "line",
		style: { marginTop: 12 }
	}, /* @__PURE__ */ React.createElement("strong", null, community.name), /* @__PURE__ */ React.createElement("span", null, "社区公告与活动"), /* @__PURE__ */ React.createElement("b", null, community.command)), accountGroups.map((group) => /* @__PURE__ */ React.createElement(React.Fragment, { key: group.title }, /* @__PURE__ */ React.createElement("h2", null, group.title), /* @__PURE__ */ React.createElement("section", { style: {
		display: "grid",
		gridTemplateColumns: "repeat(2,minmax(0,1fr))",
		gap: "0 24px",
		padding: "6px 18px"
	} }, group.items.map(([label, cmd]) => /* @__PURE__ */ React.createElement("div", {
		className: "line",
		style: {
			fontSize: 21,
			minHeight: 74,
			borderTop: "none",
			gap: 6
		},
		key: cmd
	}, /* @__PURE__ */ React.createElement("span", null, label), /* @__PURE__ */ React.createElement("b", { style: {
		fontSize: 21,
		padding: "0 9px"
	} }, cmd)))))), /* @__PURE__ */ React.createElement("footer", null, "返回游戏导航 ", /* @__PURE__ */ React.createElement("b", null, "/米哈游帮助")))));
}
const guides = {
	cookie: {
		title: "Cookie 绑定教程",
		subtitle: "优先使用扫码登录，已有 Cookie 可手动绑定",
		heading: "扫码登录",
		cmd: "/米游社扫码登录",
		steps: [
			["私聊机器人", "发送上方指令，等待机器人返回登录二维码。"],
			["在米游社 App 中扫码", "核对账号和登录请求，确认后等待机器人回复。"],
			["检查绑定状态", "发送 /米游社扫码状态 查看进度，登录后用 /米游社检查ck 验证。"]
		],
		extra: "手动绑定",
		info: "在电脑浏览器登录 miyoushe.com，按 F12 打开控制台，输入 document.cookie 并回车。仅向你信任的机器人私聊发送自己的 Cookie，无需添加指令前缀。",
		warning: "Cookie 和 Stoken 是登录凭据。请勿在群聊中发送，也不要转发截图。"
	},
	pay: {
		title: "原神充值记录教程",
		subtitle: "按创世结晶档位估算金额，实际金额以支付账单为准",
		heading: "查询已导入的记录",
		cmd: "/米游社充值记录",
		steps: [
			["进入米游社客服页面", "在米游社 App 内打开原神客服，确认授权角色。"],
			["复制客服页面链接", "确认复制的完整链接中包含 authkey 参数。"],
			["私聊导入", "将原神客服链接单独私聊发送给机器人，请勿使用祈愿链接。"]
		],
		extra: "刷新统计",
		info: "发送 /米游社更新充值记录 获取最新数据。若授权过期，请重新复制客服链接并在私聊中导入。",
		warning: "客服链接含有账号授权信息，请勿在群聊中发送或转发给他人。"
	}
};
function ServiceGuide({ kind }) {
	const page = guides[kind];
	return /* @__PURE__ */ React.createElement(HTML, { style: {
		width: "1000px",
		margin: 0
	} }, /* @__PURE__ */ React.createElement("style", { dangerouslySetInnerHTML: { __html: serviceStyles } }), /* @__PURE__ */ React.createElement("div", { className: "mys" }, /* @__PURE__ */ React.createElement(ServiceHeader, {
		title: page.title,
		subtitle: page.subtitle,
		tag: "米游社服务"
	}), /* @__PURE__ */ React.createElement("main", null, /* @__PURE__ */ React.createElement("section", { className: "primary" }, /* @__PURE__ */ React.createElement("strong", null, page.heading), /* @__PURE__ */ React.createElement("b", null, page.cmd)), /* @__PURE__ */ React.createElement("h2", null, kind === "pay" ? "首次导入" : "登录步骤"), /* @__PURE__ */ React.createElement("section", null, page.steps.map(([label, desc], i) => /* @__PURE__ */ React.createElement("div", {
		key: label,
		className: "step"
	}, /* @__PURE__ */ React.createElement("i", null, i + 1), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, label), /* @__PURE__ */ React.createElement("p", null, desc))))), /* @__PURE__ */ React.createElement("h2", null, page.extra), /* @__PURE__ */ React.createElement("section", { style: { padding: "18px 28px" } }, /* @__PURE__ */ React.createElement("p", null, page.info)), /* @__PURE__ */ React.createElement("div", { className: "tip" }, page.warning), /* @__PURE__ */ React.createElement("footer", null, "账号中心", /* @__PURE__ */ React.createElement("b", null, "/米游社帮助"), "游戏导航", /* @__PURE__ */ React.createElement("b", null, "/米哈游帮助")))));
}

export { AccountHelp, ServiceGuide, ServiceHeader, serviceStyles };