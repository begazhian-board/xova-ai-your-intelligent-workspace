import { test, expect } from "bun:test";
import { generateCoderProject } from "./coder-generation.server.ts";
import { liveSites } from "./coder-live-fixtures.mjs";

for (const [name, { prompt, plan }] of Object.entries(liveSites)) {
  test("renders captured real model plan: " + name, async () => {
    let requests = 0;
    const result = await generateCoderProject(
      {
        endpoint: "https://api.cloudflare.com/client/v4/accounts/test/ai/v1/chat/completions",
        apiKey: "mock",
        model: "@cf/qwen/qwen2.5-coder-32b-instruct",
      },
      prompt,
      "New",
      [],
      new AbortController().signal,
      async (_, init) => {
        requests++;
        const req = JSON.parse(init.body);
        expect(req.model).toBe("@cf/qwen/qwen3.8-27b");
        expect(req.stream).toBe(false);
        expect(req.reasoning_effort).toBe("low");
        return Response.json({
          choices: [{ message: { content: JSON.stringify(plan) }, finish_reason: "stop" }],
        });
      },
    );
    expect(requests).toBe(1);
    expect(result.name).toBe(plan.name);
    const index = result.files.find((f) => f.path === "index.html").content;
    for (const s of plan.sections) expect(index).toContain('id="' + s.kind + '"');
    if (name === "clinic") expect(index).toContain("Closed");
    if (name === "portfolio") expect(index).toContain("مختارات من أعمالي");
  });
}
