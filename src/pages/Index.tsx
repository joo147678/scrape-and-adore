import { useState } from "react";
import { scrapeProfile, ProfileData } from "@/lib/scrapeCreators";
import ProfileCard from "@/components/ProfileCard";
import AnalysisCard from "@/components/AnalysisCard";
import { Search, Loader2, Zap } from "lucide-react";

const Index = () => {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError("");
    setProfile(null);

    try {
      const data = await scrapeProfile(url.trim());
      setProfile(data);
    } catch (err: any) {
      setError(err.message || "حدث خطأ غير متوقع");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      {/* Grid pattern background */}
      <div className="fixed inset-0 opacity-[0.03]" style={{
        backgroundImage: `linear-gradient(hsl(var(--primary) / 0.3) 1px, transparent 1px),
                          linear-gradient(90deg, hsl(var(--primary) / 0.3) 1px, transparent 1px)`,
        backgroundSize: '60px 60px',
      }} />

      <div className="relative z-10 container max-w-3xl mx-auto px-4 py-16">
        {/* Hero */}
        <div className="text-center mb-12 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-mono uppercase tracking-widest mb-4">
            <Zap className="h-3 w-3" />
            محلل البروفايلات
          </div>
          <h1 className="text-4xl md:text-5xl font-bold gradient-text leading-tight">
            حلل أي بروفايل
          </h1>
          <p className="text-muted-foreground max-w-md mx-auto">
            الصق رابط بروفايل انستجرام أو تيكتوك واحصل على كل البيانات فوراً
          </p>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSubmit} className="mb-10">
          <div className="flex gap-3 items-center bg-card border border-border rounded-xl p-2 glow-border transition-all focus-within:animate-pulse-glow">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.tiktok.com/@username أو https://www.instagram.com/username"
              className="flex-1 bg-transparent border-none outline-none px-4 py-3 text-foreground placeholder:text-muted-foreground text-sm font-mono"
              dir="ltr"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
              {loading ? "جاري التحليل..." : "حلل"}
            </button>
          </div>
        </form>

        {/* Error */}
        {error && (
          <div className="mb-8 p-4 bg-destructive/10 border border-destructive/30 rounded-xl text-destructive text-sm text-center animate-in fade-in">
            {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="text-center py-16 space-y-4 animate-in fade-in">
            <div className="w-16 h-16 mx-auto rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
            <p className="text-muted-foreground text-sm">جاري سحب كل بيانات وفيديوهات البروفايل...</p>
          </div>
        )}

        {/* Profile Result */}
        {profile && (
          <>
            <ProfileCard profile={profile} />
            <div className="mt-6">
              <AnalysisCard profile={profile} />
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Index;
