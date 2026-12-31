import { readJsonObject } from "@/lib/api-body.server";
import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { aiProviderErrorCode, getAIProviderConfig } from "@/lib/ai-provider.server";

import {
  CoderProviderError,
  generateCoderProject,
  getSafeProjectFiles,
  type ProjectFile,
} from "@/lib/coder-generation.server";

interface WireBody {
  prompt?: string;
  projectName?: string;
  files?: ProjectFile[];
  language?: "ar" | "en";
}

const MAX_PROMPT_LENGTH = 6_000;
const PROVIDER_TIMEOUT_MS = 75_000;
const requestBuckets = new Map<string, number[]>();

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
  if (error || !data.user) return null;
  return data.user;
}

function allowRequest(userId: string) {
  const now = Date.now();
  const recent = (requestBuckets.get(userId) ?? []).filter((time) => now - time < 60 * 60 * 1000);
  if (recent.length >= 12) return false;
  recent.push(now);
  requestBuckets.set(userId, recent);
  return true;
}

export const Route = createFileRoute("/api/coder")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const user = await authenticate(request);
        if (!user) return Response.json({ error: "err.auth" }, { status: 401 });

        if (!allowRequest(user.id)) {
          return Response.json({ error: "err.coderRate" }, { status: 429 });
        }

        let body: WireBody;
        try {
          body = (await readJsonObject(request, 1_200_000)) as WireBody;
        } catch {
          return Response.json({ error: "err.coderRequest" }, { status: 400 });
        }

        const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
        if (!prompt || prompt.length > MAX_PROMPT_LENGTH) {
          return Response.json({ error: "err.coderPrompt" }, { status: 400 });
        }

        const files = body.files === undefined ? [] : getSafeProjectFiles(body.files);
        if (!files) return Response.json({ error: "err.coderFiles" }, { status: 400 });

        const projectName =
          typeof body.projectName === "string"
            ? body.projectName.trim().slice(0, 80)
            : "New website";

        const provider = getAIProviderConfig("coder");
        if (!provider) return Response.json({ error: "err.aiConfig" }, { status: 503 });

        const timeoutController = new AbortController();
        const timeoutId = setTimeout(() => timeoutController.abort(), PROVIDER_TIMEOUT_MS);
        const providerSignal = AbortSignal.any([request.signal, timeoutController.signal]);

        try {
          const generated = await generateCoderProject(
            provider,
            prompt,
            projectName,
            files,
            providerSignal,
          );
          return Response.json(generated);
        } catch (error) {
          if (request.signal.aborted) return new Response(null, { status: 499 });
          if (timeoutController.signal.aborted) {
            return Response.json({ error: "err.coderTimeout" }, { status: 504 });
          }
          if (error instanceof CoderProviderError) {
            console.error("XOVA Coder provider stream failed", {
              status: error.statusCode,
              model: provider.model,
            });
            return Response.json(
              {
                ...(error.diagnostic ? { diagnostic: error.diagnostic } : {}),
                error:
                  error.code ??
                  (error.statusCode === 413
                    ? "err.aiOutputLimit"
                    : aiProviderErrorCode(error.statusCode, error.detail)),
              },
              {
                status:
                  error.statusCode === 429 || error.statusCode === 422 ? error.statusCode : 502,
              },
            );
          }
          console.error("XOVA Coder generation failed", { model: provider.model });
          return Response.json(
            { error: error instanceof TypeError ? "err.aiNetwork" : "err.coderGeneration" },
            { status: 502 },
          );
        } finally {
          clearTimeout(timeoutId);
        }
      },
    },
  },
});
