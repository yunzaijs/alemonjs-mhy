import { Empty, Grid, Meter, Metrics, NameBadge, Portrait, RecordFrame, UnitBadge } from "./RecordFrame.js";
import { ELEMENT_ICONS, ELEMENT_ICONS_EN, REGION_ICONS, UI_ICONS } from "../../assets/img/index.js";
import React from "react";

// src/img/views/CompanionCards.tsx
const accent = { color: "var(--accent)" };
function clockTime(time) {
	return new Date(time + 288e5).toISOString().slice(11, 16);
}
function date(time) {
	return new Date(time + 288e5).toISOString().slice(5, 10).replace("-", "/");
}
function remaining(ms) {
	const hours = Math.ceil(ms / 36e5);
	return hours >= 24 ? Math.floor(hours / 24) + "天" + (hours % 24 ? hours % 24 + "小时" : "") : ms < 36e5 ? Math.ceil(ms / 6e4) + "分钟" : hours + "小时";
}
function face(m, game, size) {
	const badge = game === "zzz" ? /* @__PURE__ */ React.createElement(UnitBadge, {
		name: m.name,
		high: m.rarity === 5,
		size
	}) : ELEMENT_ICONS[m.element] ?? ELEMENT_ICONS_EN[m.element] ?? /* @__PURE__ */ React.createElement(NameBadge, {
		name: m.name,
		high: m.rarity === 5
	});
	return /* @__PURE__ */ React.createElement(Portrait, {
		src: m.icon,
		fallback: badge,
		size
	});
}
function RosterCard({ data: d }) {
	const z = d.game === "zzz";
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: d.game,
		title: z ? "代理人列表" : "角色列表",
		uid: d.uid,
		overview: /* @__PURE__ */ React.createElement(Metrics, { items: [
			[z ? "代理人" : "角色总数", d.total],
			[z ? "S 级" : "五星", d.high],
			[z ? "A 级" : "四星", d.standard]
		] })
	}, /* @__PURE__ */ React.createElement("h2", null, d.filter || "全部", z ? "代理人" : "角色", " ", /* @__PURE__ */ React.createElement("small", { style: { marginLeft: "auto" } }, "第 ", d.page, " / ", d.pages, " 页")), d.items.length ? /* @__PURE__ */ React.createElement(Grid, { cols: 4 }, d.items.map((m, i) => /* @__PURE__ */ React.createElement("div", {
		key: i,
		className: z ? "agent" : "box",
		style: {
			padding: 0,
			overflow: "hidden",
			textAlign: "center",
			borderRadius: d.game === "sr" ? "6px 26px 6px 6px" : 14
		}
	}, /* @__PURE__ */ React.createElement("div", { style: {
		"--portrait": m.icon ? m.rarity === 5 ? "linear-gradient(145deg,#785447,#edb965)" : "linear-gradient(145deg,#554372,#b898db)" : "var(--tile)",
		background: "var(--portrait)",
		display: "flex",
		justifyContent: "center",
		position: "relative"
	} }, face(m, d.game, 148), /* @__PURE__ */ React.createElement("b", { style: {
		position: "absolute",
		left: 0,
		top: 0,
		background: "#16151ae8",
		padding: "3px 10px",
		borderBottomRightRadius: 13,
		color: m.rarity === 5 ? "#ffbf47" : "#e2c7ff"
	} }, z ? m.rarity === 5 ? "S" : m.rarity === 4 ? "A" : "—" : (m.rarity ?? "—") + "★")), /* @__PURE__ */ React.createElement("div", {
		className: "cut",
		style: {
			fontWeight: 800,
			padding: "8px 5px 0",
			fontSize: m.name.length > 6 ? 18 : 22
		}
	}, m.name), /* @__PURE__ */ React.createElement("div", { style: {
		...accent,
		fontSize: 18,
		paddingBottom: 10
	} }, "Lv.", m.level ?? "—", m.rank !== void 0 ? " · " + m.rank + {
		gs: "命",
		sr: "魂",
		zzz: "影"
	}[d.game] : "")))) : /* @__PURE__ */ React.createElement(Empty, null, "没有符合条件的角色记录"));
}
function TrainingCard({ data: d }) {
	const s = d.stats, z = d.game === "zzz";
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: d.game,
		title: (d.filter ?? "") + (z ? "代理人练度" : "角色练度"),
		uid: d.uid,
		overview: /* @__PURE__ */ React.createElement(Metrics, { items: [
			[z ? "代理人" : "已记录角色", s.total],
			["平均等级", s.average],
			["Lv." + s.cap + " 及以上", s.bands[0].count]
		] })
	}, s.total ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "养成概览"), /* @__PURE__ */ React.createElement("div", { className: "box" }, /* @__PURE__ */ React.createElement("div", {
		className: "row",
		style: {
			justifyContent: "space-evenly",
			marginBottom: 16
		}
	}, d.top.map((m, i) => /* @__PURE__ */ React.createElement("div", {
		key: i,
		style: {
			textAlign: "center",
			flex: 1
		}
	}, /* @__PURE__ */ React.createElement("div", { style: {
		borderRadius: z ? 10 : "50%",
		margin: "auto",
		overflow: "hidden",
		width: 94,
		background: m.rarity === 5 ? "#d7ab74" : "#ae97ca"
	} }, face(m, d.game, 94)), /* @__PURE__ */ React.createElement("b", {
		style: {
			display: "block",
			fontSize: 19,
			marginTop: 6
		},
		className: "cut"
	}, m.name)))), /* @__PURE__ */ React.createElement(Metrics, { items: [
		[z ? "S 级" : "五星", s.high],
		[z ? "A 级" : "四星", s.standard],
		[{
			gs: "满命",
			sr: "满星魂",
			zzz: "满影画"
		}[d.game], s.fullRank],
		...s.weapons === null ? [] : [["90 级武器", s.weapons]]
	] })), /* @__PURE__ */ React.createElement("h2", null, "等级分布"), /* @__PURE__ */ React.createElement("div", { className: "box" }, s.bands.map((b) => /* @__PURE__ */ React.createElement("div", {
		className: "row item",
		key: b.label
	}, /* @__PURE__ */ React.createElement("b", { style: { width: 135 } }, "Lv.", b.label), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(Meter, {
		value: b.count,
		max: s.total
	})), /* @__PURE__ */ React.createElement("strong", { style: {
		...accent,
		width: 58,
		textAlign: "right"
	} }, b.count)))), !!s.groups.length && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, z ? "阵营分布" : "属性分布"), /* @__PURE__ */ React.createElement(Grid, { cols: z ? 2 : 3 }, s.groups.map(([label, n]) => /* @__PURE__ */ React.createElement("div", {
		className: "box row",
		key: label
	}, (ELEMENT_ICONS[label] || ELEMENT_ICONS_EN[label]) && /* @__PURE__ */ React.createElement("img", {
		width: 35,
		src: ELEMENT_ICONS[label] || ELEMENT_ICONS_EN[label]
	}), /* @__PURE__ */ React.createElement("b", {
		className: "cut",
		style: { flex: 1 }
	}, label), /* @__PURE__ */ React.createElement("strong", { style: accent }, n)))))) : /* @__PURE__ */ React.createElement(Empty, null, "没有可统计的角色数据"));
}
function ChallengeCard({ data: d }) {
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "gs",
		uid: d.uid,
		title: "幽境危战",
		overview: /* @__PURE__ */ React.createElement(Metrics, { items: [
			["挑战难度", d.difficulty || "—"],
			["最佳用时", d.seconds ? d.seconds + " 秒" : "—"],
			["挑战记录", d.fights.length]
		] })
	}, /* @__PURE__ */ React.createElement("h2", null, d.previous ? "上期" : "本期", " · ", d.mode, d.source !== d.mode ? "（" + d.source + "）" : "", "战绩", " ", d.start && d.end ? /* @__PURE__ */ React.createElement("small", { style: { marginLeft: "auto" } }, date(d.start), " — ", date(d.end)) : null), d.fights.length ? /* @__PURE__ */ React.createElement("div", { style: {
		display: "grid",
		gap: 18
	} }, d.fights.map((f, i) => /* @__PURE__ */ React.createElement("div", {
		className: "box",
		key: i
	}, /* @__PURE__ */ React.createElement("div", {
		className: "row",
		style: { marginBottom: 16 }
	}, /* @__PURE__ */ React.createElement(Portrait, {
		src: f.icon,
		fallback: UI_ICONS.abyss,
		size: 62
	}), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("b", null, f.name), /* @__PURE__ */ React.createElement("div", { className: "muted" }, "第 ", i + 1, " 战 ", f.level ? " · Lv." + f.level : "")), /* @__PURE__ */ React.createElement("strong", { style: {
		...accent,
		fontSize: 30
	} }, f.seconds ? f.seconds + " 秒" : "—")), /* @__PURE__ */ React.createElement(Grid, { cols: 4 }, f.team.map((m, j) => /* @__PURE__ */ React.createElement("div", {
		key: j,
		style: {
			textAlign: "center",
			background: "#ffffff96",
			borderRadius: 10,
			padding: 8
		}
	}, /* @__PURE__ */ React.createElement("div", { style: {
		width: 94,
		margin: "auto"
	} }, face(m, "gs", 94)), /* @__PURE__ */ React.createElement("b", {
		className: "cut",
		style: {
			display: "block",
			fontSize: 19
		}
	}, m.name), /* @__PURE__ */ React.createElement("small", null, "Lv.", m.level ?? "—", m.rank !== void 0 ? " · " + m.rank + "命" : ""))))))) : /* @__PURE__ */ React.createElement(Empty, null, d.previous ? "上期" : "本期", "暂无", d.mode, "挑战记录"));
}
function MaterialCard({ data: d }) {
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: "gs",
		title: d.label + "素材",
		caption: "国服每日 04:00 更新 · 北京时间"
	}, /* @__PURE__ */ React.createElement("h2", null, "秘境轮换 ", /* @__PURE__ */ React.createElement("small", { style: { marginLeft: "auto" } }, d.weekday ? "天赋培养与武器突破" : "周日可自选全部系列")), /* @__PURE__ */ React.createElement("div", { className: "box" }, /* @__PURE__ */ React.createElement("div", { style: {
		display: "grid",
		gridTemplateColumns: "135px 1fr 1.32fr",
		gap: 12,
		...accent,
		paddingBottom: 9
	} }, /* @__PURE__ */ React.createElement("b", null, "地区"), /* @__PURE__ */ React.createElement("b", null, "天赋素材"), /* @__PURE__ */ React.createElement("b", null, "武器素材")), d.domains.map((r) => /* @__PURE__ */ React.createElement("div", {
		className: "item",
		style: {
			display: "grid",
			gridTemplateColumns: "135px 1fr 1.32fr",
			gap: 12,
			alignItems: "center",
			borderTop: "1px solid var(--line)"
		},
		key: r.region
	}, /* @__PURE__ */ React.createElement("div", {
		className: "row",
		style: {
			gap: 6,
			fontSize: 20
		}
	}, /* @__PURE__ */ React.createElement("span", { style: {
		background: "#63748b",
		borderRadius: "50%",
		padding: 4
	} }, /* @__PURE__ */ React.createElement("img", {
		style: {
			display: "block",
			width: 39,
			height: 39,
			objectFit: "contain"
		},
		src: REGION_ICONS[r.region] || UI_ICONS.guide
	})), /* @__PURE__ */ React.createElement("b", null, r.region)), [[
		r.talent,
		r.study,
		r.student
	], [
		r.weapon,
		r.forge,
		r.equipment
	]].map(([name, domain, example]) => /* @__PURE__ */ React.createElement("div", { key: domain }, /* @__PURE__ */ React.createElement("div", {
		className: "row",
		style: {
			gap: 4,
			flexWrap: "wrap"
		}
	}, (domain === r.study ? r.books : r.ores).map((item) => item.icon ? /* @__PURE__ */ React.createElement("img", {
		"data-optional-image": "",
		key: item.name,
		src: item.icon,
		width: d.weekday ? 44 : 38,
		height: d.weekday ? 44 : 38,
		style: { objectFit: "contain" }
	}) : null), /* @__PURE__ */ React.createElement("b", { style: { fontSize: d.weekday ? 22 : 18 } }, name)), /* @__PURE__ */ React.createElement("div", { className: "muted" }, domain), example && /* @__PURE__ */ React.createElement("div", { style: {
		...accent,
		fontSize: 18
	} }, "适用 · ", example)))))));
}
function CalendarCard({ data: d }) {
	const z = d.game === "zzz", rail = d.game === "sr";
	const day = 864e5;
	const first = d.items[0];
	const now = first ? (first.active ? first.end : first.start) - first.remaining : Date.now();
	const today = Math.floor((now + 288e5) / day) * day - 288e5;
	const step = Math.max(2, Math.ceil(Math.max(...d.items.map((x) => (x.start - today) / day + 1), 7) / 5));
	const origin = today - step * day;
	const pct = (at) => Math.max(0, Math.min(100, 100 * (at - origin) / (6 * day * step))) + "%";
	const lineColor = z ? "#ffdf00" : rail ? "#da933e" : "#b98b51";
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: d.game,
		title: "活动日历",
		caption: "北京时间 · 仅统计起止时间明确的活动状态",
		overview: /* @__PURE__ */ React.createElement(Metrics, { items: [
			["进行中", d.active],
			["即将开始", d.pending],
			["卡池", d.pools]
		] })
	}, /* @__PURE__ */ React.createElement("h2", null, "近期活动", " ", /* @__PURE__ */ React.createElement("small", { style: { marginLeft: "auto" } }, d.page, " / ", d.pages, " 页")), !d.items.length ? /* @__PURE__ */ React.createElement(Empty, null, "近期暂无活动公告") : /* @__PURE__ */ React.createElement(React.Fragment, null, (rail || z) && /* @__PURE__ */ React.createElement("div", {
		className: "row",
		style: {
			justifyContent: "space-around",
			position: "relative",
			zIndex: 2,
			marginBottom: -18
		}
	}, Array.from({ length: 7 }, (_, i) => /* @__PURE__ */ React.createElement("i", {
		key: i,
		style: {
			height: 32,
			width: 14,
			background: z ? "#333" : "linear-gradient(90deg,#ccc,#fff,#ccc)",
			border: "2px solid #888",
			borderRadius: 9,
			boxShadow: "0 3px 2px #0005"
		}
	}))), /* @__PURE__ */ React.createElement("div", {
		className: "box",
		style: {
			paddingTop: rail || z ? 32 : 20,
			display: "grid",
			gap: 12
		}
	}, /* @__PURE__ */ React.createElement("div", { style: {
		margin: "0 23px 0 23px",
		position: "relative",
		height: 33
	} }, Array.from({ length: 7 }, (_, idx) => /* @__PURE__ */ React.createElement("b", {
		key: idx,
		style: {
			position: "absolute",
			left: idx * 100 / 6 + "%",
			transform: "translateX(-50%)",
			fontSize: 18,
			whiteSpace: "nowrap",
			padding: "3px 6px",
			borderRadius: 7,
			background: idx === 1 ? lineColor : void 0,
			color: idx === 1 ? z ? "black" : "white" : void 0
		}
	}, idx === 1 ? "今天" : date(origin + idx * step * day)))), d.items.map((a, i) => /* @__PURE__ */ React.createElement("div", {
		key: i,
		style: {
			background: z ? "#141414" : "#ffffffce",
			padding: "16px 18px",
			borderLeft: "5px solid " + (a.active ? "var(--fill)" : "#aaa"),
			borderRadius: z ? 12 : 2
		}
	}, a.icon && /* @__PURE__ */ React.createElement("img", {
		"data-optional-image": "",
		src: a.icon,
		style: {
			display: "block",
			width: "100%",
			maxHeight: 120,
			objectFit: "contain",
			marginBottom: 10,
			borderRadius: 6
		}
	}), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("b", { style: {
		...accent,
		fontSize: 18
	} }, a.actual ? a.pool ? {
		gs: "祈愿时间",
		sr: "跃迁时间",
		zzz: "调频时间"
	}[d.game] : "活动时间" : "公告展示期"), /* @__PURE__ */ React.createElement("small", null, date(a.start), " ", a.actual && clockTime(a.start), " – ", date(a.end), " ", a.actual && clockTime(a.end)), /* @__PURE__ */ React.createElement("b", { style: {
		marginLeft: "auto",
		fontSize: 19,
		color: a.remaining < 864e5 && !z ? "#b54832" : "var(--accent)"
	} }, remaining(a.remaining), "后", a.actual ? a.active ? "结束" : "开始" : a.active ? "下架" : "发布")), /* @__PURE__ */ React.createElement("div", { style: {
		fontWeight: 750,
		fontSize: 23,
		marginTop: 7,
		overflowWrap: "anywhere"
	} }, a.title), !a.actual && a.until && /* @__PURE__ */ React.createElement("div", {
		className: "accent",
		style: {
			marginTop: 8,
			fontSize: 19
		}
	}, "活动截止 ", date(a.until), " ", clockTime(a.until), a.afterUpdate ? " · 版本更新后开放" : "", " · ", remaining(a.until - now), "后截止"), !a.actual && a.maintenance && /* @__PURE__ */ React.createElement("div", {
		className: "accent",
		style: {
			marginTop: 8,
			fontSize: 19
		}
	}, "版本更新 ", date(a.maintenance), " ", clockTime(a.maintenance)), /* @__PURE__ */ React.createElement("div", { style: {
		position: "relative",
		height: 10,
		borderRadius: 6,
		margin: "20px 5px 8px 0",
		background: z ? "#383838" : "#e3e0d9"
	} }, /* @__PURE__ */ React.createElement("div", { style: {
		position: "absolute",
		left: pct(a.start),
		right: "calc(100% - " + pct(a.end) + ")",
		height: 10,
		borderRadius: 6,
		background: !a.active ? "#859bb6" : a.remaining < day ? "#ed7357" : lineColor
	} }), /* @__PURE__ */ React.createElement("div", { style: {
		position: "absolute",
		left: pct(today),
		height: 22,
		top: -6,
		width: 3,
		background: z ? "white" : "#333846"
	} }))))), /* @__PURE__ */ React.createElement("div", {
		className: "muted",
		style: { marginTop: 20 }
	}, "竖线为今日零点。标有「公告展示期」的条目仅显示公告上下架时间。")));
}

export { CalendarCard, ChallengeCard, MaterialCard, RosterCard, TrainingCard };