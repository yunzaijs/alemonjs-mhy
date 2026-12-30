// src/constants/gameDirectory.ts
const accountCommands = {
	gs: "/原神uid",
	sr: "/星铁uid",
	zzz: "/绝区零uid",
	bh3: "/崩三uid",
	hyg: "/星布uid",
	bh2: "/崩坏2uid",
	nxx: "/未定账号"
};
const navigationGames = [
	{
		id: "gs",
		name: "原神",
		command: "/原神帮助",
		desc: "树脂便笺 · 角色总览 · 深境螺旋",
		color: "#56415e"
	},
	{
		id: "sr",
		name: "星穹铁道",
		command: "/星铁帮助",
		desc: "开拓力 · 星琼收支 · 虚构叙事",
		color: "#1a305b"
	},
	{
		id: "zzz",
		name: "绝区零",
		command: "/绝区零帮助",
		desc: "电量查询 · 代理人 · 邦布图鉴",
		color: "#232b32"
	},
	{
		id: "bh3",
		name: "崩坏3",
		command: "/崩三帮助",
		desc: "舰长面板 · 女武神 · 往世乐土",
		color: "#145ba2"
	},
	{
		id: "bh2",
		name: "崩坏学园2",
		command: "/崩坏2帮助",
		desc: "登录天数 · 展柜 · 装备图鉴",
		color: "#614499"
	},
	{
		id: "hyg",
		name: "星布谷地",
		command: "/星布帮助",
		desc: "星球名片 · 入住居邻 · 万象收藏",
		color: "#146c69"
	},
	{
		id: "nxx",
		name: "未定事件簿",
		command: "/未定帮助",
		desc: "律师档案 · 游戏签到 · 官方资讯",
		color: "#423345"
	}
];
const accountGameName = (game) => navigationGames.find((g) => g.id === game)?.name ?? "";
const games = navigationGames.filter((game) => game.id !== "nxx");
const community = {
	id: "hna",
	name: "崩坏：因缘精灵",
	command: "/因缘精灵帮助",
	desc: "公告 · 资讯 · 活动",
	color: "#38549b"
};
function accountRoleLines(uids) {
	return navigationGames.flatMap(({ id, name }) => {
		const roles = uids?.[id];
		return roles?.length ? [name + " · " + roles.join(", ")] : [];
	});
}

export { accountCommands, accountGameName, accountRoleLines, community, games, navigationGames };