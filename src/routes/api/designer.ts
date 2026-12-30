/* eslint-disable prettier/prettier */
import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { getAIProviderConfig, aiProviderErrorCode } from "@/lib/ai-provider.server";
import { z } from "zod";

async function authenticate(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "");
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
          ? "أنت XOVA Designer، مدير فني ومصمم بصري محترف. أنشئ تصورًا تصميميًا عمليًا ومحددًا بناءً على موجز المستخدم فقط. لا تدّع أنك أنشأت ملف صورة أو شعارًا فعليًا. نظّم الناتج بعناوين: الفكرة الإبداعية، لوحة الألوان (أسماء وأكواد HEX مع سبب الاختيار)، الخطوط المقترحة، التكوين والعناصر، تفاصيل التنفيذ، وما يجب تجنبه. اجعل الاقتراحات متسقة مع نوع التصميم والجمهور، ولا تخترع حقائق عن العلامة."
          : "You are XOVA Designer, a professional art director and visual designer. Create a practical, specific design concept based only on the user's brief. Do not claim to have created an actual image or logo file. Structure the output with: Creative direction, color palette (names and HEX codes with rationale), typography, composition and elements, implementation details, and what to avoid. Match the design type and audience; never invent facts about the brand.";
        const prompt = [
          (ar ? "نوع التصميم: " : "Design type: ") + labels[language].kind[kind],
          (ar ? "الأسلوب: " : "Visual style: ") + labels[language].style[style],
          (ar ? "موجز العميل: " : "Client brief: ") + brief,
          ar ? "كن محددًا وقابلًا للتنفيذ، وقدّم أكواد ألوان دقيقة." : "Be specific and actionable, and provide precise color codes.",
        ].join("\n\n");
        const imagePromptInstruction = ar
          ? "بعد التصور، أضف قسمًا أخيرًا بعنوان IMAGE_PROMPT ثم اكتب وصفًا إنجليزيًا واحدًا جاهزًا لتوليد صورة مرجعية، دون كتابة نصوص داخل الصورة."
          : "After the concept, add a final section titled IMAGE_PROMPT followed by one English prompt ready for generating a visual reference, with no text inside the image.";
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
          const marker = /(?:^|\\n)\\s*IMAGE_PROMPT\\s*:?\\s*/i;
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
