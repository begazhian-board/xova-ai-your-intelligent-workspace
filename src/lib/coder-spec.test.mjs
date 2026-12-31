import { test, expect } from "bun:test";
import { generateCoderProject } from "./coder-generation.server.ts";
import { sites } from "./coder-fixtures.mjs";
import { createProjectZip } from "./coder-zip.ts";

const provider = {
  endpoint: "https://example.invalid/chat/completions",
  apiKey: "mock",
  model: "mock",
};
const generate = (prompt, value, files = [], inspect = () => {}) =>
  generateCoderProject(
    provider,
    prompt,
    "New",
    files,
    new AbortController().signal,
    async (_, init) => {
      const req = JSON.parse(init.body);
      expect(req.max_tokens).toBeLessThanOrEqual(3000);
      inspect(JSON.parse(req.messages[1].content));
      return Response.json({
        choices: [
          {
            message: { content: typeof value === "string" ? value : JSON.stringify(value) },
            finish_reason: "stop",
          },
        ],
      });
    },
  );
for (const [name, { prompt, spec }] of Object.entries(sites)) {
  test("offline project " + name, async () => {
    const started = performance.now();
    const result = await generate(prompt, spec);
    console.log(
      name,
      Math.round((performance.now() - started) * 100) / 100,
      "ms mock",
      JSON.stringify(spec).length,
      "plan chars",
    );
    const files = Object.fromEntries(result.files.map((f) => [f.path, f.content]));
    expect(files["styles.css"]).toContain("@media");
    expect(files["xova-site.json"]).toBeTruthy();
    expect(files["script.js"]).toContain("addEventListener");
    for (const m of files["index.html"].matchAll(/(?:src|href)="(?!#)([^"]+)"/g))
      expect(files[m[1]]).toBeTruthy();
    for (const s of spec.sections) expect(files["index.html"]).toContain('id="' + s.kind + '"');
    expect(createProjectZip(result.files)[0]).toBe(80);
  });
}
const { spec, prompt } = sites.academy;
test("strict schema and required counts", async () => {
  for (const bad of [
    "{",
    "<html></html>",
    { ...spec, layout: "bad" },
    { ...spec, script: "bad" },
    { ...spec, sections: [] },
    { ...spec, sections: spec.sections.slice(0, -1) },
    {
      ...spec,
      sections: spec.sections.map((s) =>
        s.kind === "catalog" ? { ...s, items: s.items.slice(0, 3) } : s,
      ),
    },
  ]) {
    await expect(generate(prompt, bad)).rejects.toHaveProperty("code", "err.coderSpec");
  }
});
test("edits use only the plan; old files survive a bad edit", async () => {
  const { files } = await generate(prompt, spec);
  files.push({ path: "notes.txt", content: "preserve me" });
  const before = JSON.stringify(files);
  await expect(generate("edit", "{", files)).rejects.toHaveProperty("code", "err.coderSpec");
  expect(JSON.stringify(files)).toBe(before);
  const updated = await generate("change headline", { headline: "تعلم مع مسار" }, files, (body) => {
    expect(body.current.name).toBe(spec.name);
    expect(JSON.stringify(body)).not.toContain("preserve me");
  });
  expect(updated.files[0].content).toContain("تعلم مع مسار");
  expect(updated.files[0].content).toContain("تطبيقات React");
  expect(updated.files.at(-1)).toEqual(files.at(-1));
});
test("text is not executable and URLs cannot be injected as attributes", async () => {
  const { files } = await generate(prompt, {
    ...spec,
    headline: '<img src="https://example.invalid" onerror="alert(1)">',
  });
  expect(files[0].content).toContain("&lt;img");
  expect(files[0].content).not.toContain('src="https:');
});
test("length is accepted only after complete JSON and brief validation", async () => {
  const run = (content) =>
    generateCoderProject(provider, prompt, "New", [], new AbortController().signal, async () =>
      Response.json({ choices: [{ message: { content }, finish_reason: "length" }] }),
    );
  expect((await run(JSON.stringify(spec))).name).toBe(spec.name);
  await expect(run(JSON.stringify(spec).slice(0, -2))).rejects.toHaveProperty("statusCode", 413);
  await expect(
    run(JSON.stringify({ ...spec, sections: spec.sections.slice(0, 2) })),
  ).rejects.toHaveProperty("statusCode", 413);
});
