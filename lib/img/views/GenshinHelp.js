import { BG_IMAGES, UI_ICONS } from "../../assets/img/index.js";
import HTML from "./HTML.js";
import React from "react";

// src/img/views/GenshinHelp.tsx
const common = [{
	title: "旅行日常",
	entries: [
		[
			UI_ICONS.resin,
			"树脂便笺",
			"/原神体力"
		],
		[
			UI_ICONS.keqing,
			"角色总览",
			"/原神角色"
		],
		[
			UI_ICONS.primogem,
			"原石收支",
			"/原神札记"
		],
		[
			UI_ICONS.guide,
			"世界探索",
			"/原神探索"
		],
		[
			UI_ICONS.checkin,
			"每日签到",
			"/原神签到"
		],
		[
			UI_ICONS.record,
			"活动日历",
			"/原神日历"
		],
		[
			UI_ICONS.team,
			"角色列表",
			"/原神角色列表"
		],
		[
			UI_ICONS.keqing,
			"角色练度",
			"/原神练度"
		],
		[
			UI_ICONS.fate,
			"可用兑换码",
			"/原神兑换码"
		]
	]
}, {
	title: "挑战与资讯",
	entries: [
		[
			UI_ICONS.abyss,
			"深境螺旋",
			"/原神深渊"
		],
		[
			UI_ICONS.team,
			"幻想真境剧诗",
			"/原神剧诗"
		],
		[
			UI_ICONS.abyss,
			"幽境危战",
			"/原神幽境危战"
		],
		[
			UI_ICONS.guide,
			"今日素材",
			"/原神今日素材"
		],
		[
			UI_ICONS.guide,
			"明日素材",
			"/原神明日素材"
		],
		[
			UI_ICONS.weapon,
			"武器一览",
			"/原神武器"
		],
		[
			UI_ICONS.record,
			"游戏公告",
			"/原神公告"
		],
		[
			UI_ICONS.paimon,
			"近期活动",
			"/原神活动"
		],
		[
			UI_ICONS.starglitter,
			"版本资讯",
			"/原神资讯"
		]
	]
}];
const details = [
	{
		title: "更多玩法与福利",
		entries: [
			[
				UI_ICONS.tcg,
				"七圣召唤",
				"/原神七圣召唤查询"
			],
			[
				UI_ICONS.keqing,
				"生日留影",
				"/原神生日卡"
			],
			[
				UI_ICONS.abyss,
				"上期战绩",
				"/原神上期深渊"
			],
			[
				UI_ICONS.abyss,
				"深渊分间",
				"/原神深渊12层"
			],
			[
				UI_ICONS.team,
				"上期剧诗",
				"/原神上期剧诗"
			],
			[
				UI_ICONS.abyss,
				"合作战绩",
				"/原神幽境合作"
			],
			[
				UI_ICONS.record,
				"文章搜索",
				"/原神搜索文章 胡桃"
			],
			[
				UI_ICONS.fate,
				"兑换奖励",
				"/原神兑换码使用 <CDK>"
			]
		]
	},
	{
		title: "私聊与订阅",
		entries: [
			[
				UI_ICONS.resin,
				"多账号体力",
				"/原神多账号体力"
			],
			[
				UI_ICONS.keqing,
				"刷新天赋",
				"/原神更新天赋"
			],
			[
				UI_ICONS.team,
				"体力提醒",
				"/原神查看体力提醒"
			],
			[
				UI_ICONS.record,
				"公告增量",
				"/原神预览公告订阅"
			],
			[
				UI_ICONS.paimon,
				"活动提醒",
				"/原神查看活动提醒"
			],
			[
				UI_ICONS.primogem,
				"月末归档",
				"/原神查看月末归档"
			]
		]
	},
	{
		title: "账号与帮助",
		entries: [
			[
				UI_ICONS.bind,
				"绑定角色",
				"/原神绑定uid <UID>"
			],
			[
				UI_ICONS.record,
				"已绑定角色",
				"/原神我的uid"
			],
			[
				UI_ICONS.help,
				"解绑角色",
				"/原神删除uid <序号>"
			],
			[
				UI_ICONS.miyoushe,
				"账号管理",
				"/米游社帮助"
			],
			[
				UI_ICONS.primogem,
				"常用指令",
				"/原神帮助"
			],
			[
				UI_ICONS.team,
				"星铁指令",
				"/星铁帮助"
			]
		]
	}
];
const styles = `
.gbook{width:1000px;background:#24283c;color:#374157;text-align:left;position:relative;overflow:hidden;border-radius:24px}
.gbook *{box-sizing:border-box}
.gbook header{height:272px;position:relative;padding:28px 53px;color:#fff}
.gbook .brand{height:62px;display:flex;align-items:center;gap:20px;color:#f4dcb0;font-size:19px;letter-spacing:6px}
.gbook .brand img{width:96px}
.gbook .brand i{height:27px;border-left:1px solid #efd49e99}
.gbook h1{font-size:70px;font-weight:900;letter-spacing:3px;display:flex;align-items:center;gap:23px;margin:14px 0 7px;line-height:1.2;text-shadow:0 3px 8px #12152655}
.gbook h1 span{background:linear-gradient(110deg,#fff1cf,#e7c387);color:#343245;font-size:26px;letter-spacing:2px;padding:9px 24px;clip-path:polygon(12% 0,100% 0,88% 100%,0 100%);text-shadow:none}
.gbook .en{font:14px Georgia,serif;letter-spacing:5px;color:#ffebc9}
.gbook main{position:relative;margin:0 22px;padding:28px 28px 34px;border:3px solid #d3af76;border-radius:24px;background:radial-gradient(ellipse at 50% 25%,#fffdf4,#f4ebd9 88%);box-shadow:0 6px 24px #15182360,inset 0 0 0 4px #fff7e5,inset 0 0 0 5px #cfb688}
.gbook section+section{margin-top:22px}
.gbook h2{display:flex;align-items:center;gap:14px;font-size:30px;letter-spacing:2px;line-height:40px;margin:0 0 13px;font-weight:800}
.gbook h2 em{color:#ad7d41;font:bold italic 31px Georgia,serif}
.gbook h2 i{flex:1;height:1px;background:linear-gradient(90deg,#b89053,#dfcaa3 90%,#b89053);margin:0 9px;position:relative}
.gbook h2 i:before,.gbook h2 i:after{content:'';position:absolute;background:#ba9356;width:8px;height:8px;transform:rotate(45deg);top:-4px;left:-7px}
.gbook h2 i:after{left:auto;right:-7px}
.gbook .entries{display:grid;grid-template-columns:repeat(3,1fr);gap:12px 15px}
.gbook article{display:flex;align-items:center;height:98px;gap:18px;padding:0 17px;border:1px solid #d6c3a0;background:linear-gradient(110deg,#f4e5ca,#fffaf0 40%,#fffdf7);border-radius:16px 5px;box-shadow:0 3px 0 #d8c8a94a,inset 0 0 0 3px #ffffff95}
.gbook article img{width:62px;height:62px;object-fit:contain;filter:drop-shadow(0 3px 3px #633f2438)}
.gbook article strong{display:block;white-space:nowrap;font-size:24px;line-height:32px;margin-bottom:5px}
.gbook b{display:inline-block;white-space:nowrap;color:#493521;background:linear-gradient(115deg,#fae5b4,#ebc68a);font-size:22px;line-height:34px;padding:0 15px;border-radius:20px}
.gbook footer{position:relative;display:flex;justify-content:space-between;align-items:center;padding:27px 30px 32px;color:#ffefd0;font-size:23px;letter-spacing:1px}
.gbook footer b{margin-left:12px;line-height:40px;letter-spacing:0}
.gbook .crest{position:absolute;top:-20px;left:50%;transform:translateX(-50%)}
`;
function GenshinHelp({ full = false }) {
	return /* @__PURE__ */ React.createElement(HTML, { style: {
		width: "1000px",
		margin: 0
	} }, /* @__PURE__ */ React.createElement("style", { dangerouslySetInnerHTML: { __html: styles } }), /* @__PURE__ */ React.createElement("div", { className: "gbook" }, /* @__PURE__ */ React.createElement("img", {
		src: BG_IMAGES.bgGs,
		style: {
			position: "absolute",
			top: -8,
			right: 0,
			width: "86%",
			maskImage: "linear-gradient(90deg,transparent,black 35%)"
		}
	}), /* @__PURE__ */ React.createElement("div", { style: {
		position: "absolute",
		inset: 0,
		background: "linear-gradient(90deg,rgba(26,32,54,.96),rgba(31,34,56,.75) 31%,transparent 58%),linear-gradient(transparent 250px,#24283c 486px)"
	} }), /* @__PURE__ */ React.createElement("header", null, /* @__PURE__ */ React.createElement("div", { className: "brand" }, /* @__PURE__ */ React.createElement("img", { src: BG_IMAGES.genshinLogo }), /* @__PURE__ */ React.createElement("i", null), "旅行手册"), /* @__PURE__ */ React.createElement("h1", null, "原神助手", /* @__PURE__ */ React.createElement("span", null, full ? "完整指令" : "常用指令")), /* @__PURE__ */ React.createElement("div", { className: "en" }, "GENSHIN IMPACT ASSISTANT")), /* @__PURE__ */ React.createElement("main", null, /* @__PURE__ */ React.createElement("svg", {
		className: "crest",
		width: "188",
		height: "38",
		viewBox: "0 0 188 38"
	}, /* @__PURE__ */ React.createElement("path", {
		d: "M0 18L62 14L77 17L94 0L111 17L126 14L188 18L125 22L112 20L94 37L76 20L63 22Z",
		fill: "#d2aa6c"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M94 4L109 19L94 34L79 19Z",
		fill: "#374157"
	}), /* @__PURE__ */ React.createElement("path", {
		d: "M94 7Q95 18 106 19Q95 20 94 31Q93 20 82 19Q93 18 94 7",
		fill: "#ffedbd"
	})), (full ? [...common, ...details] : common).map(({ title, entries }, index) => /* @__PURE__ */ React.createElement("section", { key: title }, /* @__PURE__ */ React.createElement("h2", null, /* @__PURE__ */ React.createElement("em", null, "0", index + 1), title, /* @__PURE__ */ React.createElement("i", null)), /* @__PURE__ */ React.createElement("div", {
		className: "entries",
		style: index >= common.length ? { gridTemplateColumns: "repeat(2,1fr)" } : void 0
	}, entries.map(([icon, label, cmd]) => /* @__PURE__ */ React.createElement("article", { key: cmd }, /* @__PURE__ */ React.createElement("img", {
		src: icon,
		style: icon === UI_ICONS.guide ? {
			mixBlendMode: "multiply",
			filter: "none"
		} : void 0
	}), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, label), /* @__PURE__ */ React.createElement("b", null, cmd))))))), full && /* @__PURE__ */ React.createElement("div", { style: {
		marginTop: 22,
		fontSize: 20
	} }, "请将尖括号及其中的文字替换为对应内容。解绑前用 /原神我的uid 查看序号。")), /* @__PURE__ */ React.createElement("footer", null, /* @__PURE__ */ React.createElement("div", null, "总入口", /* @__PURE__ */ React.createElement("b", null, "/米哈游帮助")), /* @__PURE__ */ React.createElement("div", null, "✦ 私聊登录", /* @__PURE__ */ React.createElement("b", null, "/米游社扫码登录")), /* @__PURE__ */ React.createElement("div", null, full ? "返回首页" : "全部指令", /* @__PURE__ */ React.createElement("b", null, full ? "/原神帮助" : "/原神完整帮助")))));
}

export { GenshinHelp as default };