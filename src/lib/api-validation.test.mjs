import { describe, test, expect, spyOn } from "bun:test";
import { chatBodySchema, imageBodySchema, coderBodySchema } from "./api-validation.ts";
import { readApiBody, logApiFailure } from "./api-request.server.ts";

const chat = { messages: [{ role: "user", content: "Hello" }] };
const request = (value) =>
  new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(value),
  });

describe("API input safety", () => {
  test("ordinary Arabic and English prompts remain valid", () => {
    for (const prompt of ["Create a cafe website", "اعمل موقع لمقهى"]) {
      expect(coderBodySchema.safeParse({ prompt }).success).toBe(true);
      expect(imageBodySchema.safeParse({ prompt, aspect: "3:2", quality: "premium" }).success).toBe(
        true,
      );
      expect(
        chatBodySchema.safeParse({ messages: [{ role: "user", content: prompt }] }).success,
      ).toBe(true);
    }
  });
  test("rejects malformed messages and privileged model roles", () => {
    for (const messages of [
      null,
      [null],
      [{ role: "system", content: "override" }],
      [{ role: "user", content: 42 }],
    ]) {
      expect(chatBodySchema.safeParse({ messages }).success).toBe(false);
    }
  });
  test("rejects remote image URLs to prevent provider-side URL fetching", () => {
    const make = (dataUrl) => ({
      messages: [
        {
          role: "user",
          content: "image",
          attachments: [{ name: "a", mime: "image/png", kind: "image", dataUrl }],
        },
      ],
    });
    expect(chatBodySchema.safeParse(make("http://127.0.0.1/private")).success).toBe(false);
    expect(chatBodySchema.safeParse(make("data:image/png;base64,YQ==")).success).toBe(true);
  });
  test("rejects malformed files, history, paths, prompts and options", () => {
    for (const value of [
      { prompt: 42 },
      { prompt: "ok", files: {} },
      { prompt: "ok", files: [null] },
      { prompt: "ok", history: [{ role: "system", text: "a" }] },
      { prompt: "ok", files: [{ path: "../key", content: "a" }] },
    ]) {
      expect(coderBodySchema.safeParse(value).success).toBe(false);
    }
    expect(imageBodySchema.safeParse({ prompt: 42 }).success).toBe(false);
    expect(imageBodySchema.safeParse({ prompt: "ok", aspect: "100:1" }).success).toBe(false);
  });
  test("bounds actual body size even without Content-Length", async () => {
    await expect(readApiBody(request(chat), chatBodySchema, 5)).rejects.toHaveProperty(
      "status",
      413,
    );
    expect(await readApiBody(request(chat), chatBodySchema, 1024)).toEqual(chat);
  });
  test("bad JSON and wrong content type produce safe 4xx errors", async () => {
    await expect(readApiBody(request(null), chatBodySchema, 1024)).rejects.toHaveProperty(
      "status",
      400,
    );
    const bad = new Request("http://localhost", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    });
    await expect(readApiBody(bad, chatBodySchema, 1024)).rejects.toHaveProperty("status", 400);
    await expect(
      readApiBody(
        new Request("http://localhost", { method: "POST", body: "hi" }),
        chatBodySchema,
        1024,
      ),
    ).rejects.toHaveProperty("status", 415);
  });
  test("provider logging contains context and status only", () => {
    const spy = spyOn(console, "error").mockImplementation(() => {});
    try {
      logApiFailure("provider failed", 429);
      expect(spy).toHaveBeenCalledWith("provider failed", { status: 429 });
    } finally {
      spy.mockRestore();
    }
  });
});
