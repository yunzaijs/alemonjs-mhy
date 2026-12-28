import { armors } from "./bh3Data.js";

// src/model/mihoyo/bh3Archive.ts
const normalize = (name) => name.trim().replace(/[·•\s]/g, "").toLowerCase();
function matchArmors(name) {
	const term = normalize(name);
	if (!term) return [];
	const exact = armors.filter((a) => normalize(a.name) === term);
	if (exact.length) return exact;
	const alias = armors.filter((a) => a.aliases.some((n) => normalize(n) === term));
	return alias.length ? alias : armors.filter((a) => [a.name, ...a.aliases].some((n) => normalize(n).includes(term)));
}
function profile(a) {
	const entries = Object.entries(a.hexagon ?? {});
	return [
		[
			a.character,
			a.rarity && a.rarity + "级",
			a.attribute,
			a.element,
			a.weaponType,
			a.role
		].filter(Boolean).join(" · "),
		"基础攻击 " + a.baseAttack + " · 生命 " + a.life + " · 防御 " + a.defense,
		a.aliases.length ? "别名 " + a.aliases.join("、") : "",
		...[entries.slice(0, 3), entries.slice(3)].map((group) => group.map(([k, v]) => k + " " + v).join(" · "))
	].filter(Boolean);
}
function estimateDamage(a, args) {
	const physical = a.element === "物理";
	const [attack = a.baseAttack, multiplier = 100, bonus = 0, rate = 100, crit = 150, defense = physical ? 500 : 0] = args.map((v) => Number(v.replace(/%$/, "")));
	if (args.length > 6 || args.some((v) => !/^\d{1,9}(?:\.\d+)?%?$/.test(v)) || rate > 100 || !attack) return ["用法 /崩三伤害 " + a.name + " 攻击力 倍率% 增伤% 暴击率% 暴伤% 防御", "请输入非负数，攻击力须大于 0，暴击率不超过 100%。"];
	const base = attack * multiplier / 100 * (1 + bonus / 100) * (physical ? 2e3 / (2e3 + defense) : 1);
	const format = (n) => Number(n.toFixed(2)).toLocaleString("zh-CN");
	return [
		a.name + " · " + a.element + "伤害",
		`攻击 ${attack} · 倍率 ${multiplier}% · 增伤 ${bonus}%`,
		`暴击率 ${rate}% · 暴伤 ${crit}%`,
		physical ? "敌方防御 " + defense : "元素伤害不计防御",
		"未暴击 " + format(base) + " · 暴击 " + format(base * (1 + crit / 100)),
		"期望伤害 " + format(base * (1 + rate * crit / 1e4)),
		"简化估算，未计入队友增益、易伤与抗性。"
	];
}
const plain = (s) => String(s ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
function wikiLines(item) {
	const lines = /* @__PURE__ */ new Set();
	if (item.summary) lines.add(plain(item.summary).slice(0, 240));
	for (const section of item.contents ?? []) {
		const text = section.text ?? "";
		const count = lines.size;
		for (const match of text.matchAll(/data-data="([^"]+)"/g)) try {
			const blocks = JSON.parse(decodeURIComponent(match[1]));
			for (const block of Array.isArray(blocks) ? blocks : [blocks]) {
				const data = block?.data;
				if (!data) continue;
				const add = (key, v) => {
					if (key && plain(v)) lines.add(plain(key) + " · " + plain(v).slice(0, 240));
				};
				for (const field of data.mainFields ?? []) {
					add(field.nameL, field.valueL);
					add(field.nameR, field.valueR);
				}
				for (const field of data.attr ?? []) add(field.key, field.value);
				for (const field of data.skills ?? []) add(field.name, field.value);
			}
		} catch {
			continue;
		}
		if (lines.size === count && plain(text)) lines.add(plain(text).slice(0, 240));
	}
	return [...lines].filter(Boolean);
}
async function wiki(path, params) {
	const url = "https://api-takumi-static.mihoyo.com/common/blackboard/bh3_wiki/v1/" + path + "?" + new URLSearchParams({
		...params,
		app_sn: "bh3_wiki"
	});
	const response = await fetch(url, {
		signal: AbortSignal.timeout(1e4),
		redirect: "error"
	});
	if (!response.ok) throw Error("图鉴请求失败");
	const result = await response.json();
	if (result.retcode !== 0 || !result.data) throw Error("图鉴不可用");
	return result.data;
}
async function archive(command, input, page = 1) {
	const [name, ...args] = input.trim().split(/\s+/);
	const matches = matchArmors(name);
	const armor = matches.length === 1 ? matches[0] : void 0;
	if (command === "图鉴详情") {
		if (!/^\d{1,9}$/.test(input)) return {
			title: command,
			lines: ["请输入图鉴编号，例如 /崩三图鉴详情 48"]
		};
		const item = (await wiki("content/info", { content_id: input })).content;
		if (!item?.title) return {
			title: command,
			lines: ["未找到该编号"]
		};
		const lines = wikiLines(item);
		const pages = Math.max(1, Math.ceil(lines.length / 5));
		page = Math.max(1, Math.min(page, pages));
		return {
			title: item.title,
			lines: lines.length ? lines.slice((page - 1) * 5, page * 5) : ["暂无详情"],
			page,
			pages
		};
	}
	if (/图鉴$|^查询$|^wiki$/i.test(command)) {
		if (!input) return {
			title: "米游社图鉴",
			lines: ["示例 /崩三角色图鉴 人律", "可查询角色、武器、圣痕、人偶和协同者。"]
		};
		const type = command.endsWith("图鉴") ? command.slice(0, -2) : "";
		const keyword = (!type || type === "角色") && armor ? armor.name : input;
		const hits = ((await wiki("search/content", {
			keyword,
			page: "1"
		})).list ?? []).filter((item) => !type || item.channels?.some((c) => [c.name, c.parent?.name].some((n) => n?.includes(type) || type === "角色" && n?.includes("女武神"))));
		if (hits.length === 1) return archive("图鉴详情", String(hits[0].id), page);
		if (!hits.length) return {
			title: command,
			lines: ["未找到匹配条目，请更换关键词。"]
		};
		const pages = Math.ceil(hits.length / 6);
		page = Math.max(1, Math.min(page, pages));
		const rows = hits.slice((page - 1) * 6, page * 6);
		return {
			title: keyword + " · 图鉴",
			lines: rows.map((item) => [
				item.id,
				item.title,
				item.channels?.[0]?.name
			].filter(Boolean).join(" · ")),
			ids: rows.map((x) => x.id),
			page,
			pages
		};
	}
	if (!armor) {
		const choices = matches.map((a) => a.name);
		return {
			title: "选择装甲",
			choices: choices.slice(0, 6),
			lines: choices.length ? ["请指定装甲全名", ...choices.slice(0, 16)] : ["请输入角色名或别名，例如 /崩三图鉴卡 人律"]
		};
	}
	if (command.startsWith("伤害")) return {
		title: "伤害估算",
		armor,
		lines: estimateDamage(armor, args)
	};
	return {
		title: armor.name,
		armor,
		lines: profile(armor)
	};
}

export { archive, estimateDamage, matchArmors, wikiLines };