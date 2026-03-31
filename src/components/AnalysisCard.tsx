import { Brain, Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import { ProfileData } from "@/lib/scrapeCreators";
import { supabase } from "@/integrations/supabase/client";

interface AnalysisCardProps {
  profile: ProfileData;
}

const AnalysisCard = ({ profile }: AnalysisCardProps) => {
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const runAnalysis = async () => {
    setLoading(true);
    setError("");
    try {
      const { data, error: fnError } = await supabase.functions.invoke("analyze-profile", {
        body: { profile },
      });

      if (fnError) throw new Error(fnError.message);
      if (data?.error) throw new Error(data.error);

      setAnalysis(data.analysis);
    } catch (err: any) {
      setError(err.message || "فشل التحليل");
    } finally {
      setLoading(false);
    }
  };

  if (!analysis && !loading && !error) {
    return (
      <div className="w-full max-w-2xl mx-auto">
        <button
          onClick={runAnalysis}
          className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-gradient-to-r from-primary/20 to-accent/20 border border-primary/30 rounded-xl text-foreground font-semibold hover:from-primary/30 hover:to-accent/30 transition-all duration-300 glow-border"
        >
          <Brain className="h-5 w-5 text-primary" />
          <span>🧠 حلل الاستراتيجية والمحتوى بالذكاء الاصطناعي</span>
          <Sparkles className="h-4 w-4 text-accent" />
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="w-full max-w-2xl mx-auto bg-card border border-border rounded-xl p-8 text-center space-y-4 animate-in fade-in">
        <div className="relative w-16 h-16 mx-auto">
          <div className="absolute inset-0 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
          <Brain className="absolute inset-0 m-auto h-6 w-6 text-primary" />
        </div>
        <p className="text-muted-foreground text-sm">🧠 جاري تحليل الاستراتيجية بالذكاء الاصطناعي...</p>
        <p className="text-xs text-muted-foreground/60">ممكن ياخد كام ثانية</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full max-w-2xl mx-auto space-y-3">
        <div className="p-4 bg-destructive/10 border border-destructive/30 rounded-xl text-destructive text-sm text-center">
          {error}
        </div>
        <button
          onClick={runAnalysis}
          className="w-full px-4 py-2 bg-card border border-border rounded-lg text-sm text-foreground hover:bg-secondary transition-colors"
        >
          حاول تاني
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto bg-card border border-border rounded-xl p-6 space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-2 pb-3 border-b border-border">
        <Brain className="h-5 w-5 text-primary" />
        <h3 className="text-sm font-semibold text-primary uppercase tracking-wider">
          تحليل الذكاء الاصطناعي
        </h3>
        <Sparkles className="h-4 w-4 text-accent" />
      </div>
      <div className="prose prose-invert prose-sm max-w-none text-foreground leading-relaxed" dir="rtl">
        {analysis?.split("\n").map((line, i) => {
          if (!line.trim()) return <br key={i} />;
          
          // Bold headers with **
          const formatted = line.replace(
            /\*\*(.*?)\*\*/g,
            '<strong class="text-primary">$1</strong>'
          );
          
          return (
            <p
              key={i}
              className="mb-1"
              dangerouslySetInnerHTML={{ __html: formatted }}
            />
          );
        })}
      </div>
    </div>
  );
};

export default AnalysisCard;
