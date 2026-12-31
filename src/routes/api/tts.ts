import { readJsonObject } from "@/lib/api-body.server";
import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

const requestSchema = z.object({
  text: z.string().trim().min(1).max(5000),
  language: z.enum(["ar-EG", "en-US"]),
});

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

export const Route = createFileRoute("/api/tts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const user = await authenticate(request);
        if (!user) return Response.json({ error: "err.auth" }, { status: 401 });

        const apiKey = process.env["FISH_API_KEY"]?.trim();
        if (!apiKey) return Response.json({ error: "err.voiceUnavailable" }, { status: 503 });

        let rawBody: unknown;
        try {
          rawBody = await readJsonObject(request, 64_000);
        } catch {
          return Response.json({ error: "err.generic" }, { status: 400 });
        }

        const parsed = requestSchema.safeParse(rawBody);
        if (!parsed.success) {
          return Response.json({ error: "err.generic" }, { status: 400 });
        }

        try {
          const response = await fetch("https://api.fish.audio/v1/tts", {
            method: "POST",
            headers: {
              Authorization: "Bearer " + apiKey,
              "Content-Type": "application/json",
              model: "s3-pro-free",
            },
            body: JSON.stringify({
              text: parsed.data.text,
              language: parsed.data.language,
              format: "mp3",
            }),
            signal: request.signal,
          });

          if (!response.ok) {
            console.error("XOVA Fish Audio TTS failed", response.status);
            return Response.json({ error: "err.voiceUnavailable" }, { status: 502 });
          }

          return new Response(response.body, {
            status: 200,
            headers: {
              "Content-Type": response.headers.get("content-type") || "audio/mpeg",
              "Cache-Control": "no-store",
              "X-Content-Type-Options": "nosniff",
            },
          });
        } catch (error) {
          if (request.signal.aborted) return new Response(null, { status: 499 });
          console.error("XOVA Fish Audio TTS request failed");
          return Response.json({ error: "err.voiceUnavailable" }, { status: 502 });
        }
      },
    },
  },
});
