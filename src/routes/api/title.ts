import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { getAIProviderConfig } from "@/lib/ai-provider.server";

async function authenticate(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return null;
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);
  return error || !data.user ? null : data.user;
}

function extractText(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value))
    return value
      .map((part) => {
        if (!part || typeof part !== "object") return "";
        const text = (part as { text?: unknown }).text;
        return typeof text === "string" ? text : "";
      })
      .join("");
  return "";
}

export const Route = createFileRoute("/api/title")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const user = await authenticate(request);
        if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
        const config = getAIProviderConfig("chat");
        if (!config) return Response.json({ error: "unavailable" }, { status: 503 });

        let body: { message?: unknown };
        try {
          body = (await request.json()) as { message?: unknown };
        } catch {
          return Response.json({ error: "invalid_request" }, { status: 400 });
        }

        const message = typeof body.message === "string" ? body.message.trim().slice(0, 3000) : "";
        if (!message) return Response.json({ title: null });

        try {
          const response = await fetch(config.endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + config.apiKey,
            },
            body: JSON.stringify({
              model: config.model,
              stream: false,
              max_tokens: 48,
              temperature: 0.2,
              messages: [
                {
                  role: "system",
                  content:
                    "Create a short, useful title for a chat conversation from the user's opening message. Summarize its topic; do not copy the message verbatim. Use the same language as the message. Return only a natural title of 2 to 6 words, no quotes, no punctuation at the end. If the message is vague, make the best concise topic title without inventing details.",
                },
                { role: "user", content: message },
              ],
            }),
            signal: request.signal,
          });
          if (!response.ok) {
            console.error(
              "XOVA title generation failed",
              response.status,
              (await response.text()).slice(0, 500),
            );
            return Response.json({ title: null });
          }
          const payload = (await response.json()) as {
            choices?: Array<{ message?: { content?: unknown } }>;
          };
          const title = extractText(payload.choices?.[0]?.message?.content)
            .replace(/^["'“”]+|["'“”]+$/g, "")
            .replace(/[.!؟،,;:]+$/g, "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 64);
          return Response.json({ title: title || null });
        } catch (error) {
          if (!request.signal.aborted) console.error("XOVA title generation error", error);
          return Response.json({ title: null });
        }
      },
    },
  },
});
