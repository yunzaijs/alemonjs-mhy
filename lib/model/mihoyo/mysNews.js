import { readArtwork } from "../materials/materials.js";
import { officialArtwork } from "./artworkIndex.js";
import { prepareIcons } from "./artwork.js";
import { decodeHTMLStrict } from "entities";

// src/model/mihoyo/mysNews.ts
/**
* 米游社公告 / 资讯
* 命令: /公告 / /资讯 / /活动 / /原神公告 / /星铁资讯
*/
const forums = {
	1: "bh3",
	2: "ys",
	3: "bh2",
	4: "wd",
	6: "sr",
	8: "zzz",
	9: "hna",
	10: "planet"
};
function newsLink(gid, id) {
	return forums[gid] && /^\d+$/.test(id) ? "https://www.miyoushe.com/" + forums[gid] + "/article/" + id : "";
}
function newsText(html = "") {
	const plain = html.replace(/<(?:br\b[^>]*|\/(?:p|li|h[1-6]|div))>/gi, "\n").replace(/<[^>]+>/g, "");
	const chars = Array.from(decodeHTMLStrict(decodeHTMLStrict(plain)).split(/\n+/).map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n"));
	return chars.length > 500 ? chars.slice(0, 500).join("") + "…" : chars.join("");
}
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
			if (json.retcode === 0 && full?.post?.post_id === id && (full.post.content || full.post.subject)) return {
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
	const game = {
		1: "bh3",
		2: "gs",
		4: "nxx",
		6: "sr",
		8: "zzz",
		9: "hna",
		10: "hyg"
	}[Number(item.post.game_id)];
	const local = game && await readArtwork(game, "news", "#" + item.post.post_id);
	if (local) return local;
	const wide = (Array.isArray(item.image_list) ? item.image_list : []).find((i) => i?.width && i.height && i.width >= 400 && i.width / i.height >= 1.35 && i.width / i.height < 3.5 && i.url && officialArtwork(i.url));
	const sources = [
		item.cover?.url,
		item.post.cover,
		wide?.url,
		item.post.images?.[0]
	].filter((url) => !!url && officialArtwork(url));
	if (!sources.length) return "";
	const cover = {
		icon: sources[0],
		alternatives: sources.slice(1)
	};
	await prepareIcons([cover], "banner");
	return cover.icon;
}
function articleId(gid, input) {
	const id = input.match(/(?:^|\/)([1-9]\d{0,17})$/)?.[1];
	return id && (input === id || input === newsLink(gid, id)) ? id : void 0;
}
async function searchArticles(gid, keyword) {
	const params = new URLSearchParams({
		gids: String(gid),
		size: "10",
		keyword
	});
	try {
		const res = await fetch("https://bbs-api.miyoushe.com/post/wapi/searchPosts?" + params, {
			headers,
			redirect: "error",
			signal: AbortSignal.timeout(5e3)
		});
		if (!res.ok) return;
		const json = await res.json();
		if (json.retcode !== 0 || !Array.isArray(json.data?.posts)) return;
		const unique = /* @__PURE__ */ new Map();
		for (const item of json.data.posts) {
			const p = item?.post;
			if (p && Number(p.game_id) === gid && typeof p.subject === "string" && /^\d{1,18}$/.test(p.post_id)) unique.set(p.post_id, {
				...item,
				post: {
					...p,
					subject: newsText(p.subject).slice(0, 100)
				}
			});
		}
		return [...unique.values()].slice(0, 10);
	} catch {}
}
async function publicArticle(gid, input) {
	const id = articleId(gid, input);
	if (!id) return;
	const result = await newsDetail(gid, { post: {
		post_id: id,
		subject: "",
		content: "",
		created_at: 0
	} });
	if (Number(result.post.game_id) === gid && result.post.subject) return result;
}

export { articleId, fetchNewsList, newsCover, newsDetail, newsLink, newsText, publicArticle, searchArticles };