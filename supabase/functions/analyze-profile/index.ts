import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsHeaders });

  try {
    const { profile } = await req.json();
    if (!profile) {
      return new Response(JSON.stringify({ error: "Missing profile data" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // Build detailed video list for analysis (top 50 by views)
    const allVideos = profile.allVideos || [];
    const sortedByViews = [...allVideos].sort((a: any, b: any) => (b.views || 0) - (a.views || 0));
    const top50 = sortedByViews.slice(0, 50);

    const videoListText = top50.map((v: any, i: number) => 
      `${i + 1}. "${(v.caption || "").slice(0, 60)}" | نوع: ${v.type} | مشاهدات: ${v.views} | لايكات: ${v.likes} | تعليقات: ${v.comments} | مشاركات: ${v.shares || 0}`
    ).join("\n");

    // Video type breakdown
    const typeCounts: Record<string, number> = {};
    for (const v of allVideos) {
      typeCounts[v.type] = (typeCounts[v.type] || 0) + 1;
    }
    const typeBreakdown = Object.entries(typeCounts).map(([k, v]) => `${k}: ${v}`).join(", ");

    const profileSummary = `
المنصة: ${profile.platform}
اسم المستخدم: @${profile.username}
الاسم: ${profile.displayName}
الوصف: ${profile.bio || "لا يوجد"}
المتابعين: ${profile.followers}
يتابع: ${profile.following}
إجمالي المنشورات: ${profile.posts}
الإعجابات الكلية: ${profile.likes || 0}
التصنيف: ${profile.category || "غير محدد"}
روابط البايو: ${profile.bioLinks?.join(", ") || "لا يوجد"}
موثق: ${profile.verified ? "نعم" : "لا"}

=== إحصائيات من ${profile.totalVideosFetched || 0} فيديو تم جلبهم ===
متوسط المشاهدات: ${profile.avgReelViews || 0}
متوسط الإعجابات: ${profile.avgReelLikes || 0}
متوسط التعليقات: ${profile.avgReelComments || 0}
أعلى فيديو مشاهدات: ${profile.topVideoByViews ? `"${profile.topVideoByViews.caption}" (${profile.topVideoByViews.views} مشاهدة)` : "غير متوفر"}
أعلى فيديو تفاعل: ${profile.topVideoByEngagement ? `"${profile.topVideoByEngagement.caption}" (${profile.topVideoByEngagement.engagement} تفاعل)` : "غير متوفر"}
توزيع أنواع المحتوى: ${typeBreakdown || "غير متوفر"}
نسبة التفاعل: ${profile.followers > 0 ? ((profile.avgReelLikes + profile.avgReelComments) / profile.followers * 100).toFixed(2) : 0}%

=== أعلى 50 فيديو بالمشاهدات ===
${videoListText || "لا توجد بيانات فيديو"}
`;

    const systemPrompt = `أنت محلل سوشيال ميديا خبير. لديك بيانات كاملة عن حساب بما في ذلك كل الفيديوهات اللي فالاكونت مش بس اللي فال main grid.

قم بتحليل البيانات التالية وأعطِ تقريراً مفصلاً باللغة العربية.

التقرير يجب أن يتضمن الأقسام التالية:

1. **📊 نظرة عامة على الحساب**: ملخص سريع عن الحساب ومكانته - اذكر عدد الفيديوهات اللي تم تحليلها
2. **🎯 استراتيجية المحتوى**: ما هي الاستراتيجية التي يتبعها هذا الحساب؟ (نوع المحتوى، أسلوب النشر، الجمهور المستهدف، توزيع أنواع المحتوى)
3. **🔥 تحليل المحتوى الفايرال**: حلل أعلى الفيديوهات أداءً - ايه المشترك بينهم؟ ليه نجحوا؟ ايه نوع المحتوى اللي بيعمل views أكتر؟
4. **📉 تحليل المحتوى الضعيف**: ايه الفيديوهات اللي مش بتجيب views؟ ليه؟ وايه الأنماط المشتركة في المحتوى الضعيف؟
5. **📈 نقاط القوة**: ما الذي يميز هذا الحساب ويجعله ناجحاً؟
6. **⚠️ نقاط الضعف والتحسين**: ما الذي يمكن تحسينه لزيادة النمو والتفاعل؟
7. **💡 توصيات عملية**: 7 نصائح محددة وقابلة للتنفيذ لتحسين الأداء بناءً على تحليل كل الفيديوهات
8. **⭐ التقييم النهائي**: تقييم من 10 للحساب مع تبرير مفصل

كن دقيقاً ومحدداً في تحليلك. استخدم الأرقام والنسب الموجودة في البيانات. اشر لفيديوهات محددة في تحليلك.`;

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            {
              role: "user",
              content: `حلل البروفايل التالي بالكامل:\n${profileSummary}`,
            },
          ],
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "تم تجاوز الحد الأقصى للطلبات، حاول لاحقاً" }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "الرصيد غير كافي" }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const t = await response.text();
      console.error("AI error:", response.status, t);
      throw new Error("AI gateway error");
    }

    const result = await response.json();
    const analysis = result.choices?.[0]?.message?.content || "لم يتم التحليل";

    return new Response(JSON.stringify({ analysis }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("analyze error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "خطأ غير معروف" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
