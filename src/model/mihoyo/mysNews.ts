/**
 * 米游社公告 / 资讯
 * 命令: #公告 / #资讯 / #活动 / #原神公告 / #星铁资讯
 */
import { officialArtwork, prepareIcons } from './artwork';
interface NewsImage {
  url?: string;
  width?: number;
  height?: number;
}
interface NewsPost {
  cover?: NewsImage;
  image_list?: NewsImage[];
  post: {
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

      if (json.retcode === 0 && full?.post?.post_id === id && full.post.content) return { ...item, ...full, post: { ...item.post, ...full.post } };
    }
  } catch {}

  return item;
}
export async function newsCover(item?: NewsPost) {
  if (!item) return '';
  const images = Array.isArray(item.image_list) ? item.image_list : [];
  const wide = images.find(
    i => i?.width && i.height && i.width >= 400 && i.width / i.height >= 1.35 && i.width / i.height < 3.5 && i.url && officialArtwork(i.url)
  );
  const source = [item.cover?.url, item.post.cover, wide?.url, ...(images.length ? [] : [item.post.images?.[0]])].find(u => u && officialArtwork(u));

  if (!source) return '';
  const image = { icon: source };

  await prepareIcons([image], 'banner');

  return image.icon;
}
