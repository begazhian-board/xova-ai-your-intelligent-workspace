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
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ??
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return null;

  const sb = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await sb.auth.getUser(token);
  return error || !data.user ? null : data.user;
}

async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit,
  timeoutMs: number,
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

const schema = z.object({
  query: z.string().trim().min(3).max(6000),
  language: z.enum(["ar", "en"]).default("ar"),
  depth: z.enum(["basic", "advanced"]).default("advanced"),
});

export const Route = createFileRoute("/api/researcher")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const user = await authenticate(request);
        if (!user) return Response.json({ error: "err.auth" }, { status: 401 });

        const parsed = schema.safeParse(await readJsonObject(request, 64_000).catch(() => null));
        if (!parsed.success) {
          return Response.json({ error: "err.researchRequest" }, { status: 400 });
        }

        // Researcher deliberately uses its own Tavily secret, separate from chat.
        const key = process.env["TAVILY_API_KEY_2"];
        if (!key) {
          return Response.json({ error: "err.researchConfig" }, { status: 503 });
        }

        const config = getAIProviderConfig("chat");
        if (!config) return Response.json({ error: "err.aiConfig" }, { status: 503 });

        let searchResponse: Response;
        try {
          searchResponse = await fetchWithTimeout(
            "https://api.tavily.com/search",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " + key,
              },
              body: JSON.stringify({
                query: parsed.data.query,
                topic: "general",
                search_depth: parsed.data.depth,
                max_results: parsed.data.depth === "advanced" ? 10 : 8,
                include_answer: false,
                include_raw_content: false,
              }),
            },
            parsed.data.depth === "advanced" ? 25000 : 15000,
          );
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError") {
            return Response.json({ error: "err.researchSearchTimeout" }, { status: 504 });
          }
          console.error("Researcher Tavily request failed");
          return Response.json({ error: "err.researchSearch" }, { status: 502 });
        }

        if (!searchResponse.ok) {
          const detail = (await searchResponse.text()).slice(0, 400);
          console.error("Researcher Tavily error", searchResponse.status);
          return Response.json({ error: "err.researchSearch" }, { status: 502 });
        }

        const data = (await searchResponse.json()) as {
          results?: Array<{ title?: string; url?: string; content?: string }>;
        };
        const sources = (data.results ?? []).flatMap((source) => {
          if (!source.url || !source.content) return [];
          try {
            const url = new URL(source.url);
            if (!["http:", "https:"].includes(url.protocol)) return [];
            return [
              {
                title: source.title?.trim() || url.hostname,
                url: url.toString(),
                snippet: source.content.slice(0, 700),
              },
            ];
          } catch {
            return [];
          }
        });

        if (!sources.length) {
          return Response.json({ error: "err.researchEmpty" }, { status: 404 });
        }

        const system =
          parsed.data.language === "ar"
            ? "أنت XOVA Researcher، وكيل بحث متخصص. استخدم المصادر المقدمة فقط ولا تخترع معلومات. إذا طلب المستخدم عددًا محددًا من الأخبار أو العناصر، التزم بهذا العدد قدر الإمكان: أنشئ عنصرًا مستقلًا لكل خبر مختلف، ولا تكرر الخبر نفسه بصياغة أخرى. عند طلب خمسة أخبار، اكتب خمسة عناصر مرقمة من 1 إلى 5، ولكل عنصر عنوان وتاريخ وشرح موجز ورقم مصدر [n]. وزّع الاستشهادات على المصادر المتاحة ولا تعتمد على مصدر واحد إذا كانت هناك مصادر أخرى مناسبة. إذا لم تدعم المصادر خمسة أخبار مختلفة، اذكر ذلك بوضوح بدل اختلاق أخبار. اختم بملخص قصير."
            : "You are XOVA Researcher, a careful research agent. Use only supplied sources and never invent claims. If the user requests a specific number of news items or entries, satisfy that count when the sources support it. For five news stories, provide five distinct numbered items (1–5), each with a title, date, brief explanation, and source citation [n]. Do not repeat the same story. Use multiple relevant sources where available. If fewer than five distinct stories are supported, say so clearly rather than inventing items. End with a brief summary.";
        const sourceText = sources
          .map(
            (source, index) =>
              `[${index + 1}] ${source.title}\n${source.url}\n${source.snippet}`,
          )
          .join("\n\n");

        const completeSourcesReport = [
          parsed.data.language === "ar"
            ? "## كل نتائج البحث"
            : "## All search results",
          ...sources.map((source, index) =>
            parsed.data.language === "ar"
              ? `### ${index + 1}. ${source.title}\n\n${source.snippet}\n\nالمصدر: ${source.url}`
              : `### ${index + 1}. ${source.title}\n\n${source.snippet}\n\nSource: ${source.url}`,
          ),
        ].join("\n\n");

        let aiResponse: Response;
        try {
          aiResponse = await fetchWithTimeout(
            config.endpoint,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " + config.apiKey,
              },
              body: JSON.stringify({
                model: config.model,
                temperature: 0.2,
                max_tokens: 1200,
                ...(config.endpoint.includes("api.cloudflare.com")
                  ? { reasoning_effort: "low", options: { rejectIfBusy: true } }
                  : {}),
                messages: [
                  { role: "system", content: system },
                  {
                    role: "user",
                    content:
                      "Research question: " +
                      parsed.data.query +
                      "\n\nSources:\n" +
                      sourceText,
                  },
                ],
              }),
            },
            45000,
          );
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError") {
            console.warn("Researcher AI timed out; returning all Tavily results");
            return Response.json({ report: completeSourcesReport, sources, query: parsed.data.query, researchedAt: new Date().toISOString(), reportMode: "sources" });
          }
          console.error("Researcher AI request failed; returning all Tavily results");
          return Response.json({ report: completeSourcesReport, sources, query: parsed.data.query, researchedAt: new Date().toISOString(), reportMode: "sources" });
        }

        if (!aiResponse.ok) {
          const detail = (await aiResponse.text()).slice(0, 800);
          console.error("Researcher AI error", aiResponse.status);
          console.warn("Researcher AI unavailable; returning all Tavily results", aiResponse.status);
          return Response.json({ report: completeSourcesReport, sources, query: parsed.data.query, researchedAt: new Date().toISOString(), reportMode: "sources" });
        }

        const result = (await aiResponse.json()) as {
          choices?: Array<{
            message?: { content?: string | Array<{ text?: string }> };
          }>;
        };
        const raw = result.choices?.[0]?.message?.content;
        const report =
          typeof raw === "string"
            ? raw
            : Array.isArray(raw)
              ? raw.map((part) => part.text ?? "").join("")
              : "";
        if (!report.trim()) {
          return Response.json({ report: completeSourcesReport, sources, query: parsed.data.query, researchedAt: new Date().toISOString(), reportMode: "sources" });
        }

        return Response.json({
          report: report.trim() + "\n\n" + completeSourcesReport,
          sources,
          query: parsed.data.query,
          researchedAt: new Date().toISOString(),
        });
      },
    },
  },
});
