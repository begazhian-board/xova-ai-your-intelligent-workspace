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
        expect(req.model).toBe("@cf/google/gemma-4-26b-a4b-it");
        expect(req.stream).toBe(false);
        expect(req.chat_template_kwargs.enable_thinking).toBe(false);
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

const genericPlan = {
  name: "Open Horizons",
  headline: "Understanding the world with thoughtful research",
  intro:
    "An independent demonstration website for a research organization and its public projects.",
  sections: [
    {
      kind: "about",
      title: "About the center",
      text: "We present research themes and show how interdisciplinary teams investigate important questions.",
    },
    { kind: "contact", title: "Contact us" },
  ],
};
test("a research topic is not a mandatory search widget, and wrapper response is supported", async () => {
  let calls = 0;
  const result = await generateCoderProject(
    { endpoint: "https://example.invalid/chat/completions", model: "mock", apiKey: "mock" },
    "Build a search-and-rescue group website with an about us section and contact us, no testimonials",
    "New",
    [],
    new AbortController().signal,
    async () => {
      calls++;
      return Response.json({ result: { response: genericPlan } });
    },
  );
  expect(calls).toBe(1);
  expect(result.files[0].content).toContain("Open Horizons");
  expect(result.files[0].content).not.toContain('id="filters"');
});
test("a food menu without prices is valid and keeps the actual model content", async () => {
  const plan = {
    ...genericPlan,
    name: "مطعم رواق",
    lang: "ar",
    headline: "قائمة أكلات موسمية",
    intro: "مجموعة أطباق متنوعة بنكهات مميزة ومكونات طازجة.",
    sections: [
      {
        kind: "menu",
        title: "قائمة الطعام",
        items: [
          { title: "شوربة", detail: "شوربة خضار" },
          { title: "سلطة", detail: "سلطة طازجة" },
        ],
      },
      { kind: "contact", title: "اتصل بنا" },
    ],
  };
  let calls = 0;
  const result = await generateCoderProject(
    { endpoint: "https://example.invalid/chat/completions", model: "mock", apiKey: "mock" },
    "موقع مطعم مع قائمة طعام",
    "New",
    [],
    new AbortController().signal,
    async () => {
      calls++;
      return Response.json({
        choices: [{ message: { content: JSON.stringify(plan) }, finish_reason: "stop" }],
      });
    },
  );
  expect(calls).toBe(1);
  expect(result.files[0].content).toContain("شوربة خضار");
  expect(result.files[0].content).not.toContain('data-price="undefined"');
});
test("failed response reports safe diagnostics without exposing raw completion", async () => {
  let count = 0;
  try {
    await generateCoderProject(
      { endpoint: "https://example.invalid/chat/completions", model: "mock", apiKey: "mock" },
      "site",
      "New",
      [],
      new AbortController().signal,
      async () => {
        count++;
        return Response.json({
          choices: [{ message: { content: "not-json-private-message" }, finish_reason: "stop" }],
        });
      },
    );
    throw Error("expected rejection");
  } catch (error) {
    expect(count).toBe(2);
    expect(error.diagnostic).toContain("invalid JSON");
    expect(error.diagnostic).not.toContain("private-message");
  }
});

test("general named sections and listing attributes preserve every requested entry", async () => {
  const prompt =
    "اعمل موقع عقارات باسم Elite Homes يعرض 6 عقارات بالأسعار والمساحات مع فلترة وحجز وتواصل";
  const properties = Array.from({ length: 6 }, (_, i) => ({
    name: "عقار " + (i + 1),
    description: "نموذج عقار بتصميم يناسب الحي رقم " + (i + 1),
    area: 100 + i * 15 + " م²",
    category: i % 2 ? "فيلا" : "شقة",
    price: 300000 + i * 10000,
  }));
  const plan = {
    name: "Elite Homes",
    headline: "اختر منزل أحلامك",
    intro: "تصفح مجموعة من العقارات النموذجية المختلفة لاختيار المساحة المناسبة.",
    sections: { properties: { title: "العقارات", properties } },
    booking: { title: "احجز معاينة" },
    contact: { title: "تواصل معنا" },
  };
  const run = async (value) =>
    generateCoderProject(
      {
        endpoint: "https://api.cloudflare.com/client/v4/accounts/test/ai/v1/chat/completions",
        model: "mock",
        apiKey: "mock",
      },
      prompt,
      "New",
      [],
      new AbortController().signal,
      async (_, init) => {
        const request = JSON.parse(init.body);
        expect(request.response_format.json_schema.schema.required).toContain("sections");
        expect(JSON.parse(request.messages[1].content).required.minimum.catalog).toBe(6);
        return Response.json({
          choices: [{ message: { content: JSON.stringify(value) }, finish_reason: "stop" }],
        });
      },
    );
  const result = await run(plan);
  const saved = JSON.parse(result.files.find((file) => file.path === "xova-site.json").content);
  expect(saved.sections[0].items).toHaveLength(6);
  expect(saved.features).toContain("filter");
  expect(result.files[0].content).toContain("175 م²");
  const shortened = structuredClone(plan);
  shortened.sections.properties.properties.pop();
  await expect(run(shortened)).rejects.toHaveProperty("code", "err.coderSpec");
});

test("fall back once if the compatible gateway rejects the schema format", async () => {
  let calls = 0;
  const result = await generateCoderProject(
    {
      endpoint: "https://api.cloudflare.com/client/v4/accounts/test/ai/v1/chat/completions",
      model: "mock",
      apiKey: "mock",
    },
    "Build an about us and contact website",
    "New",
    [],
    new AbortController().signal,
    async (_, init) => {
      calls++;
      const request = JSON.parse(init.body);
      if (calls === 1) {
        expect(request.response_format.type).toBe("json_schema");
        return new Response("Unsupported response_format", { status: 400 });
      }
      expect(request.response_format).toBeUndefined();
      return Response.json({
        choices: [{ message: { content: JSON.stringify(genericPlan) }, finish_reason: "stop" }],
      });
    },
  );
  expect(calls).toBe(2);
  expect(result.name).toBe(genericPlan.name);
});
