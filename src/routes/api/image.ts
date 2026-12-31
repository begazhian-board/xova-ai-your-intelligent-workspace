import { createFileRoute } from "@tanstack/react-router";
import {
  authenticateApiRequest,
  readApiBody,
  ApiInputError,
  logApiFailure,
} from "@/lib/api-request.server";
import { imageBodySchema } from "@/lib/api-validation";
import type { z } from "zod";

const ASPECTS = new Set(["1:1", "3:2", "2:3"]);

/** Generations allowed per user per rolling hour. */
const RATE_LIMIT = 15;
/** One year — the bucket is private, the signed token is the only way in. */
const SIGNED_URL_TTL = 60 * 60 * 24 * 365;

/** Free, keyless translation to English; returns the original text on any failure. */
async function translateToEnglish(text: string) {
  if (!Array.from(text).some((character) => character.charCodeAt(0) > 127)) return text;
  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(text)}`,
    );
    if (!res.ok) return text;
    const json = (await res.json()) as Array<Array<[string]>>;
    const out = (json[0] ?? [])
      .map((seg) => seg[0])
      .join("")
      .trim();
    return out || text;
  } catch {
    return text;
  }
}

function base64ToBytes(base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export const Route = createFileRoute("/api/image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authenticated = await authenticateApiRequest(request);
        if (!authenticated) return Response.json({ error: "err.auth" }, { status: 401 });

        const cloudflareAccountId = process.env["CLOUDFLARE_ACCOUNT_ID"]?.trim();
        const cloudflareApiToken = process.env["CLOUDFLARE_API_TOKEN"]?.trim();
        if (!cloudflareAccountId || !cloudflareApiToken) {
          return Response.json({ error: "err.unavailable" }, { status: 500 });
        }

        let body: z.infer<typeof imageBodySchema>;
        try {
          body = await readApiBody(request, imageBodySchema, 16_000);
        } catch (error) {
          return Response.json(
            { error: "err.generic" },
            { status: error instanceof ApiInputError ? error.status : 400 },
          );
        }

        const prompt = body.prompt?.trim();
        if (!prompt) return Response.json({ error: "err.generic" }, { status: 400 });
        if (prompt.length > 2000) return Response.json({ error: "err.generic" }, { status: 400 });

        const aspect = body.aspect && ASPECTS.has(body.aspect) ? body.aspect : "1:1";
        const quality = body.quality === "premium" ? "premium" : "standard";

        const { user, client } = authenticated;

        // Rate limit per user, rolling hour.
        const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
        const { count, error: countError } = await client
          .from("generated_images")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)
          .gte("created_at", since);
        if (countError) {
          logApiFailure("XOVA image rate-limit check failed");
          return Response.json({ error: "err.imageFailed" }, { status: 503 });
        }
        if ((count ?? 0) >= RATE_LIMIT) {
          return Response.json({ error: "err.imageRate" }, { status: 429 });
        }

        try {
          let bytes: Uint8Array | null = null;
          let lastStatus: number | undefined;
          // Faithful English translation of the user's own words — nothing added.
          const english = await translateToEnglish(prompt);

          // Cloudflare Workers AI: FLUX.2 [klein] 4B.
          // Keep the account token server-side; never expose it to the browser.
          const [width, height] =
            aspect === "3:2" ? [1344, 896] : aspect === "2:3" ? [896, 1344] : [1024, 1024];
          const form = new FormData();
          form.set("prompt", english);
          form.set("width", String(width));
          form.set("height", String(height));
          form.set("guidance", quality === "premium" ? "5" : "4");

          try {
            const res = await fetch(
              `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(cloudflareAccountId)}/ai/run/@cf/black-forest-labs/flux-2-klein-4b`,
              {
                method: "POST",
                headers: { Authorization: `Bearer ${cloudflareApiToken}` },
                body: form,
              },
            );

            if (!res.ok) {
              lastStatus = res.status;
              logApiFailure("XOVA Cloudflare image error", res.status);
            } else {
              const contentType = res.headers.get("content-type") ?? "";
              if (contentType.startsWith("image/")) {
                bytes = new Uint8Array(await res.arrayBuffer());
              } else {
                const payload = (await res.json()) as {
                  result?: { image?: string };
                  success?: boolean;
                  errors?: Array<{ message?: string }>;
                };
                const base64 = payload.result?.image;
                if (payload.success !== false && typeof base64 === "string" && base64.length > 0) {
                  bytes = base64ToBytes(base64.replace(/^data:[^;]+;base64,/, ""));
                } else {
                  logApiFailure("XOVA Cloudflare image response missing image data");
                }
              }
            }
          } catch (error) {
            logApiFailure("XOVA Cloudflare image request failed");
          }

          if (!bytes) {
            return Response.json(
              { error: lastStatus === 429 ? "err.rate" : "err.imageFailed" },
              { status: 502 },
            );
          }

          const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
          const isPng = [137, 80, 78, 71, 13, 10, 26, 10].every(
            (value, index) => bytes![index] === value,
          );
          if ((!isJpeg && !isPng) || bytes.length > 20 * 1024 * 1024) {
            return Response.json({ error: "err.imageFailed" }, { status: 502 });
          }
          const path = `${user.id}/${crypto.randomUUID()}.${isJpeg ? "jpg" : "png"}`;
          const { error: uploadError } = await client.storage
            .from("xova-images")
            .upload(path, bytes, {
              contentType: isJpeg ? "image/jpeg" : "image/png",
              upsert: false,
            });
          if (uploadError) {
            logApiFailure("XOVA image upload");
            return Response.json({ error: "err.imageFailed" }, { status: 502 });
          }

          const { data: signed, error: signError } = await client.storage
            .from("xova-images")
            .createSignedUrl(path, SIGNED_URL_TTL);
          if (signError || !signed?.signedUrl) {
            logApiFailure("XOVA image sign");
            return Response.json({ error: "err.imageFailed" }, { status: 502 });
          }

          const { data: row, error: insertError } = await client
            .from("generated_images")
            .insert({
              user_id: user.id,
              prompt,
              aspect,
              quality,
              storage_path: path,
              image_url: signed.signedUrl,
            })
            .select("id, created_at")
            .single();
          if (insertError) {
            logApiFailure("XOVA image record");
            return Response.json({ error: "err.imageFailed" }, { status: 502 });
          }

          return Response.json({
            image: signed.signedUrl,
            id: row.id,
            createdAt: row.created_at,
            aspect,
            quality,
          });
        } catch (error) {
          logApiFailure("XOVA image error");
          return Response.json({ error: "err.imageFailed" }, { status: 502 });
        }
      },
    },
  },
});
