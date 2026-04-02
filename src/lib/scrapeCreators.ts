const API_BASE = "https://api.scrapecreators.com";
const API_KEY = "exyopN9jRqVrRm3EL390PpZV3422";

export type Platform = "tiktok" | "instagram";

export interface VideoItem {
  caption: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  url: string;
  type: string;
  createdAt: number;
}

export interface ProfileData {
  platform: Platform;
  handle: string;
  raw: any;
  username: string;
  displayName: string;
  avatar: string;
  bio: string;
  followers: number;
  following: number;
  posts: number;
  likes: number;
  verified: boolean;
  profileUrl: string;
  category: string;
  bioLinks: string[];
  avgReelViews: number;
  avgReelLikes: number;
  avgReelComments: number;
  topVideoByViews: { caption: string; views: number; url: string } | null;
  topVideoByEngagement: { caption: string; engagement: number; url: string } | null;
  topVideoTypes: string[];
  allVideos: VideoItem[];
  totalVideosFetched: number;
}

function parsePlatformAndHandle(input: string): { platform: Platform; handle: string } {
  const cleaned = input.trim().replace(/\/+$/, "");

  if (cleaned.includes("tiktok.com")) {
    const match = cleaned.match(/tiktok\.com\/@?([^/?&#]+)/);
    if (match) return { platform: "tiktok", handle: match[1] };
  }

  if (cleaned.includes("instagram.com")) {
    const match = cleaned.match(/instagram\.com\/([^/?&#]+)/);
    if (match) return { platform: "instagram", handle: match[1] };
  }

  throw new Error("يرجى إدخال رابط بروفايل انستجرام أو تيكتوك صالح");
}

async function fetchWithKey(url: string) {
  const response = await fetch(url, { headers: { "x-api-key": API_KEY } });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(`فشل في جلب البيانات: ${response.status} - ${err}`);
  }
  return response.json();
}

// Fetch ALL TikTok videos with cursor pagination
async function fetchAllTikTokVideos(handle: string): Promise<VideoItem[]> {
  const allVideos: VideoItem[] = [];
  let cursor: string | null = null;
  let hasMore = true;
  const MAX_PAGES = 5; // Faster loading
  let page = 0;

  while (hasMore && page < MAX_PAGES) {
    const url = cursor
      ? `${API_BASE}/v3/tiktok/profile/videos?handle=${encodeURIComponent(handle)}&cursor=${encodeURIComponent(cursor)}`
      : `${API_BASE}/v3/tiktok/profile/videos?handle=${encodeURIComponent(handle)}`;

    try {
      const json = await fetchWithKey(url);
      const data = json.data || json;
      const videos = data.aweme_list || data.itemList || [];

      for (const v of videos) {
        const stats = v.statistics || v.stats || {};
        allVideos.push({
          caption: v.desc || v.title || "",
          views: stats.play_count || stats.playCount || v.play_count || 0,
          likes: stats.digg_count || stats.diggCount || v.digg_count || 0,
          comments: stats.comment_count || stats.commentCount || v.comment_count || 0,
          shares: stats.share_count || stats.shareCount || v.share_count || 0,
          url: `https://www.tiktok.com/@${handle}/video/${v.aweme_id || v.id || ""}`,
          type: "فيديو",
          createdAt: v.create_time || 0,
        });
      }

      cursor = data.cursor || data.nextCursor || null;
      hasMore = (data.has_more === true || data.hasMore === true) && cursor !== null && videos.length > 0;
      page++;
    } catch (e) {
      console.error("Error fetching TikTok videos page:", page, e);
      break;
    }
  }

  return allVideos;
}

// Fetch ALL Instagram posts with pagination
async function fetchAllInstagramPosts(handle: string): Promise<VideoItem[]> {
  const allVideos: VideoItem[] = [];
  let maxId: string | null = null;
  let hasMore = true;
  const MAX_PAGES = 20;
  let page = 0;

  while (hasMore && page < MAX_PAGES) {
    const url = maxId
      ? `${API_BASE}/v2/instagram/user/posts?handle=${encodeURIComponent(handle)}&max_id=${encodeURIComponent(maxId)}`
      : `${API_BASE}/v2/instagram/user/posts?handle=${encodeURIComponent(handle)}`;

    try {
      const json = await fetchWithKey(url);
      const data = json.data || json;
      const items = data.items || [];

      for (const item of items) {
        const mediaType = item.media_type;
        const typeLabel = mediaType === 2 ? "فيديو" : mediaType === 1 ? "صورة" : mediaType === 8 ? "كاروسيل" : "أخرى";
        
        allVideos.push({
          caption: item.caption?.text || "",
          views: item.play_count || item.ig_play_count || item.view_count || 0,
          likes: item.like_count || 0,
          comments: item.comment_count || 0,
          shares: item.share_count || item.reshare_count || 0,
          url: item.url || `https://www.instagram.com/p/${item.code || item.shortcode || ""}/`,
          type: typeLabel,
          createdAt: item.taken_at || 0,
        });
      }

      maxId = data.next_max_id || null;
      hasMore = (data.more_available === true) && maxId !== null && items.length > 0;
      page++;
    } catch (e) {
      console.error("Error fetching IG posts page:", page, e);
      break;
    }
  }

  // Also fetch reels separately
  await fetchAllInstagramReels(handle, allVideos);

  return allVideos;
}

// Fetch ALL Instagram reels
async function fetchAllInstagramReels(handle: string, allVideos: VideoItem[]): Promise<void> {
  let maxId: string | null = null;
  let hasMore = true;
  const MAX_PAGES = 20;
  let page = 0;
  const existingUrls = new Set(allVideos.map(v => v.url));

  while (hasMore && page < MAX_PAGES) {
    const url = maxId
      ? `${API_BASE}/v1/instagram/user/reels?handle=${encodeURIComponent(handle)}&max_id=${encodeURIComponent(maxId)}`
      : `${API_BASE}/v1/instagram/user/reels?handle=${encodeURIComponent(handle)}`;

    try {
      const json = await fetchWithKey(url);
      const data = json.data || json;
      const items = data.items || [];

      for (const wrapper of items) {
        const item = wrapper.media || wrapper;
        const reelUrl = item.url || `https://www.instagram.com/reel/${item.code || ""}/`;
        
        // Skip duplicates
        if (existingUrls.has(reelUrl)) continue;
        existingUrls.add(reelUrl);

        allVideos.push({
          caption: item.caption?.text || "",
          views: item.play_count || item.ig_play_count || 0,
          likes: item.like_count || 0,
          comments: item.comment_count || 0,
          shares: item.share_count || item.reshare_count || 0,
          url: reelUrl,
          type: "ريلز",
          createdAt: item.taken_at || 0,
        });
      }

      const pagingInfo = data.paging_info || {};
      maxId = pagingInfo.max_id || null;
      hasMore = (pagingInfo.more_available === true) && maxId !== null && items.length > 0;
      page++;
    } catch (e) {
      console.error("Error fetching IG reels page:", page, e);
      break;
    }
  }
}

function computeVideoStats(videos: VideoItem[]) {
  if (videos.length === 0) {
    return { avgReelViews: 0, avgReelLikes: 0, avgReelComments: 0, topVideoByViews: null, topVideoByEngagement: null, topVideoTypes: [] };
  }

  let totalViews = 0, totalLikes = 0, totalComments = 0;
  let maxViews = { caption: "", views: 0, url: "" };
  let maxEngagement = { caption: "", engagement: 0, url: "" };
  const typeCounts: Record<string, number> = {};

  for (const v of videos) {
    totalViews += v.views;
    totalLikes += v.likes;
    totalComments += v.comments;

    const engagement = v.likes + v.comments;
    if (v.views > maxViews.views) maxViews = { caption: v.caption.slice(0, 80), views: v.views, url: v.url };
    if (engagement > maxEngagement.engagement) maxEngagement = { caption: v.caption.slice(0, 80), engagement, url: v.url };

    typeCounts[v.type] = (typeCounts[v.type] || 0) + 1;
  }

  const count = videos.length;
  const topVideoTypes = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} (${v})`);

  return {
    avgReelViews: Math.round(totalViews / count),
    avgReelLikes: Math.round(totalLikes / count),
    avgReelComments: Math.round(totalComments / count),
    topVideoByViews: maxViews.views > 0 ? maxViews : null,
    topVideoByEngagement: maxEngagement.engagement > 0 ? maxEngagement : null,
    topVideoTypes,
  };
}

function normalizeTikTok(data: any, handle: string, allVideos: VideoItem[]): ProfileData {
  const user = data.user || data;
  const stats = data.stats || {};
  const videoStats = computeVideoStats(allVideos);

  return {
    platform: "tiktok",
    handle,
    raw: data,
    username: user.uniqueId || handle,
    displayName: user.nickname || handle,
    avatar: user.avatarLarger || user.avatarMedium || "",
    bio: user.signature || "",
    followers: stats.followerCount || 0,
    following: stats.followingCount || 0,
    posts: stats.videoCount || 0,
    likes: stats.heartCount || stats.heart || 0,
    verified: user.verified || false,
    profileUrl: `https://www.tiktok.com/@${user.uniqueId || handle}`,
    category: user.category || "",
    bioLinks: user.bioLink?.link ? [user.bioLink.link] : [],
    ...videoStats,
    allVideos,
    totalVideosFetched: allVideos.length,
  };
}

function normalizeInstagram(data: any, handle: string, allVideos: VideoItem[]): ProfileData {
  const user = data.user || data;
  const videoStats = computeVideoStats(allVideos);

  const bioLinks: string[] = [];
  if (user.bio_links) bioLinks.push(...user.bio_links.map((l: any) => l.url || l));
  else if (user.external_url) bioLinks.push(user.external_url);
  else if (user.externalUrl) bioLinks.push(user.externalUrl);

  return {
    platform: "instagram",
    handle,
    raw: data,
    username: user.username || handle,
    displayName: user.full_name || user.fullName || handle,
    avatar: user.profile_pic_url_hd || user.profile_pic_url || user.profilePicUrlHd || user.profilePicUrl || "",
    bio: user.biography || user.bio || "",
    followers: user.edge_followed_by?.count || user.followerCount || user.followers || 0,
    following: user.edge_follow?.count || user.followingCount || user.following || 0,
    posts: user.edge_owner_to_timeline_media?.count || user.mediaCount || user.posts || 0,
    likes: 0,
    verified: user.is_verified || user.isVerified || false,
    profileUrl: `https://www.instagram.com/${user.username || handle}/`,
    category: user.category_name || user.category || "",
    bioLinks,
    ...videoStats,
    allVideos,
    totalVideosFetched: allVideos.length,
  };
}

export async function scrapeProfile(input: string): Promise<ProfileData> {
  const { platform, handle } = parsePlatformAndHandle(input);

  // Fetch profile and all videos in parallel
  const profileEndpoint = platform === "tiktok"
    ? `${API_BASE}/v1/tiktok/profile?handle=${encodeURIComponent(handle)}`
    : `${API_BASE}/v1/instagram/profile?handle=${encodeURIComponent(handle)}`;

  const [profileJson, allVideos] = await Promise.all([
    fetchWithKey(profileEndpoint),
    platform === "tiktok" ? fetchAllTikTokVideos(handle) : fetchAllInstagramPosts(handle),
  ]);

  const data = profileJson.data || profileJson;

  if (platform === "tiktok") {
    return normalizeTikTok(data, handle, allVideos);
  } else {
    return normalizeInstagram(data, handle, allVideos);
  }
}

export function formatNumber(num: number): string {
  if (num >= 1_000_000_000) return (num / 1_000_000_000).toFixed(1) + "B";
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + "M";
  if (num >= 1_000) return (num / 1_000).toFixed(1) + "K";
  return num.toString();
}
