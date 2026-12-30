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

        const parsed = schema.safeParse(await request.json().catch(() => null));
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
                max_results: parsed.data.depth === "advanced" ? 4 : 3,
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
          console.error("Researcher Tavily request failed", error);
          return Response.json({ error: "err.researchSearch" }, { status: 502 });
        }

        if (!searchResponse.ok) {
          const detail = (await searchResponse.text()).slice(0, 400);
          console.error("Researcher Tavily error", searchResponse.status, detail);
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
                snippet: source.content.slice(0, 900),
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
            ? "أنت XOVA Researcher، وكيل بحث متخصص. استخدم المصادر المقدمة فقط ولا تخترع معلومات. اكتب تقريرًا عربيًا منظمًا بملخص ونتائج وتحليل وخلاصة، واستشهد بالمصادر بأرقام [1] حسب ترتيبها. وضح أي نقص أو تعارض."
            : "You are XOVA Researcher, a careful research agent. Use only supplied sources and never invent claims. Write a structured report with summary, findings, analysis and conclusion. Cite sources as [1] in order and flag gaps or conflicts.";
        const sourceText = sources
          .map(
            (source, index) =>
              `[${index + 1}] ${source.title}\n${source.url}\n${source.snippet}`,
          )
          .join("\n\n");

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
                max_tokens: 1000,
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
            return Response.json({ error: "err.aiTimeout" }, { status: 504 });
          }
          console.error("Researcher AI request failed", error);
          return Response.json({ error: "err.researchFailed" }, { status: 502 });
        }

        if (!aiResponse.ok) {
          const detail = (await aiResponse.text()).slice(0, 800);
          console.error("Researcher AI error", aiResponse.status, detail);
          return Response.json(
            { error: aiProviderErrorCode(aiResponse.status, detail) },
            { status: 502 },
          );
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
          return Response.json({ error: "err.researchEmpty" }, { status: 502 });
        }

        return Response.json({
          report,
          sources,
          query: parsed.data.query,
          researchedAt: new Date().toISOString(),
        });
      },
    },
  },
});
