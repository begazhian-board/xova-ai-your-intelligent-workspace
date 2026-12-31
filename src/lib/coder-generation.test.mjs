import { test, expect } from "bun:test";
import {
  generateCoderProject,
  getSafeProjectFiles,
  parseCoderProject,
} from "./coder-generation.server.ts";

const provider = {
  endpoint: "https://example.invalid/chat/completions",
  apiKey: "test",
  model: "@cf/qwen/qwen3.8-27b",
  baseUrl: "https://example.invalid",
};
const html =
  '<!doctype html><html lang="ar"><head><title>مقهى</title><style>body{color:black}</style></head><body><h1>قائمة</h1><button onclick="this.textContent=\'تم\'">احجز</button></body></html>';
const completion = (content, finish_reason = "stop") =>
  Response.json({ choices: [{ message: { content }, finish_reason }] });
const signal = () => new AbortController().signal;

test("one bounded Cloudflare-compatible request produces a working standalone index", async () => {
  let requests = 0;
  const result = await generateCoderProject(
    provider,
    "موقع مطعم" + " كبير".repeat(300),
    "New",
    [{ path: "index.html", content: html }],
    signal(),
    async (_url, init) => {
      requests++;
      const body = JSON.parse(init.body);
      expect(body.stream).toBe(true);
      expect(body.max_tokens).toBeLessThanOrEqual(6144);
      expect(body.max_completion_tokens).toBeUndefined();
      expect(body.reasoning_effort).toBe("low");
      expect(body.messages[0].content).toContain("one complete index.html");
      return completion(html);
    },
  );
  expect(requests).toBe(1);
  expect(result.name).toBe("مقهى");
  expect(result.files[0].path).toBe("index.html");
  expect(result.files[0].content).toContain("data-xova-quality");
  expect(result.files[0].content).toContain("<h1>قائمة</h1>");
});

test("stream split across chunks, terminal event and output length preserve complete HTML", async () => {
  const stream = `data: ${JSON.stringify({ choices: [{ delta: { content: html.slice(0, 80) } }] })}\r\n\r\ndata: ${JSON.stringify({ choices: [{ delta: { content: html.slice(80) }, finish_reason: "length" }] })}\r\n\r\n`;
  const bytes = new TextEncoder().encode(stream);
  const result = await generateCoderProject(
    provider,
    "site",
    "New",
    [{ path: "index.html", content: html }],
    signal(),
    async () =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(bytes.slice(0, 50));
            controller.enqueue(bytes.slice(50));
            // Deliberately leave transport open: a terminal finish reason must stop reading.
          },
        }),
        { headers: { "content-type": "text/event-stream" } },
      ),
  );
  expect(result.files[0].content).toContain("data-xova-quality");
  expect(result.files[0].content).toContain("<h1>قائمة</h1>");
});

test("incomplete truncated HTML is not a successful build", async () => {
  await expect(
    generateCoderProject(provider, "site", "New", [], signal(), async () =>
      completion(html.slice(0, -15), "length"),
    ),
  ).rejects.toHaveProperty("statusCode", 413);
  expect(parseCoderProject("<html><body><h1>partial</h1>", [], "New")).toBeNull();
  expect(
    parseCoderProject(
      html.replace("</head>", '<link rel="stylesheet" href="missing.css"></head>'),
      [],
      "New",
    ),
  ).toBeNull();
});

test("legacy multi-file JSON edits retain untouched files", async () => {
  const index = html.replace("</head>", '<link rel="stylesheet" href="style.css"></head>');
  const old = [
    { path: "index.html", content: index },
    { path: "style.css", content: "body{color:red}" },
  ];
  const update = JSON.stringify({ files: [{ path: "style.css", content: "body{color:blue}" }] });
  const result = await generateCoderProject(
    provider,
    "change color",
    "Old",
    old,
    signal(),
    async () => completion("Here are the changes:\n```json\n" + update + "\n```"),
  );
  expect(result.files[0].content).toContain('<link rel="stylesheet" href="style.css">');
  expect(result.files[0].content).toContain("<h1>قائمة</h1>");
  expect(result.files[1]).toEqual({ path: "style.css", content: "body{color:blue}" });
});

test("reject unsafe paths, duplicates and do not retry rate limits", async () => {
  expect(getSafeProjectFiles([{ path: "../index.html", content: html }])).toBeNull();
  expect(
    getSafeProjectFiles([
      { path: "index.html", content: html },
      { path: "INDEX.HTML", content: html },
    ]),
  ).toBeNull();
  let attempts = 0;
  await expect(
    generateCoderProject(provider, "site", "New", [], signal(), async () => {
      attempts++;
      return new Response("quota", { status: 429 });
    }),
  ).rejects.toHaveProperty("statusCode", 429);
  expect(attempts).toBe(1);
});
