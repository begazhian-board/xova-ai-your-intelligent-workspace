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

test("Arabic clothing store handles common model field aliases without another request", async () => {
  const answer = {
    brand: "دار القطن",
    language: "Arabic",
    headline: "ملابس يومية بخامات مختارة",
    description: "مجموعة ملابس مريحة بتصميم عصري تناسب مختلف الأوقات والمناسبات.",
    currency: "جنيه",
    features: ["cart", "filter"],
    sections: [
      {
        type: "products",
        title: "تسوق المجموعة",
        products: [
          {
            name: "قميص الكتان",
            description: "نسيج خفيف ومريح مناسب للإطلالات اليومية.",
            category: "قمصان",
            price: "٤٩٩",
          },
          {
            name: "بنطال قطني",
            description: "قصة واسعة وخصر مريح مع جيوب جانبية.",
            category: "بناطيل",
            price: "٥٩٩",
          },
          {
            name: "قميص أزرق",
            description: "قصة كلاسيكية بقماش ناعم سهل العناية.",
            category: "قمصان",
            price: "٤٥٠",
          },
        ],
      },
      {
        type: "about us",
        title: "من نحن",
        description: "نقدم مجموعة توضيحية من القطع الأساسية التي يسهل تنسيقها.",
      },
      { type: "contact us", title: "اتصل بنا", items: [], text: null },
    ],
  };
  let requests = 0;
  const generated = await generate("متجر إلكتروني للملابس", answer, [], () => requests++);
  expect(requests).toBe(1);
  const html = generated.files.find((f) => f.path === "index.html").content;
  expect(html).toContain('lang="ar" dir="rtl"');
  expect(html).toContain('data-price="499"');
  expect(html).toContain("قميص الكتان");
  expect(html).toContain('id="basket"');
  expect(html).toContain('id="contact"');
  expect(html).toContain('id="about"');
});

test("one bounded correction recovers a malformed live-style plan, without generic fallback", async () => {
  let requests = 0;
  const result = await generateCoderProject(
    provider,
    sites.shop.prompt,
    "New",
    [],
    new AbortController().signal,
    async (_, init) => {
      requests++;
      const body = JSON.parse(init.body);
      if (requests === 1)
        return Response.json({
          choices: [
            {
              message: { content: JSON.stringify({ ...sites.shop.spec, sections: [] }) },
              finish_reason: "stop",
            },
          ],
        });
      expect(body.messages.at(-1).content).toContain("failed validation");
      return Response.json({
        choices: [{ message: { content: JSON.stringify(sites.shop.spec) }, finish_reason: "stop" }],
      });
    },
  );
  expect(requests).toBe(2);
  expect(result.files[0].content).toContain("Plainform");
});

test("credential-like, output-limit, and quota errors do not trigger another request", async () => {
  for (const [status, content, finish] of [
    [200, '{"name":"sk-' + "x".repeat(30) + '"}', "stop"],
    [200, "{", "length"],
    [429, "", "stop"],
  ]) {
    let requests = 0;
    await expect(
      generateCoderProject(provider, "store", "New", [], new AbortController().signal, async () => {
        requests++;
        return Response.json(
          { choices: [{ message: { content }, finish_reason: finish }] },
          { status },
        );
      }),
    ).rejects.toBeDefined();
    expect(requests).toBe(1);
  }
});

test("editing a priced catalog preserves its currency and filter/cart settings", async () => {
  const original = await generate(sites.shop.prompt, { ...sites.shop.spec, currency: "EGP" });
  const edited = await generate(
    "change headline",
    { headline: "A fresh collection for every day" },
    original.files,
  );
  const before = JSON.parse(original.files.find((file) => file.path === "xova-site.json").content);
  const after = JSON.parse(edited.files.find((file) => file.path === "xova-site.json").content);
  expect(after.currency).toBe(before.currency);
  expect(after.features).toEqual(before.features);
});
