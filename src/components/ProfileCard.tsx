import { ProfileData, formatNumber } from "@/lib/scrapeCreators";
import { BadgeCheck, Heart, Users, UserPlus, Video, Image } from "lucide-react";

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
        {profile.bio && (
          <p className="mt-4 text-sm text-secondary-foreground leading-relaxed border-t border-border pt-4">
            {profile.bio}
          </p>
        )}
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

      {/* Raw Data */}
      <details className="bg-card border border-border rounded-xl overflow-hidden">
        <summary className="px-5 py-3 cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
          عرض البيانات الخام (JSON)
        </summary>
        <pre className="p-5 text-xs text-secondary-foreground font-mono overflow-auto max-h-96 border-t border-border bg-muted/30" dir="ltr">
          {JSON.stringify(profile.raw, null, 2)}
        </pre>
      </details>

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
