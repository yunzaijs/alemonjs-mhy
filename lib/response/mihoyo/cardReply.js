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
function switchButtons(base, uids) {
	return uids.slice(1, 5).map((uid, i) => ["切换至 " + (i + 2), base + "切换uid " + uid]);
}
function paging(command, { page, pages }) {
	const row = [];
	if (page > 1) row.push(["上一页", command + (page - 1)]);
	if (page < pages) row.push(["下一页", command + (page + 1)]);
	return row;
}
async function sendCard(event, rendered, actions, fallback = "图片暂时无法加载，请稍后重试。", beforeSend) {
	const [message] = useMessage(event);
	const value = await Promise.resolve(rendered).catch(() => false);
	const qq = event.Platform === "qq-bot";
	const rows = buttonLayout(actions);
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
	let image = Buffer.isBuffer(value) && value.length ? value : void 0;
	let separateButtons = false;
	if (qq && beforeSend && image) {
		const [media] = useMedia(event);
		const capabilities = await media.capabilities().catch(() => null);
		separateButtons = rows.length > 0 && capabilities?.data?.combinations?.image?.buttonGroup === false;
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
		const results = await send(Format.create().addImage(image), !separateButtons);
		const result = results?.length === 1 ? results[0] : void 0;
		if (!qq || !result) return;
		if (result.code === ResultCode.Ok) {
			if (separateButtons) await send(Format.create().addText("米游社登录操作"));
			return;
		}
		const media = result.media;
		const rejected = media && "rejectedBeforeDelivery" in media && media.rejectedBeforeDelivery === true;
		if (media?.stage !== "prepare" && !rejected && result.message !== "媒体上传失败") return;
	}
	await send(Format.create().addText(replyText(fallback) || "暂时没有可显示的内容。"));
}

export { gameHelp, gamePrefix, gameRows, paging, sendCard, switchButtons };