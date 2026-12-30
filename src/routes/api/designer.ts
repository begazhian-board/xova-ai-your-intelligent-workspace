/* eslint-disable prettier/prettier */
import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { getAIProviderConfig, aiProviderErrorCode } from "@/lib/ai-provider.server";
import { z } from "zod";

async function authenticate(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return null;
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.getUser(token);
  return error || !data.user ? null : data.user;
}

const schema = z.object({
  brief: z.string().trim().min(5).max(5000),
  kind: z.enum(["brand", "website", "app", "campaign", "social"]),
  style: z.enum(["modern", "luxury", "playful", "corporate", "bold"]),
  language: z.enum(["ar", "en"]).default("ar"),
});

const labels = {
  ar: { kind: { brand: "هوية بصرية وشعار", website: "واجهة موقع ويب", app: "واجهة تطبيق", campaign: "حملة إعلانية", social: "منشورات سوشيال ميديا" }, style: { modern: "عصري وبسيط", luxury: "فاخر وأنيق", playful: "مرح وحيوي", corporate: "احترافي ورسمي", bold: "جريء ولافت" } },
  en: { kind: { brand: "Brand identity and logo", website: "Website interface", app: "App interface", campaign: "Advertising campaign", social: "Social media visuals" }, style: { modern: "Modern and minimal", luxury: "Luxury and elegant", playful: "Playful and vibrant", corporate: "Corporate and professional", bold: "Bold and expressive" } },
};

export const Route = createFileRoute("/api/designer")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const user = await authenticate(request);
        if (!user) return Response.json({ error: "err.auth" }, { status: 401 });
        const parsed = schema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "err.designerRequest" }, { status: 400 });
        const config = getAIProviderConfig("chat");
        if (!config) return Response.json({ error: "err.aiConfig" }, { status: 503 });
        const { brief, kind, style, language } = parsed.data;
        const ar = language === "ar";
        const system = ar
          ? "أنت XOVA Designer، مدير فني ومصمم بصري خبير. مهمتك تحويل طلب المستخدم إلى تصميم واضح وجذاب وقابل للتنفيذ، وليس كتابة مقال نظري. افهم الهدف والجمهور والمنصة والمقاس من الطلب. اكتب بإيجاز وبشكل عملي، وتجنب الجداول الطويلة والمصطلحات الاستعراضية والحشو. لا تفرض ألوان نيون أو توهجات أو شبكات عصبية أو مؤثرات تقنية إلا إذا طلبها المستخدم وكانت مناسبة فعلًا. التزم بالهوية والألوان والخطوط التي يحددها المستخدم، ولا تغيّرها من عندك. لا تخترع سنة أو تاريخًا أو اسم حساب أو شعارًا فرعيًا أو أي نص غير مذكور؛ إذا كانت معلومة ناقصة فاحذفها أو اكتب [يُضاف لاحقًا] بدل اختلاقها. ميّز بوضوح بين النصوص التي ستظهر داخل التصميم وملاحظات التنفيذ. لا تدّع أنك أنشأت ملف صورة فعليًا. نظّم الناتج في أقسام قصيرة: الفكرة، النص الظاهر حرفيًا، الألوان والخطوط، التكوين، ثم IMAGE_PROMPT."
          : "You are XOVA Designer, an expert art director and visual designer. Turn the user request into a clear, attractive, production-ready design direction, not a theoretical essay. Infer the goal, audience, platform and dimensions from the brief. Be concise and practical; avoid long tables, jargon and filler. Do not force neon colors, glow, neural meshes or tech effects unless explicitly requested and genuinely suitable. Follow the exact brand identity, colors and typography supplied by the user. Never invent a year, date, social handle, tagline, logo detail or any other copy; omit missing details or mark [add later]. Clearly distinguish exact on-design copy from production notes. Do not claim to have created an actual image file. Use short sections: Direction, exact visible copy, colors and type, composition, then IMAGE_PROMPT.";
        const prompt = [
          (ar ? "نوع التصميم: " : "Design type: ") + labels[language].kind[kind],
          (ar ? "الأسلوب: " : "Visual style: ") + labels[language].style[style],
          (ar ? "موجز العميل: " : "Client brief: ") + brief,
          ar ? "كن محددًا وقابلًا للتنفيذ، وقدّم أكواد ألوان دقيقة." : "Be specific and actionable, and provide precise color codes.",
        ].join("\n\n");
        const imagePromptInstruction = ar
          ? "بعد التصور، أضف قسمًا أخيرًا بعنوان IMAGE_PROMPT. اكتب وصفًا إنجليزيًا واحدًا دقيقًا للصورة المطلوبة، يلتزم بالمقاس والتكوين والألوان والأسلوب. إذا حدّد المستخدم نصوصًا لتظهر في التصميم، اذكرها حرفيًا بين علامتي اقتباس واطلب كتابتها كما هي دون إضافة أي نص آخر. لا تضف تاريخًا أو سنة أو حسابًا اجتماعيًا من عندك. اجعل التصميم متوازنًا ونظيفًا، ولا تضف مؤثرات أو عناصر لم يطلبها المستخدم."
          : "After the concept, add a final section titled IMAGE_PROMPT with one precise English image-generation prompt matching the requested dimensions, composition, colors and style. If the user specified copy to appear in the design, quote it exactly and instruct the image model to render only that copy without additions. Never invent dates, years or social handles. Keep the composition balanced and clean; do not add effects or elements the user did not request.";
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 65000);
        try {
          const response = await fetch(config.endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: "Bearer " + config.apiKey },
            body: JSON.stringify({
              model: config.model, temperature: 0.55, max_tokens: 2200,
              ...(config.endpoint.includes("api.cloudflare.com") ? { reasoning_effort: "low", options: { rejectIfBusy: true } } : {}),
              messages: [{ role: "system", content: system }, { role: "user", content: prompt + "\n\n" + imagePromptInstruction }],
            }),
            signal: controller.signal,
          });
          if (!response.ok) {
            const detail = (await response.text()).slice(0, 800);
            console.error("Designer provider error", response.status, detail);
            return Response.json({ error: aiProviderErrorCode(response.status, detail) }, { status: 502 });
          }
          const result = await response.json() as { choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }> };
          const raw = result.choices?.[0]?.message?.content;
          const output = typeof raw === "string" ? raw : Array.isArray(raw) ? raw.map(part => part.text ?? "").join("") : "";
          if (!output.trim()) return Response.json({ error: "err.designerEmpty" }, { status: 502 });
          const marker = /(?:^|\n)\s*IMAGE_PROMPT\s*:?\s*/i;
          const match = marker.exec(output);
          const imagePrompt = match ? output.slice(match.index + match[0].length).trim() : "";
          const cleanOutput = match ? output.slice(0, match.index).trim() : output.trim();
          return Response.json({ output: cleanOutput, imagePrompt });
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError") return Response.json({ error: "err.designerTimeout" }, { status: 504 });
          console.error("Designer generation failed", error);
          return Response.json({ error: "err.designerFailed" }, { status: 502 });
        } finally { clearTimeout(timeout); }
      },
    },
  },
});
