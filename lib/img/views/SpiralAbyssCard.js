import { Empty, Metrics, Portrait, RecordFrame } from "./RecordFrame.js";
import { SR_ICONS, UI_ICONS } from "../../assets/img/index.js";
import React from "react";

// src/img/views/SpiralAbyssCard.tsx
function highFloors(d) {
	return (d.floors ?? []).filter((f) => d.selectedFloor ? f.index === d.selectedFloor : f.index >= 9).map((f) => {
		const rooms = (f.levels ?? []).filter((l) => l.battles?.length);
		return {
			floor: f,
			battles: rooms.at(-1),
			rooms: d.selectedFloor ? rooms : rooms.slice(-1)
		};
	});
}
function fictionScore(floor) {
	const scores = [
		floor.node_1?.score,
		floor.node_2?.score,
		floor.node_3?.score
	].filter((v) => v !== void 0 && v !== null).map(Number).filter(Number.isFinite);
	return scores.length ? scores.reduce((total, value) => total + value, 0).toLocaleString() + " 分" : "暂无得分";
}
function Squad({ label, team, sr = false }) {
	if (!team?.length) return null;
	return /* @__PURE__ */ React.createElement("div", {
		className: "row",
		style: {
			marginTop: 14,
			display: "grid",
			gap: 6,
			gridTemplateColumns: "76px repeat(" + team.length + ",minmax(0,1fr))"
		}
	}, /* @__PURE__ */ React.createElement("small", { style: { flexShrink: 0 } }, label), team.map((a) => /* @__PURE__ */ React.createElement("div", {
		key: a.id,
		className: "row",
		style: { gap: 4 }
	}, a.icon && /* @__PURE__ */ React.createElement(Portrait, {
		size: 38,
		src: a.icon,
		fallback: sr ? SR_ICONS.avatar : UI_ICONS.role
	}), /* @__PURE__ */ React.createElement("small", { style: {
		fontSize: 19,
		lineHeight: 1.25,
		overflowWrap: "anywhere",
		textAlign: "center",
		...!a.icon && {
			width: "100%",
			background: "#ffffff10",
			padding: "5px 0",
			borderRadius: 6
		}
	} }, a.name || (a.level ? "Lv." + a.level : "—")))));
}
function SpiralAbyssCard({ data: d }) {
	const title = d.game === "gs" ? "深境螺旋" : d.fiction ? "虚构叙事" : "忘却之庭 · 混沌回忆";
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		game: d.game,
		title,
		uid: d.uid
	}, /* @__PURE__ */ React.createElement("div", { className: "battle" }, /* @__PURE__ */ React.createElement("h2", null, d.previous ? "上期" : "本期", "战绩"), d.game === "gs" ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Metrics, { items: [
		["最深进度", d.max_floor || "—"],
		["渊星", d.total_star],
		["战斗次数", d.total_battle_times],
		["胜利次数", d.total_win_times]
	] }), !!d.damage_rank?.length && /* @__PURE__ */ React.createElement("div", {
		className: "box split",
		style: { marginTop: 12 }
	}, "最高单次伤害", /* @__PURE__ */ React.createElement("b", { className: "accent" }, d.damage_rank[0].value.toLocaleString())), /* @__PURE__ */ React.createElement("h2", null, d.selectedFloor ? "第 " + d.selectedFloor + " 层 · 分间战绩" : "高层记录"), d.selectedFloor && !highFloors(d).length && /* @__PURE__ */ React.createElement(Empty, null, "该期没有此层挑战记录"), /* @__PURE__ */ React.createElement(GridRows, null, highFloors(d).map(({ floor: f, rooms }) => {
		return /* @__PURE__ */ React.createElement("div", {
			key: f.index,
			className: "box"
		}, /* @__PURE__ */ React.createElement("div", { className: "split" }, /* @__PURE__ */ React.createElement("b", null, "第 ", f.index, " 层"), /* @__PURE__ */ React.createElement("b", { className: "accent" }, f.star, " / ", f.max_star, " ✦")), !!f.levels?.length && /* @__PURE__ */ React.createElement("div", {
			className: "row",
			style: { marginTop: 10 }
		}, f.levels.map((l) => /* @__PURE__ */ React.createElement("small", { key: l.index }, "第 ", l.index, " 间 ", l.star, " ★"))), d.selectedFloor && !rooms.length && /* @__PURE__ */ React.createElement("small", null, "暂无分间阵容"), rooms.flatMap((battles) => battles.battles.map((b) => /* @__PURE__ */ React.createElement(Squad, {
			key: battles.index + "-" + b.index,
			label: battles.index + "间" + (b.index === 1 ? "上半" : "下半"),
			team: b.avatars
		}))));
	}))) : !d.has_data && !d.all_floor_detail?.length ? /* @__PURE__ */ React.createElement(Empty, null, "暂无挑战记录") : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Metrics, { items: [
		["最高关卡", d.max_floor || "—"],
		["星数", d.star_num ?? d.total_stars],
		["挑战次数", d.battle_num ?? d.total_battles]
	] }), /* @__PURE__ */ React.createElement("h2", null, "关卡详情", (d.pages ?? 1) > 1 && /* @__PURE__ */ React.createElement("small", { style: { marginLeft: "auto" } }, "第 ", d.page, " / ", d.pages, " 页")), /* @__PURE__ */ React.createElement(GridRows, null, d.all_floor_detail?.map((floor, i) => /* @__PURE__ */ React.createElement("div", {
		key: i,
		className: "box"
	}, /* @__PURE__ */ React.createElement("div", { className: "split" }, /* @__PURE__ */ React.createElement("b", null, floor.name), /* @__PURE__ */ React.createElement("span", { className: "accent" }, d.fiction ? fictionScore(floor) : floor.round_num + " 轮", " ", floor.star_num, " ★")), /* @__PURE__ */ React.createElement(Squad, {
		label: "上半",
		team: floor.node_1?.avatars,
		sr: true
	}), /* @__PURE__ */ React.createElement(Squad, {
		label: "下半",
		team: floor.node_2?.avatars,
		sr: true
	}), floor.node_3 && /* @__PURE__ */ React.createElement(Squad, {
		label: "第三队",
		team: floor.node_3.avatars,
		sr: true
	})))))));
}
function GridRows({ children }) {
	return React.Children.count(children) ? /* @__PURE__ */ React.createElement("div", { className: "grid" }, children) : /* @__PURE__ */ React.createElement(Empty, null, "暂无关卡明细");
}

export { SpiralAbyssCard as default, highFloors };