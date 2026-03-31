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

    const profileSummary = `
المنصة: ${profile.platform}
اسم المستخدم: @${profile.username}
الاسم: ${profile.displayName}
الوصف: ${profile.bio || "لا يوجد"}
المتابعين: ${profile.followers}
يتابع: ${profile.following}
المنشورات: ${profile.posts}
الإعجابات: ${profile.likes || 0}
التصنيف: ${profile.category || "غير محدد"}
روابط البايو: ${profile.bioLinks?.join(", ") || "لا يوجد"}
موثق: ${profile.verified ? "نعم" : "لا"}
متوسط مشاهدات الريلز: ${profile.avgReelViews || 0}
متوسط إعجابات الريلز: ${profile.avgReelLikes || 0}
متوسط تعليقات الريلز: ${profile.avgReelComments || 0}
أعلى فيديو مشاهدات: ${profile.topVideoByViews ? `${profile.topVideoByViews.caption} (${profile.topVideoByViews.views} مشاهدة)` : "غير متوفر"}
أعلى فيديو تفاعل: ${profile.topVideoByEngagement ? `${profile.topVideoByEngagement.caption} (${profile.topVideoByEngagement.engagement} تفاعل)` : "غير متوفر"}
أنواع المحتوى: ${profile.topVideoTypes?.join(", ") || "غير متوفر"}
نسبة التفاعل: ${profile.followers > 0 ? ((profile.avgReelLikes + profile.avgReelComments) / profile.followers * 100).toFixed(2) : 0}%
`;

    const systemPrompt = `أنت محلل سوشيال ميديا خبير. قم بتحليل بيانات البروفايل التالية وأعطِ تقريراً مفصلاً باللغة العربية.

التقرير يجب أن يتضمن الأقسام التالية بالضبط:

1. **📊 نظرة عامة على الحساب**: ملخص سريع عن الحساب ومكانته
2. **🎯 استراتيجية المحتوى**: ما هي الاستراتيجية التي يتبعها هذا الحساب؟ (نوع المحتوى، أسلوب النشر، الجمهور المستهدف)
3. **🔥 تحليل المحتوى الفايرال**: أي نوع محتوى يحقق أعلى تفاعل ولماذا؟ ما العناصر المشتركة في المحتوى الناجح؟
4. **📈 نقاط القوة**: ما الذي يميز هذا الحساب ويجعله ناجحاً؟
5. **⚠️ نقاط الضعف والتحسين**: ما الذي يمكن تحسينه لزيادة النمو والتفاعل؟
6. **💡 توصيات عملية**: 5 نصائح محددة وقابلة للتنفيذ لتحسين الأداء
7. **⭐ التقييم النهائي**: تقييم من 10 للحساب مع تبرير

كن دقيقاً ومحدداً في تحليلك. استخدم الأرقام والنسب الموجودة في البيانات.`;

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
              content: `حلل البروفايل التالي:\n${profileSummary}`,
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
