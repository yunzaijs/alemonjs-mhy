import { readArtwork } from '../materials/materials.js';
/**
 * 米游社公告 / 资讯
 * 命令: /公告 / /资讯 / /活动 / /原神公告 / /星铁资讯
 */
import { officialArtwork, prepareIcons } from './artwork';
import { decodeHTMLStrict } from 'entities';

// 米游社游戏列表的 en_name，星布谷地网页分区与游戏代号 hyg 不同。
const forums: Record<number, string> = { 1: 'bh3', 2: 'ys', 3: 'bh2', 4: 'wd', 6: 'sr', 8: 'zzz', 9: 'hna', 10: 'planet' };

export function newsLink(gid: number, id: string): string {
  return forums[gid] && /^\d+$/.test(id) ? 'https://www.miyoushe.com/' + forums[gid] + '/article/' + id : '';
}

export function newsText(html = ''): string {
  const plain = html.replace(/<(?:br\b[^>]*|\/(?:p|li|h[1-6]|div))>/gi, '\n').replace(/<[^>]+>/g, '');
  // 部分正文二次转义。解码结果只作为 React 文本节点展示。
  const chars = Array.from(
    decodeHTMLStrict(decodeHTMLStrict(plain))
      .split(/\n+/)
      .map(line => line.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .join('\n')
  );

  return chars.length > 500 ? chars.slice(0, 500).join('') + '…' : chars.join('');
}

interface NewsImage {
  url?: string;
  width?: number;
  height?: number;
}
interface NewsPost {
  user?: { nickname?: string };
  cover?: NewsImage;
  image_list?: NewsImage[];
  post: {
    game_id?: number;
    post_id: string;
    subject: string;
    cover?: string;
    images?: string[];
    content: string;
    created_at: number;
  };
}

const headers = {
  Referer: 'https://www.miyoushe.com',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
};

interface NewsListResponse {
  retcode: number;
  data?: {
    list?: NewsPost[];
  };
}

export const fetchNewsList = async (gid: number, type: number, pageSize: number): Promise<NewsPost[]> => {
  const url = `https://bbs-api-static.miyoushe.com/painter/wapi/getNewsList?gids=${gid}&page_size=${pageSize}&type=${type}`;

  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(5000) });

    if (!res.ok) {
      return [];
    }

    const json = (await res.json()) as NewsListResponse;

    if (json.retcode !== 0) {
      return [];
    }

    return json.data?.list ?? [];
  } catch {
    return [];
  }
};

// 列表常只含标题、配图，详情页才按编号读取正文。
export async function newsDetail(gid: number, item: NewsPost) {
  const id = item.post.post_id;

  if (item.post.content?.trim() || !/^\d+$/.test(id)) return item;
  try {
    const res = await fetch('https://bbs-api.miyoushe.com/post/wapi/getPostFull?gids=' + gid + '&post_id=' + id, {
      headers,
      signal: AbortSignal.timeout(3500)
    });

    if (res.ok) {
      const json = (await res.json()) as { retcode: number; data?: { post?: NewsPost } };
      const full = json.data?.post;

      if (json.retcode === 0 && full?.post?.post_id === id && (full.post.content || full.post.subject))
        return { ...item, ...full, post: { ...item.post, ...full.post } };
    }
  } catch {}

  return item;
}
export async function newsCover(item?: NewsPost) {
  if (!item) return '';
  const game = ({ 1: 'bh3', 2: 'gs', 4: 'nxx', 6: 'sr', 8: 'zzz', 9: 'hna', 10: 'hyg' } as const)[Number(item.post.game_id) as 1 | 2 | 4 | 6 | 8 | 9 | 10];
  const local = game && (await readArtwork(game, 'news', '#' + item.post.post_id));

  if (local) return local;

  const images = Array.isArray(item.image_list) ? item.image_list : [];
  const wide = images.find(
    i => i?.width && i.height && i.width >= 400 && i.width / i.height >= 1.35 && i.width / i.height < 3.5 && i.url && officialArtwork(i.url)
  );
  const sources = [item.cover?.url, item.post.cover, wide?.url, item.post.images?.[0]].filter((url): url is string => !!url && officialArtwork(url));

  if (!sources.length) return '';
  const cover = { icon: sources[0], alternatives: sources.slice(1) };

  await prepareIcons([cover], 'banner');

  return cover.icon;
}

export function articleId(gid: number, input: string) {
  const id = input.match(/(?:^|\/)([1-9]\d{0,17})$/)?.[1];

  return id && (input === id || input === newsLink(gid, id)) ? id : undefined;
}
export async function searchArticles(gid: number, keyword: string) {
  const params = new URLSearchParams({ gids: String(gid), size: '10', keyword });

  try {
    const res = await fetch('https://bbs-api.miyoushe.com/post/wapi/searchPosts?' + params, { headers, redirect: 'error', signal: AbortSignal.timeout(5000) });

    if (!res.ok) return;
    const json = (await res.json()) as { retcode: number; data?: { posts: NewsPost[] } };

    if (json.retcode !== 0 || !Array.isArray(json.data?.posts)) return;
    const unique = new Map<string, NewsPost>();

    for (const item of json.data.posts) {
      const p = item?.post;

      if (p && Number(p.game_id) === gid && typeof p.subject === 'string' && /^\d{1,18}$/.test(p.post_id)) {
        unique.set(p.post_id, { ...item, post: { ...p, subject: newsText(p.subject).slice(0, 100) } });
      }
    }

    return [...unique.values()].slice(0, 10);
  } catch {
    // 上游暂时不可用，区别于空搜索结果。
  }
}
export async function publicArticle(gid: number, input: string) {
  const id = articleId(gid, input);

  if (!id) return;
  const result = await newsDetail(gid, { post: { post_id: id, subject: '', content: '', created_at: 0 } });

  if (Number(result.post.game_id) === gid && result.post.subject) return result;
}
