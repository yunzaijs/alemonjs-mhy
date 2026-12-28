import { games } from "../../constants/gameDirectory.js";
import { Format, ResultCode, useMedia, useMessage } from "alemonjs";

// src/response/mihoyo/cardReply.ts
const gameRows = [games.slice(0, 3), games.slice(3)].map((row) => row.map((g) => [g.name, g.command]));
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
	const image = Buffer.isBuffer(value) && value.length ? value : false;
	const buttons = actions.filter((row) => row.length).map((row, i) => row.map(([label, data], j) => {
		const type = data.startsWith("https://") ? "link" : "command";
		return {
			id: `card-${i}-${j}`,
			label,
			style: i === 0 ? 1 : 0,
			action: {
				type,
				data,
				autoSend: type === "command"
			}
		};
	}));
	const scope = event.Target?.scope ?? (event.SpaceId?.startsWith("GROUP:") ? "group" : event.IsPrivate ? "c2c" : void 0);
	if (event.Platform === "qq-bot" && (scope === "group" || scope === "c2c")) {
		const [media] = useMedia(event);
		const uploaded = Buffer.isBuffer(image) ? await media.upload({
			type: "image",
			usage: "message",
			data: image.toString("base64")
		}).catch(() => null) : null;
		const fileId = uploaded?.code === ResultCode.Ok ? uploaded.data?.reference : void 0;
		const body = fileId ? { media: { fileId } } : { text: fallback };
		if (beforeSend && !await beforeSend()) return;
		await message.send({
			replyId: event.MessageId,
			content: {
				...body,
				keyboard: { rows: buttons }
			}
		});
		return;
	}
	const format = Format.create();
	const group = Format.createButtonGroup();
	for (const row of buttons) {
		group.addRow();
		for (const { label, style, action } of row) group.addButton(label, action.data, {
			type: action.type,
			autoEnter: action.autoSend,
			style: style ? "blue" : "gray",
			rawData: {}
		});
	}
	if (Buffer.isBuffer(image)) format.addImage(image);
	else format.addText(fallback);
	format.addButtonGroup(group);
	if (beforeSend && !await beforeSend()) return;
	await message.send({ format });
}

export { gameHelp, gamePrefix, gameRows, paging, sendCard, switchButtons };