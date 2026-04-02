import { ProfileData, formatNumber } from "@/lib/scrapeCreators";
import { BadgeCheck, Heart, Users, UserPlus, Video, Image, Link, Eye, MessageCircle, Tag, Play, TrendingUp } from "lucide-react";

interface ProfileCardProps {
  profile: ProfileData;
}

const StatItem = ({ icon: Icon, label, value }: { icon: any; label: string; value: string }) => (
  <div className="stat-card flex flex-col items-center gap-2 text-center">
    <Icon className="h-5 w-5 text-primary" />
    <span className="text-2xl font-bold text-foreground font-mono">{value}</span>
    <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
  </div>
);

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between items-start py-3 border-b border-border last:border-0">
    <span className="text-sm text-muted-foreground">{label}</span>
    <span className="text-sm text-foreground font-medium text-left max-w-[60%] break-words" dir="ltr">{value || "—"}</span>
  </div>
);

const ProfileCard = ({ profile }: ProfileCardProps) => {
  const platformColor = profile.platform === "tiktok" ? "text-primary" : "text-accent";
  const platformLabel = profile.platform === "tiktok" ? "TikTok" : "Instagram";

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header Card */}
      <div className="bg-card border border-border rounded-xl p-6 glow-border">
        <div className="flex items-center gap-5">
          {profile.avatar ? (
            <img
              src={profile.avatar}
              alt={profile.displayName}
              className="w-20 h-20 rounded-full border-2 border-primary/30 object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center">
              <Users className="h-8 w-8 text-muted-foreground" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-foreground truncate">{profile.displayName}</h2>
              {profile.verified && <BadgeCheck className="h-5 w-5 text-primary flex-shrink-0" />}
            </div>
            <p className="text-sm text-muted-foreground font-mono">@{profile.username}</p>
            <span className={`inline-block mt-1 text-xs font-semibold uppercase tracking-widest ${platformColor}`}>
              {platformLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatItem icon={Users} label="متابعين" value={formatNumber(profile.followers)} />
        <StatItem icon={UserPlus} label="يتابع" value={formatNumber(profile.following)} />
        <StatItem
          icon={profile.platform === "tiktok" ? Video : Image}
          label={profile.platform === "tiktok" ? "فيديوهات" : "منشورات"}
          value={formatNumber(profile.posts)}
        />
        {profile.platform === "tiktok" && (
          <StatItem icon={Heart} label="إعجابات" value={formatNumber(profile.likes)} />
        )}
      </div>

      {/* Total Videos Fetched */}
      {profile.totalVideosFetched > 0 && (
        <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 text-center">
          <p className="text-sm text-primary font-semibold">
            📹 تم جلب وتحليل {profile.totalVideosFetched} فيديو/منشور من الاكونت بالكامل
          </p>
        </div>
      )}

      {/* Basic Info */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold text-primary uppercase tracking-wider mb-3 flex items-center gap-2">
          <Tag className="h-4 w-4" />
          معلومات البروفايل
        </h3>
        <InfoRow label="اسم المستخدم" value={`@${profile.username}`} />
        <InfoRow label="الاسم الكامل" value={profile.displayName} />
        <InfoRow label="الوصف (Bio)" value={profile.bio} />
        <InfoRow label="التصنيف" value={profile.category} />
      </div>

      {/* Bio Links */}
      {profile.bioLinks.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold text-primary uppercase tracking-wider mb-3 flex items-center gap-2">
            <Link className="h-4 w-4" />
            روابط البايو
          </h3>
          <div className="space-y-2">
            {profile.bioLinks.map((link, i) => (
              <a
                key={i}
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-sm text-accent hover:underline font-mono truncate"
                dir="ltr"
              >
                {link}
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Reel Performance */}
      {(profile.avgReelViews > 0 || profile.avgReelLikes > 0) && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold text-primary uppercase tracking-wider mb-3 flex items-center gap-2">
            <Play className="h-4 w-4" />
            متوسط أداء الفيديوهات
          </h3>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center p-3 bg-muted/30 rounded-lg">
              <Eye className="h-4 w-4 text-primary mx-auto mb-1" />
              <p className="text-lg font-bold font-mono text-foreground">{formatNumber(profile.avgReelViews)}</p>
              <p className="text-xs text-muted-foreground">مشاهدات</p>
            </div>
            <div className="text-center p-3 bg-muted/30 rounded-lg">
              <Heart className="h-4 w-4 text-primary mx-auto mb-1" />
              <p className="text-lg font-bold font-mono text-foreground">{formatNumber(profile.avgReelLikes)}</p>
              <p className="text-xs text-muted-foreground">إعجابات</p>
            </div>
            <div className="text-center p-3 bg-muted/30 rounded-lg">
              <MessageCircle className="h-4 w-4 text-primary mx-auto mb-1" />
              <p className="text-lg font-bold font-mono text-foreground">{formatNumber(profile.avgReelComments)}</p>
              <p className="text-xs text-muted-foreground">تعليقات</p>
            </div>
          </div>
        </div>
      )}

      {/* Top Videos */}
      {(profile.topVideoByViews || profile.topVideoByEngagement) && (
        <div className="bg-card border border-border rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-semibold text-primary uppercase tracking-wider flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            أعلى الفيديوهات أداءً
          </h3>
          {profile.topVideoByViews && (
            <div className="p-3 bg-muted/30 rounded-lg">
              <p className="text-xs text-muted-foreground mb-1">🏆 أكثر مشاهدات</p>
              <p className="text-sm text-foreground mb-1">{profile.topVideoByViews.caption || "بدون وصف"}</p>
              <p className="text-xs font-mono text-primary">{formatNumber(profile.topVideoByViews.views)} مشاهدة</p>
              {profile.topVideoByViews.url && (
                <a href={profile.topVideoByViews.url} target="_blank" rel="noopener noreferrer" className="text-xs text-accent hover:underline mt-1 block" dir="ltr">
                  مشاهدة الفيديو ←
                </a>
              )}
            </div>
          )}
          {profile.topVideoByEngagement && (
            <div className="p-3 bg-muted/30 rounded-lg">
              <p className="text-xs text-muted-foreground mb-1">🔥 أعلى تفاعل</p>
              <p className="text-sm text-foreground mb-1">{profile.topVideoByEngagement.caption || "بدون وصف"}</p>
              <p className="text-xs font-mono text-primary">{formatNumber(profile.topVideoByEngagement.engagement)} تفاعل</p>
              {profile.topVideoByEngagement.url && (
                <a href={profile.topVideoByEngagement.url} target="_blank" rel="noopener noreferrer" className="text-xs text-accent hover:underline mt-1 block" dir="ltr">
                  مشاهدة الفيديو ←
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {/* Video Types */}
      {profile.topVideoTypes.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-5">
          <h3 className="text-sm font-semibold text-primary uppercase tracking-wider mb-3 flex items-center gap-2">
            <Video className="h-4 w-4" />
            نوعية المحتوى
          </h3>
          <div className="flex flex-wrap gap-2">
            {profile.topVideoTypes.map((type, i) => (
              <span key={i} className="px-3 py-1 bg-primary/10 border border-primary/20 rounded-full text-xs font-medium text-primary">
                {type}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Profile Link */}
      <a
        href={profile.profileUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="block text-center text-sm text-primary hover:underline font-mono"
        dir="ltr"
      >
        {profile.profileUrl}
      </a>
    </div>
  );
};

export default ProfileCard;
