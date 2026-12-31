import { createClient } from "@supabase/supabase-js";
import type { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

export class ApiInputError extends Error {
  constructor(public readonly status = 400) {
    super("Invalid request");
  }
}

/** Bound the actual stream, not just the attacker-controlled Content-Length header. */
export async function readApiBody<T>(
  request: Request,
  schema: z.ZodType<T>,
  maxBytes: number,
): Promise<T> {
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json"))
    throw new ApiInputError(415);
  const declaredLength = Number(request.headers.get("content-length"));
  if (declaredLength > maxBytes) throw new ApiInputError(413);
  const reader = request.body?.getReader();
  if (!reader) throw new ApiInputError();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        throw new ApiInputError(413);
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    const parsed = schema.safeParse(JSON.parse(text));
    if (!parsed.success) throw new ApiInputError();
    return parsed.data;
  } catch (error) {
    if (error instanceof ApiInputError) throw error;
    throw new ApiInputError();
  } finally {
    reader.releaseLock();
  }
}

/** One request-scoped client, verified by the auth service and constrained by caller RLS. */
export async function authenticateApiRequest(request: Request) {
  const match = request.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i);
  const token = match?.[1];
  if (!token) return null;
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return null;
  const client = createClient<Database>(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  try {
    const { data, error } = await client.auth.getUser(token);
    return error || !data.user ? null : { user: data.user, client };
  } catch {
    return null;
  }
}

/** Never log provider errors, bodies or request objects: SDK errors can contain credentials. */
export function logApiFailure(context: string, status?: number) {
  console.error(context, ...(typeof status === "number" ? [{ status }] : []));
}
