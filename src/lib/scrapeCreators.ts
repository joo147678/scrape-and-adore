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

function normalizeTikTok(data: any, handle: string): ProfileData {
  const user = data.user || data;
  const stats = data.stats || {};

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
  };
}

function normalizeInstagram(data: any, handle: string): ProfileData {
  const user = data.user || data;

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

  const data = await response.json();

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
