import { readJsonObject } from "@/lib/api-body.server";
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
  task: z.string().trim().min(3).max(5000),
  content: z.string().max(12000).optional().default(""),
  type: z.enum(["article", "marketing", "email", "document", "rewrite"]).default("article"),
  tone: z.enum(["professional", "friendly", "persuasive", "simple"]).default("professional"),
  language: z.enum(["ar", "en"]).default("ar"),
});

const typeLabels = {
  ar: {
    article: "مقال أو تقرير",
    marketing: "محتوى تسويقي",
    email: "بريد إلكتروني",
    document: "مستند أو خطاب",
    rewrite: "إعادة صياغة وتحسين",
  },
  en: {
    article: "Article or report",
    marketing: "Marketing content",
    email: "Email",
    document: "Document or letter",
    rewrite: "Rewrite and improve",
  },
};

export const Route = createFileRoute("/api/writer")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const user = await authenticate(request);
        if (!user) return Response.json({ error: "err.auth" }, { status: 401 });
        const parsed = schema.safeParse(await readJsonObject(request, 128_000).catch(() => null));
        if (!parsed.success) return Response.json({ error: "err.writerRequest" }, { status: 400 });
        const config = getAIProviderConfig("chat");
        if (!config) return Response.json({ error: "err.aiConfig" }, { status: 503 });

        const { task, content, type, tone, language } = parsed.data;
        const arabic = language === "ar";
        const toneLabel = {
          ar: { professional: "احترافي", friendly: "ودود", persuasive: "إقناعي", simple: "بسيط وواضح" },
          en: { professional: "professional", friendly: "friendly", persuasive: "persuasive", simple: "simple and clear" },
        };
        const system = arabic
          ? "أنت XOVA Writer، كاتب ومحرر محترف. نفّذ طلب المستخدم بدقة وأنشئ نصًا أصليًا واضحًا ومنظمًا باللغة العربية. لا تخترع أسماء أو أرقامًا أو حقائق غير معطاة. حافظ على المعنى عند إعادة الصياغة. أخرج النص النهائي مباشرة دون مقدمات عن نفسك. استخدم عناوين وقوائم عند الحاجة."
          : "You are XOVA Writer, a professional writer and editor. Follow the user's brief precisely and produce original, clear, well-structured English. Never invent names, numbers, facts, or commitments. Preserve meaning when rewriting. Output the finished work directly without introducing yourself. Use headings and lists when useful.";
        const userPrompt = [
          (arabic ? "نوع العمل: " : "Content type: ") + typeLabels[language][type],
          (arabic ? "الأسلوب: " : "Tone: ") + toneLabel[language][tone],
          (arabic ? "المطلوب: " : "Task: ") + task,
          content.trim() ? (arabic ? "النص أو المعلومات المرفقة:\n" : "Source text or notes:\n") + content.trim() : "",
          arabic ? "اكتب النسخة النهائية كاملة وجاهزة للاستخدام." : "Write the complete final version, ready to use.",
        ].filter(Boolean).join("\n\n");

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 60000);
        try {
          const response = await fetch(config.endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: "Bearer " + config.apiKey },
            body: JSON.stringify({
              model: config.model,
              temperature: 0.65,
              max_tokens: 2200,
              ...(config.endpoint.includes("api.cloudflare.com") ? { reasoning_effort: "low", options: { rejectIfBusy: true } } : {}),
              messages: [{ role: "system", content: system }, { role: "user", content: userPrompt }],
            }),
            signal: controller.signal,
          });
          if (!response.ok) {
            const detail = (await response.text()).slice(0, 800);
            console.error("Writer provider error", response.status);
            return Response.json({ error: aiProviderErrorCode(response.status, detail) }, { status: 502 });
          }
          const result = await response.json() as {
            choices?: Array<{ finish_reason?: string; message?: { content?: string | Array<{ text?: string }> } }>;
          };
          const choice = result.choices?.[0];
          const raw = choice?.message?.content;
          const output = typeof raw === "string" ? raw : Array.isArray(raw) ? raw.map((part) => part.text ?? "").join("") : "";
          if (!output.trim()) return Response.json({ error: "err.writerEmpty" }, { status: 502 });
          return Response.json({ output, type, tone, language, createdAt: new Date().toISOString() });
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError") {
            return Response.json({ error: "err.writerTimeout" }, { status: 504 });
          }
          console.error("Writer generation failed");
          return Response.json({ error: "err.writerFailed" }, { status: 502 });
        } finally {
          clearTimeout(timeout);
        }
      },
    },
  },
});
