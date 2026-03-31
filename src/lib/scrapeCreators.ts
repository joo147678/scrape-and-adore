const API_BASE = "https://api.scrapecreators.com";
const API_KEY = "exyopN9jRqVrRm3EL390PpZV3422";

export type Platform = "tiktok" | "instagram";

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
}

function parsePlatformAndHandle(input: string): { platform: Platform; handle: string } {
  const cleaned = input.trim().replace(/\/+$/, "");

  // TikTok URL
  if (cleaned.includes("tiktok.com")) {
    const match = cleaned.match(/tiktok\.com\/@?([^/?&#]+)/);
    if (match) return { platform: "tiktok", handle: match[1] };
  }

  // Instagram URL
  if (cleaned.includes("instagram.com")) {
    const match = cleaned.match(/instagram\.com\/([^/?&#]+)/);
    if (match) return { platform: "instagram", handle: match[1] };
  }

  // Plain handle with @ prefix
  const handle = cleaned.replace(/^@/, "");
  throw new Error("يرجى إدخال رابط بروفايل انستجرام أو تيكتوك صالح");
}

function extractReelStats(data: any) {
  const media = data?.edge_owner_to_timeline_media?.edges
    || data?.reels || data?.media || data?.videos || [];
  
  const items = Array.isArray(media) ? media.map((e: any) => e?.node || e) : [];
  
  if (items.length === 0) return { avgReelViews: 0, avgReelLikes: 0, avgReelComments: 0, topVideoByViews: null, topVideoByEngagement: null, topVideoTypes: [] };

  let totalViews = 0, totalLikes = 0, totalComments = 0;
  let maxViews = { caption: "", views: 0, url: "" };
  let maxEngagement = { caption: "", engagement: 0, url: "" };
  const typeCounts: Record<string, number> = {};

  items.forEach((item: any) => {
    const views = item.video_view_count || item.play_count || item.playCount || item.views || 0;
    const likes = item.edge_media_preview_like?.count || item.like_count || item.likeCount || item.likes || 0;
    const comments = item.edge_media_to_comment?.count || item.comment_count || item.commentCount || item.comments || 0;
    const caption = item.edge_media_to_caption?.edges?.[0]?.node?.text || item.caption?.text || item.caption || item.desc || "";
    const shortcode = item.shortcode || item.code || "";
    const url = item.url || (shortcode ? `https://www.instagram.com/reel/${shortcode}/` : "");
    const type = item.__typename || item.media_type || item.type || "unknown";

    totalViews += views;
    totalLikes += likes;
    totalComments += comments;

    const engagement = likes + comments;
    if (views > maxViews.views) maxViews = { caption: caption.slice(0, 80), views, url };
    if (engagement > maxEngagement.engagement) maxEngagement = { caption: caption.slice(0, 80), engagement, url };

    const label = type === "GraphVideo" || type === "video" || type === 2 ? "فيديو" : type === "GraphImage" || type === "image" || type === 1 ? "صورة" : type === "GraphSidecar" || type === "carousel" || type === 8 ? "كاروسيل" : "أخرى";
    typeCounts[label] = (typeCounts[label] || 0) + 1;
  });

  const count = items.length;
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

function normalizeTikTok(data: any, handle: string): ProfileData {
  const user = data.user || data;
  const stats = data.stats || {};
  const reelStats = extractReelStats(data);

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
    ...reelStats,
  };
}

function normalizeInstagram(data: any, handle: string): ProfileData {
  const user = data.user || data;
  const reelStats = extractReelStats(user);
  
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
    ...reelStats,
  };
}

export async function scrapeProfile(input: string): Promise<ProfileData> {
  const { platform, handle } = parsePlatformAndHandle(input);

  const endpoint = platform === "tiktok"
    ? `${API_BASE}/v1/tiktok/profile?handle=${encodeURIComponent(handle)}`
    : `${API_BASE}/v1/instagram/profile?handle=${encodeURIComponent(handle)}`;

  const response = await fetch(endpoint, {
    headers: {
      "x-api-key": API_KEY,
    },
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`فشل في جلب البيانات: ${response.status} - ${err}`);
  }

  const json = await response.json();
  const data = json.data || json;

  if (platform === "tiktok") {
    return normalizeTikTok(data, handle);
  } else {
    return normalizeInstagram(data, handle);
  }
}

export function formatNumber(num: number): string {
  if (num >= 1_000_000_000) return (num / 1_000_000_000).toFixed(1) + "B";
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + "M";
  if (num >= 1_000) return (num / 1_000).toFixed(1) + "K";
  return num.toString();
}
