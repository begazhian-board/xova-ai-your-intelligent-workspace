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
  task: z.string().trim().min(3).max(3000),
  dataText: z.string().trim().min(1).max(60000),
  fileName: z.string().max(180).optional().default(""),
  language: z.enum(["ar", "en"]).default("ar"),
});

export const Route = createFileRoute("/api/analyst")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const user = await authenticate(request);
        if (!user) return Response.json({ error: "err.auth" }, { status: 401 });
        const parsed = schema.safeParse(await readJsonObject(request, 512_000).catch(() => null));
        if (!parsed.success) return Response.json({ error: "err.analystRequest" }, { status: 400 });
        const config = getAIProviderConfig("chat");
        if (!config) return Response.json({ error: "err.aiConfig" }, { status: 503 });

        const { task, dataText, fileName, language } = parsed.data;
        const arabic = language === "ar";
        const system = arabic
          ? "أنت XOVA Analyst، محلل بيانات محترف. حلل البيانات المرفقة فقط، وميّز بوضوح بين الحقائق والاستنتاجات. لا تخترع أرقامًا أو صفوفًا أو علاقات سببية. اذكر حدود البيانات والقيم الناقصة أو غير الواضحة. أخرج تقريرًا منظمًا بعناوين: ملخص تنفيذي، ملاحظات أساسية، أنماط واتجاهات، مشكلات وجودة البيانات، توصيات. استخدم الأرقام الفعلية عند توفرها، ولا تدّع إجراء اختبارات إحصائية لم تنفذها."
          : "You are XOVA Analyst, a professional data analyst. Analyze only the supplied data and clearly distinguish facts from interpretations. Never invent numbers, rows, or causal relationships. State data limitations and missing or unclear values. Produce a structured report with: Executive summary, Key findings, Patterns and trends, Data quality and limitations, Recommendations. Use actual values where available and never claim statistical tests you did not perform.";
        const prompt = [
          (arabic ? "مهمة التحليل: " : "Analysis task: ") + task,
          fileName ? (arabic ? "اسم الملف: " : "File name: ") + fileName : "",
          arabic ? "البيانات (قد تكون مقتطفًا من ملف أكبر):" : "Data (may be an excerpt from a larger file):",
          dataText,
          arabic ? "حلل ما هو موجود فقط، وإذا كانت البيانات غير كافية فقل ذلك بوضوح." : "Analyze only what is present; if the data is insufficient, say so clearly.",
        ].filter(Boolean).join("\n\n");

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 110000);
        try {
          const response = await fetch(config.endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: "Bearer " + config.apiKey },
            body: JSON.stringify({
              model: config.model,
              temperature: 0.2,
              max_tokens: 1800,
              ...(config.endpoint.includes("api.cloudflare.com") ? { reasoning_effort: "low", options: { rejectIfBusy: true } } : {}),
              messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
            }),
            signal: controller.signal,
          });
          if (!response.ok) {
            const detail = (await response.text()).slice(0, 800);
            console.error("Analyst provider error", response.status);
            return Response.json({ error: aiProviderErrorCode(response.status, detail) }, { status: 502 });
          }
          const result = await response.json() as { choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }> };
          const raw = result.choices?.[0]?.message?.content;
          const output = typeof raw === "string" ? raw : Array.isArray(raw) ? raw.map((part) => part.text ?? "").join("") : "";
          if (!output.trim()) return Response.json({ error: "err.analystEmpty" }, { status: 502 });
          return Response.json({ output, fileName, createdAt: new Date().toISOString() });
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError") return Response.json({ error: "err.analystTimeout" }, { status: 504 });
          console.error("Analyst generation failed");
          return Response.json({ error: "err.analystFailed" }, { status: 502 });
        } finally {
          clearTimeout(timeout);
        }
      },
    },
  },
});
