import { officialArtwork } from "./artworkIndex.js";
import { prepareIcons } from "./artwork.js";

// src/model/mihoyo/mysNews.ts
/**
* 米游社公告 / 资讯
* 命令: #公告 / #资讯 / #活动 / #原神公告 / #星铁资讯
*/
const headers = {
	Referer: "https://www.miyoushe.com",
	"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
};
const fetchNewsList = async (gid, type, pageSize) => {
	const url = `https://bbs-api-static.miyoushe.com/painter/wapi/getNewsList?gids=${gid}&page_size=${pageSize}&type=${type}`;
	try {
		const res = await fetch(url, {
			headers,
			signal: AbortSignal.timeout(5e3)
		});
		if (!res.ok) return [];
		const json = await res.json();
		if (json.retcode !== 0) return [];
		return json.data?.list ?? [];
	} catch {
		return [];
	}
};
async function newsDetail(gid, item) {
	const id = item.post.post_id;
	if (item.post.content?.trim() || !/^\d+$/.test(id)) return item;
	try {
		const res = await fetch("https://bbs-api.miyoushe.com/post/wapi/getPostFull?gids=" + gid + "&post_id=" + id, {
			headers,
			signal: AbortSignal.timeout(3500)
		});
		if (res.ok) {
			const json = await res.json();
			const full = json.data?.post;
			if (json.retcode === 0 && full?.post?.post_id === id && full.post.content) return {
				...item,
				...full,
				post: {
					...item.post,
					...full.post
				}
			};
		}
	} catch {}
	return item;
}
async function newsCover(item) {
	if (!item) return "";
	const images = Array.isArray(item.image_list) ? item.image_list : [];
	const wide = images.find((i) => i?.width && i.height && i.width >= 400 && i.width / i.height >= 1.35 && i.width / i.height < 3.5 && i.url && officialArtwork(i.url));
	const source = [
		item.cover?.url,
		item.post.cover,
		wide?.url,
		...images.length ? [] : [item.post.images?.[0]]
	].find((u) => u && officialArtwork(u));
	if (!source) return "";
	const image = { icon: source };
	await prepareIcons([image], "banner");
	return image.icon;
}

export { fetchNewsList, newsCover, newsDetail };