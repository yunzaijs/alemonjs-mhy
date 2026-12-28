import { generateDs } from "./mysApi.js";
import { generateDs as generateDs$1 } from "./sign.js";
import { mihoyoConstants } from "../../constants/mihoyo.js";

// src/model/mihoyo/bh2.ts
async function request(url, ck, DS) {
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
			if ([1034, 10035].includes(retcode)) return { error: "米游社要求验证，请在米游社完成验证后稍后再试。" };
		}
	} catch {}
	return { error: "米游社战绩暂时不可用，请稍后再试。" };
}
async function bh2Roles(ck) {
	const roles = await request("https://api-takumi.mihoyo.com/binding/api/getUserGameRolesByCookie?game_biz=bh2_cn", ck, generateDs$1("yBh10ikxtLPoIhgwgPZSv5dmfaOTSJ6a"));
	if ("error" in roles) return roles;
	const list = Array.isArray(roles.data.list) ? roles.data.list.filter((r) => r?.game_biz === "bh2_cn" && /^\d+$/.test(String(r.game_uid))) : [];
	return list.length ? { list } : { error: "当前米游社账号未绑定崩坏学园2角色。" };
}
async function queryBh2(ck, uid) {
	const roles = await bh2Roles(ck);
	if ("error" in roles) return roles;
	const { list } = roles;
	if (!uid && list.length > 1) return { error: "请选择要查询的角色，发送 /崩坏2账号 UID\n" + list.map((r) => r.game_uid + " · " + r.nickname).join("\n") };
	const role = list.find((r) => !uid || String(r.game_uid) === uid);
	if (!role) return { error: "当前米游社账号未绑定该崩坏学园2角色，请核对 UID 或重新登录。" };
	if (!role.region) return { error: "未获取到角色区服，请稍后再试。" };
	const query = new URLSearchParams({
		role_id: String(role.game_uid),
		server: role.region
	}).toString();
	const record = await request("https://api-takumi-record.mihoyo.com/game_record/app/bh2/api/index?" + query, ck, generateDs(query, "", "cn"));
	if ("error" in record) return record;
	return {
		role,
		data: record.data
	};
}
function bh2Lines(role, data, command) {
	const fields = {
		...data,
		...data.profile,
		...data.role_info,
		...data.role,
		...data.statistics,
		...data.record_stats,
		...data.stats
	};
	const medals = fields.achievement ?? fields.achievement_stats ?? {};
	const lines = [[
		role.nickname,
		role.level !== void 0 ? "Lv." + role.level : "",
		role.region_name || role.region
	].filter(Boolean).join(" · "), "UID " + role.game_uid];
	const read = (...keys) => keys.map((k) => fields[k] ?? medals[k]).find((v) => typeof v === "number" || typeof v === "string" && v !== "");
	const days = read("login_days", "login_day_number", "active_day_number", "active_days", "loginDays", "days");
	lines.push("登录天数　" + (days === void 0 ? "未公开" : days + " 天"));
	if (command === "登录天数") return lines;
	const add = (label, value) => {
		if (value !== void 0) lines.push(label + "　" + value);
	};
	add("社团", read("guild_name", "guild", "clan", "clan_name", "association", "association_name", "group_name"));
	add("装备图鉴", read("handbook_count", "equipment_count", "handbook_number", "equip_count", "weapon_count", "weapon_number"));
	add("拥有看板", read("post_count", "poster_count", "figure_count", "board_count", "skin_count"));
	const rate = read("post_rate", "poster_rate", "figure_rate", "board_rate", "skin_rate");
	if (rate !== void 0) add("看板收集度", Number.isFinite(Number(rate)) ? Number((Number(rate) * (Number(rate) <= 1 ? 100 : .1)).toFixed(2)) + "%" : rate);
	add("使魔", read("pet_count", "pet_number", "pets_count", "companion_count"));
	add("萌章", read("emblem_count", "badge_count", "emblems_count", "medal_count"));
	add("成就", read("achieve_count", "achievement_count", "achievements_count", "achievement_number"));
	const counts = [
		"gold",
		"silver",
		"bronze"
	].map((k) => read("achievement_" + k, k + "_count", k + "_achievement", k));
	if (counts.some((v) => v !== void 0)) add("成就（金 / 银 / 铜）", counts.map((v) => v ?? "—").join(" / "));
	add("好感度", read("vip_level", "favorability", "affection_level", "vip"));
	const hours = read("play_time_hours", "game_hours", "game_time");
	if (hours !== void 0) add("游戏时长", hours + " 小时");
	const seconds = Number(read("play_time", "playtime", "total_play_time"));
	if (Number.isFinite(seconds) && seconds >= 0) add("入学时长", Math.floor(seconds / 86400) + " 天 " + Math.floor(seconds % 86400 / 3600) + " 小时");
	return lines;
}
const categories = {
	角色: [
		"characters",
		"avatars",
		"roles",
		"role_list",
		"character_list",
		"character_showcase"
	],
	武器: [
		"weapons",
		"equipment",
		"weapon_list",
		"equipments",
		"equip_list",
		"weapon_showcase"
	],
	萌章: [
		"emblems",
		"badges",
		"badge_list",
		"medals",
		"medal_list",
		"emblem_list"
	],
	看板: [
		"posters",
		"figures",
		"poster_list",
		"figure_list",
		"boards",
		"board_list"
	],
	服装: [
		"costumes",
		"skins",
		"outfits",
		"costume_list",
		"skin_list"
	],
	使魔: [
		"pets",
		"companions",
		"pet_list",
		"pet_showcase"
	],
	成就: [
		"achievements",
		"achieve_list",
		"achievement_list"
	]
};
function bh2Showcase(data) {
	const sources = [
		data,
		data.showcase,
		data.display,
		data.stats,
		data.collections
	].filter((v) => v && typeof v === "object");
	const seen = /* @__PURE__ */ new Set();
	return Object.entries(categories).flatMap(([category, keys]) => {
		const found = sources.flatMap((s) => keys.map((k) => s[k])).find((v) => Array.isArray(v) && v.length);
		if (!Array.isArray(found)) return [];
		return found.filter((v) => v && typeof v === "object").flatMap((v) => {
			const entry = {
				...v,
				...v.item ?? v.equipment ?? v.weapon ?? v.character ?? v.avatar
			};
			const value = (...names) => String(names.map((k) => entry[k]).find((x) => typeof x === "string" || typeof x === "number") ?? "").slice(0, 64);
			const id = value("game_id", "id", "item_id", "weapon_id", "avatar_id", "equipment_id", "gameId", "character_id", "equip_id", "figure_id", "poster_id", "costume_id", "skin_id", "pet_id", "badge_id", "uid");
			const name = value("name", "nickname", "title", "display_name", "text");
			const key = category + ":" + (id || name);
			if (seen.has(key)) return [];
			seen.add(key);
			const icon = [
				entry.icon,
				entry.icon_url,
				entry.image,
				entry.image_url,
				entry.avatar_url,
				entry.figure_path,
				entry.picture
			].find((v) => typeof v === "string" && v.startsWith("https://"));
			return id || name ? [{
				icon,
				category,
				id,
				name,
				level: value("level", "lv", "level_number"),
				rarity: value("rarity", "star", "stars", "rank", "star_level", "max_rarity")
			}] : [];
		});
	});
}

export { bh2Lines, bh2Roles, bh2Showcase, queryBh2 };