import { replyText } from "../../model/replyText.js";
import { buttonLayout } from "./buttonLayout.js";
import { navigationGames } from "../../constants/gameDirectory.js";
import { Format, ResultCode, useMedia, useMessage } from "alemonjs";

// src/response/mihoyo/cardReply.ts
const gameRows = [navigationGames.slice(0, 3), navigationGames.slice(3)].map((row) => row.map((g) => [g.name, g.command]));
const gamePrefix = {
	bh3: "/崩三",
	gs: "/原神",
	sr: "/星铁",
	zzz: "/绝区零"
};
const gameHelp = (game) => ["帮助", gamePrefix[game] + "帮助"];
const currentAccountSummary = (page, uid) => page > 1 && uid ? "当前 UID 尾号 " + uid.slice(-4) : "";
function accountPage(base, list, requested, selected) {
	const pages = Math.max(1, Math.ceil(list.length / 5));
	const page = Math.max(1, Math.min(pages, requested));
	const offset = (page - 1) * 5;
	const rows = list.slice(offset, offset + 5).map((uid, i) => ({
		uid,
		index: offset + i + 1,
		selected: uid === selected
	}));
	const switches = rows.filter((r) => r.index !== 1).map(({ index, uid }) => ["切换" + index, base + "切换uid " + uid]);
	const nav = [];
	if (page > 1) nav.push(["上页", base + "uid 第" + (page - 1) + "页"]);
	if (page < pages) nav.push(["下页", base + "uid 第" + (page + 1) + "页"]);
	return {
		page,
		pages,
		rows,
		switches,
		nav,
		summary: currentAccountSummary(page, list[0])
	};
}
function paging(command, { page, pages }) {
	const row = [];
	if (page > 1) row.push(["上一页", command + (page - 1)]);
	if (page < pages) row.push(["下一页", command + (page + 1)]);
	return row;
}
async function sendCard(event, rendered, actions, options = "图片暂时无法加载，请稍后重试。", beforeSend, fallbackActions) {
	const { fallback, caption = "" } = typeof options === "string" ? { fallback: options } : options;
	const [message] = useMessage(event);
	const value = await Promise.resolve(rendered).catch(() => false);
	const qq = event.Platform === "qq-bot";
	const keyboard = (buttons) => {
		const rows = buttonLayout(buttons);
		const group = Format.createButtonGroup();
		rows.forEach((row, index) => {
			group.addRow();
			for (const [label, data] of row) {
				const type = data.startsWith("https://") ? "link" : "command";
				group.addButton(label, data, {
					type,
					autoEnter: type === "command",
					style: index === 0 ? "blue" : "gray",
					rawData: {}
				});
			}
		});
		return {
			group,
			rows
		};
	};
	const { group, rows } = keyboard(actions);
	let image = Buffer.isBuffer(value) && value.length ? value : void 0;
	let plainOnly = false;
	if (qq && beforeSend && image) {
		const [media] = useMedia(event);
		const capabilities = await media.capabilities().catch(() => null);
		plainOnly = rows.length > 0 && capabilities?.data?.combinations?.image?.buttonGroup === false;
		const uploaded = await media.upload({
			type: "image",
			usage: "message",
			data: image.toString("base64")
		}).catch(() => null);
		image = uploaded?.code === ResultCode.Ok ? uploaded.data : void 0;
	}
	const send = async (format, withButtons = true) => {
		if (withButtons && rows.length) format.addButtonGroup(group);
		if (beforeSend && !await beforeSend()) return;
		return message.send({
			format,
			replyId: event.MessageId
		});
	};
	if (image) {
		const picture = () => {
			const format = Format.create().addImage(image);
			if (caption) format.addText(caption);
			return format;
		};
		const plain = () => picture().addText("\n" + rows.flat().map(([, command]) => command).join("\n"));
		const results = await send(plainOnly ? plain() : picture(), !plainOnly);
		const result = results?.length === 1 ? results[0] : void 0;
		if (!qq || !result || result.code === ResultCode.Ok) return;
		const rejected = (item) => item && (item.media?.stage === "prepare" || item.media && "rejectedBeforeDelivery" in item.media && item.media.rejectedBeforeDelivery === true || item.message === "媒体上传失败");
		if (!rejected(result)) return;
		if (!plainOnly && rows.length && [
			"MESSAGE_COMBINATION_UNSUPPORTED",
			"MEDIA_QUOTA_EXCEEDED",
			"MEDIA_USAGE_UNSUPPORTED"
		].includes(result.media?.reason ?? "")) {
			const retry = await send(plain(), false);
			const receipt = retry?.length === 1 ? retry[0] : void 0;
			if (!receipt || receipt.code === ResultCode.Ok || !rejected(receipt)) return;
		}
	}
	const body = Format.create().addText(replyText(caption && !fallback.includes(caption) ? caption + "\n" + fallback : fallback) || "暂时没有可显示的内容。");
	if (fallbackActions) {
		const safe = keyboard(fallbackActions);
		if (safe.rows.length) body.addButtonGroup(safe.group);
	}
	await send(body, !fallbackActions);
}
/** 仅用于不改变状态的查询。禁止把登录凭据或任意用户输入回填到按钮。 */
function queryFailure(event, game, command, message) {
	const login = /登录|cookie|凭据|认证过期/i.test(message);
	const account = /绑定|UID|切换角色/i.test(message);
	const row = [];
	if (login) row.push(event.name.includes("private") ? ["扫码登录", "/米游社扫码登录"] : ["登录教程", "/米游社ck帮助"]);
	if (account) row.push(["我的UID", gamePrefix[game] + "uid"]);
	if (!login && !account && command.length <= 60 && /^[!！/#＃]?[\u4e00-\u9fff\w\s]+$/u.test(command)) row.push(["重试", "/" + command.replace(/^[!！/#＃]/, "")]);
	row.push(gameHelp(game));
	return sendCard(event, false, [row], message.replace(/^\[([^\]]+)\]\s*/, "$1\n"));
}
function sendPreview(event, image, actions, fallback, safe) {
	return sendCard(event, image, actions, fallback, void 0, safe);
}

export { accountPage, currentAccountSummary, gameHelp, gamePrefix, gameRows, paging, queryFailure, sendCard, sendPreview };