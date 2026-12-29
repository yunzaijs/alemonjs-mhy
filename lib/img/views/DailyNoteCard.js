import { Meter, RecordFrame } from "./RecordFrame.js";
import { SR_ICONS, UI_ICONS } from "../../assets/img/index.js";
import React from "react";

// src/img/views/DailyNoteCard.tsx
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const SECONDS_PER_DAY = 86400;
const formatTime = (seconds) => {
	if (seconds <= 0) return "已满";
	if (seconds >= SECONDS_PER_DAY) return `${Math.floor(seconds / SECONDS_PER_DAY)}天${Math.floor(seconds % SECONDS_PER_DAY / SECONDS_PER_HOUR)}小时`;
	const h = Math.floor(seconds / SECONDS_PER_HOUR);
	const m = Math.floor(seconds % SECONDS_PER_HOUR / SECONDS_PER_MINUTE);
	return h > 0 ? `${h}小时${m}分` : `${m}分钟`;
};
const formatRecoverAt = (seconds) => {
	if (seconds <= 0) return "";
	const target = new Date(Date.now() + seconds * 1e3);
	const now = /* @__PURE__ */ new Date();
	return `${target.getDate() === now.getDate() ? "今天" : target.toDateString() === new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toDateString() ? "明天" : target.getMonth() + 1 + "月" + target.getDate() + "日"} ${String(target.getHours()).padStart(2, "0")}:${String(target.getMinutes()).padStart(2, "0")}`;
};
function DailyItem({ name, value, hint, icon }) {
	return /* @__PURE__ */ React.createElement("div", { className: "item split" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", {
		className: "row",
		style: { gap: 7 }
	}, icon && /* @__PURE__ */ React.createElement("img", {
		src: icon,
		width: 31,
		height: 31
	}), /* @__PURE__ */ React.createElement("b", null, name)), hint && /* @__PURE__ */ React.createElement("small", null, hint)), /* @__PURE__ */ React.createElement("b", { className: "accent" }, value));
}
function noteMeter(d) {
	if (d.game === "bh3") return [
		"体力",
		"",
		d.current_stamina,
		d.max_stamina,
		d.stamina_recover_time
	];
	return d.game === "gs" ? [
		"原粹树脂",
		UI_ICONS.resin,
		d.current_resin,
		d.max_resin,
		Number(d.resin_recovery_time)
	] : d.game === "sr" ? [
		"开拓力",
		SR_ICONS.power,
		d.current_stamina,
		d.max_stamina,
		d.stamina_recover_time
	] : [
		"电量",
		"",
		d.energy?.progress?.current,
		d.energy?.progress?.max,
		d.energy?.restore
	];
}
function DailyNoteCard({ data: d }) {
	const [label, icon, cur, max, time] = noteMeter(d);
	const jobs = d.game === "zzz" ? [] : d.expeditions ?? [];
	const done = jobs.filter((job) => Number("remaining_time" in job ? job.remaining_time : job.remained_time) <= 0).length;
	const trans = d.game === "gs" && d.transformer?.obtained ? d.transformer.recovery_time : null;
	const recover = cur >= max ? "已回满" : time > 0 ? formatRecoverAt(time) + " 回满" : "暂无恢复时间";
	if (d.game === "zzz") return /* @__PURE__ */ React.createElement(RecordFrame, {
		title: "实时便笺",
		game: "zzz",
		uid: d.uid,
		overview: /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "box split" }, /* @__PURE__ */ React.createElement("div", { className: "metric" }, /* @__PURE__ */ React.createElement("strong", null, d.vitality.current, " / ", d.vitality.max), /* @__PURE__ */ React.createElement("small", null, "今日活跃度")), d.card_sign && /* @__PURE__ */ React.createElement("div", { className: "metric" }, /* @__PURE__ */ React.createElement("strong", null, d.card_sign === "Done" ? "已完成" : d.card_sign === "NotDone" ? "未完成" : "—"), /* @__PURE__ */ React.createElement("small", null, "刮刮卡"))), /* @__PURE__ */ React.createElement("div", { className: "tear" }), /* @__PURE__ */ React.createElement("div", { className: "battery row" }, /* @__PURE__ */ React.createElement("svg", {
			width: "75",
			height: "88",
			viewBox: "0 0 75 88"
		}, /* @__PURE__ */ React.createElement("g", {
			transform: "rotate(21 37 44)",
			stroke: "#101726",
			strokeWidth: "3"
		}, /* @__PURE__ */ React.createElement("rect", {
			x: "28",
			y: "4",
			width: "19",
			height: "10",
			rx: "4",
			fill: "#bcc9d2"
		}), /* @__PURE__ */ React.createElement("rect", {
			x: "14",
			y: "10",
			width: "47",
			height: "71",
			rx: "12",
			fill: "#222b40"
		}), /* @__PURE__ */ React.createElement("path", {
			d: "M15 23H60V66H15Z",
			fill: "#228ffe"
		}), /* @__PURE__ */ React.createElement("path", {
			d: "M19 27H25V62H19Z",
			fill: "#7dd6ff",
			stroke: "none"
		}), /* @__PURE__ */ React.createElement("ellipse", {
			cx: "37",
			cy: "16",
			rx: "19",
			ry: "5",
			fill: "#8297ad"
		}), /* @__PURE__ */ React.createElement("path", {
			d: "M38 30L26 48H36L31 62L51 40H41L47 30Z",
			fill: "#ffdd07",
			strokeWidth: "1.5"
		}))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 32 } }, cur, "/", max), /* @__PURE__ */ React.createElement("div", null, recover)), /* @__PURE__ */ React.createElement("div", { style: {
			marginLeft: "auto",
			textAlign: "right"
		} }, cur < max && time > 0 ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("b", null, "距回满"), /* @__PURE__ */ React.createElement("div", null, formatTime(time))) : null)))
	}, /* @__PURE__ */ React.createElement("div", { className: "box" }, /* @__PURE__ */ React.createElement("div", { className: "split" }, /* @__PURE__ */ React.createElement("b", null, "今日进度"), /* @__PURE__ */ React.createElement("b", { className: "accent" }, d.vitality.max > 0 ? d.vitality.current >= d.vitality.max ? "活跃度已满" : "还差 " + (d.vitality.max - d.vitality.current) + " 活跃度" : "—")), /* @__PURE__ */ React.createElement(Meter, {
		value: d.vitality.current,
		max: d.vitality.max
	})));
	return /* @__PURE__ */ React.createElement(RecordFrame, {
		title: "实时便笺",
		game: d.game,
		uid: d.uid
	}, /* @__PURE__ */ React.createElement("div", { className: "box note" }, /* @__PURE__ */ React.createElement("div", { className: "resource" }, /* @__PURE__ */ React.createElement("div", { className: "charge" }, /* @__PURE__ */ React.createElement("img", {
		src: icon,
		width: 78,
		height: 78
	}), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, label), /* @__PURE__ */ React.createElement("div", { className: "accent" }, /* @__PURE__ */ React.createElement("strong", { className: "big" }, cur), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 26 } }, "/", max)), /* @__PURE__ */ React.createElement("small", null, recover))), d.game === "sr" && /* @__PURE__ */ React.createElement("div", { className: "charge" }, /* @__PURE__ */ React.createElement("img", {
		src: SR_ICONS.daily,
		width: 66
	}), /* @__PURE__ */ React.createElement("div", null, "后备开拓力", /* @__PURE__ */ React.createElement("div", { style: {
		fontSize: 32,
		fontWeight: 800
	} }, d.current_reserve_stamina)))), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, d.game === "gs" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(DailyItem, {
		icon: UI_ICONS.sign,
		name: "每日委托",
		value: d.finished_task_num + " / " + d.total_task_num
	}), /* @__PURE__ */ React.createElement(DailyItem, {
		icon: UI_ICONS.starglitter,
		name: "洞天宝钱",
		value: d.current_home_coin + " / " + d.max_home_coin,
		hint: Number(d.home_coin_recovery_time) > 0 ? formatTime(Number(d.home_coin_recovery_time)) + "后存满" : void 0
	})), d.game === "sr" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(DailyItem, {
		name: "每日实训",
		value: d.current_train_score + " / " + d.max_train_score
	})), /* @__PURE__ */ React.createElement(DailyItem, {
		icon: d.game === "gs" ? UI_ICONS.team : void 0,
		name: d.game === "gs" ? "探索派遣" : "委托派遣",
		value: d.game === "gs" ? (d.current_expedition_num ?? jobs.length) + " / " + (d.max_expedition_num ?? "—") : (d.accepted_expedition_num ?? jobs.length) + " / " + (d.total_expedition_num ?? "—"),
		hint: jobs.length ? done === jobs.length ? "可领取奖励" : done + " 项已完成" : void 0
	}), trans && /* @__PURE__ */ React.createElement(DailyItem, {
		icon: UI_ICONS.guide,
		name: "参量质变仪",
		value: trans.reached ? "可使用" : trans.Day + "天 " + trans.Hour + "小时 " + trans.Minute + "分"
	}), cur < max && time > 0 && /* @__PURE__ */ React.createElement(DailyItem, {
		name: "距回满",
		value: formatTime(time)
	}))));
}

export { DailyNoteCard as default, formatRecoverAt, noteMeter };