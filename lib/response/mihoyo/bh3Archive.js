import { extraArt } from "../../model/materials/bh3Art.js";
import { readArtwork } from "../../model/materials/materials.js";
import { officialArtwork } from "../../model/mihoyo/artworkIndex.js";
import { bh3RouteRules } from "../../constants/mihoyo.js";
import { archive } from "../../model/mihoyo/bh3Archive.js";
import { birthdayArt } from "../../model/mihoyo/artwork.js";
import { paging, sendCard } from "./cardReply.js";
import { sendResult } from "./resultReply.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/bh3Archive.ts
async function artwork(url) {
	if (!officialArtwork(url)) return false;
	const response = await fetch(url, {
		redirect: "error",
		signal: AbortSignal.timeout(1e4)
	});
	const limit = 12582912;
	if (!response.ok || !response.body || !/^image\/(gif|webp|png|jpeg)\b/i.test(response.headers.get("content-type") ?? "") || Number(response.headers.get("content-length")) > limit) {
		await response.body?.cancel();
		return false;
	}
	const parts = [];
	let size = 0;
	for await (const part of response.body) {
		size += part.length;
		if (size > limit) return false;
		parts.push(part);
	}
	return Buffer.concat(parts);
}
var bh3Archive_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["message.create", "private.message.create"]
	});
	const match = bh3RouteRules.archive.exec(e.MessageText ?? "");
	if (!match) return;
	const [, command, raw = "", num] = match;
	const input = raw.trim();
	const extra = extraArt.find((a) => [
		a.name,
		String(a.id),
		...a.aliases
	].includes(input));
	if (extra && [
		"角色图",
		"立绘",
		"背景图"
	].includes(command)) {
		const kind = command === "背景图" ? "background" : "portrait";
		const picture = await readArtwork("bh3", "art" + extra.id % 8, "#" + extra.id, kind);
		return sendCard(event, picture ? Buffer.from(picture.split(",")[1], "base64") : artwork(extra[kind]), [[["图鉴详情", "/崩三图鉴详情 " + extra.id], ["原图", extra[kind]]]], extra.name + " " + extra[kind]);
	}
	const data = await archive(command, input, Number(num) || 1).catch(() => null);
	const actions = [[["崩三帮助", "/崩三帮助"]]];
	if (!data) return sendCard(event, false, actions, "米游社图鉴暂时无法访问，请稍后重试。");
	const { armor, choices, ids, page, pages } = data;
	if (choices?.length || ids?.length) {
		const buttons = ids?.map((id) => [String(id), "/崩三图鉴详情 " + id]) ?? choices.map((name) => [name, "/崩三" + command + " " + [name, ...input.split(/\s+/).slice(1)].join(" ")]);
		actions.unshift(buttons.slice(0, 3), buttons.slice(3));
	}
	if (page && pages && pages > 1) {
		const prefix = "/崩三" + command + " " + input + " 第";
		actions.unshift(paging(prefix, {
			page,
			pages
		}).map(([label, cmd]) => [label, cmd + "页"]));
		data.title += " " + page + "/" + pages;
	}
	if (armor) {
		const name = armor.name;
		actions.unshift([
			["立绘", "/崩三立绘 " + name],
			["背景图", "/崩三背景图 " + name],
			["图鉴卡", "/崩三图鉴卡 " + name]
		], [
			["技能详情", "/崩三图鉴详情 " + armor.id],
			["伤害估算", "/崩三伤害 " + name],
			["我的装备", "/崩三角色 " + name]
		]);
		if (command === "立绘" || command === "背景图" || command === "角色图") {
			const url = command === "背景图" ? armor.background : armor.portrait;
			const img = await readArtwork("bh3", "art" + armor.id % 8, "#" + armor.id, command === "背景图" ? "background" : "portrait");
			if (img) return sendCard(event, Buffer.from(img.split(",")[1], "base64"), [...actions, [["查看原图", url]]], name + " · " + command);
			if (officialArtwork(url)) return sendCard(event, artwork(url), [...actions, [["查看原图", url]]], name + " · " + command + " " + url);
		}
	}
	let detail;
	if (command === "图鉴详情") for (const type of [
		"face",
		"weapon",
		"stigma",
		"doll",
		"partner",
		"monster",
		"dorm",
		"item",
		"signet",
		"elysian"
	]) {
		detail = await readArtwork("bh3", type, input);
		if (detail) break;
	}
	return sendResult(event, "bh3", data.title, data.lines.join("\n"), actions, armor && !command.startsWith("伤害") ? await readArtwork("bh3", "face", armor.name) || await birthdayArt(armor.icon) : detail);
};

export { bh3Archive_default as default };