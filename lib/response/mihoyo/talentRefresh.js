import { refreshOwnCharacters } from "../../model/mihoyo/ownCharacters.js";
import { gameHelp, sendCard } from "./cardReply.js";
import { createEvent } from "alemonjs";

// src/response/mihoyo/talentRefresh.ts
var talentRefresh_default = async (e) => {
	const event = createEvent({
		event: e,
		selects: ["private.message.create", "message.create"]
	});
	const reply = (s) => sendCard(event, false, [[
		["练度", "/原神练度"],
		["角色", "/原神角色列表"],
		gameHelp("gs")
	]], s);
	if (event.name !== "private.message.create") return reply("请在私聊刷新本人的角色天赋。");
	const name = e.MessageText.trim().split(/\s+/)[1] ?? "";
	const result = await refreshOwnCharacters(event.UserId, name);
	if (!result.list) return reply(result.message ?? "天赋刷新失败。");
	const time = new Date((result.at ?? Date.now()) + 288e5).toISOString().slice(5, 16).replace("T", " ");
	const levels = name ? result.list[0]?.skills?.filter((x) => x?.skill_type === 1).slice(0, 3).map((x) => x.level).join(" / ") : "";
	return reply("天赋刷新 · " + time + " 北京时间\n" + (name ? name + " · " + (levels || "未提供天赋等级") : result.list.length + " 名角色已更新"));
};

export { talentRefresh_default as default };