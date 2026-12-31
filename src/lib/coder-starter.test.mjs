import { test, expect } from "bun:test";
import { createCoderStarter } from "./coder-starter.ts";
import {
  generateCoderProject,
  parseCoderProject,
  selectCoderProvider,
} from "./coder-generation.server.ts";

const direct = {
  endpoint: "https://api.cloudflare.com/client/v4/accounts/test-account/ai/v1/chat/completions",
  baseUrl: "https://api.cloudflare.com/client/v4/accounts/test-account/ai/v1",
  apiKey: "mock-only",
  model: "@cf/qwen/qwen3.8-27b",
};
const html =
  '<!DOCTYPE html><html lang="ar"><head><title>مطعم</title></head><body><h1>قائمة .</h1></body></html>';

test("dedicated instruction model switches only Coder's direct Cloudflare request", async () => {
  expect(selectCoderProvider(direct).model).toBe("@cf/qwen/qwen2.5-coder-32b-instruct");
  expect(direct.model).toBe("@cf/qwen/qwen3.8-27b");
  expect(
    selectCoderProvider({ ...direct, endpoint: "https://example.invalid/chat/completions" }).model,
  ).toBe(direct.model);
  let calls = 0;
  const result = await generateCoderProject(
    direct,
    "restaurant",
    "New",
    [{ path: "index.html", content: html }],
    new AbortController().signal,
    async (_url, init) => {
      calls++;
      const request = JSON.parse(init.body);
      expect(request.model).toBe("@cf/qwen/qwen2.5-coder-32b-instruct");
      expect(request.reasoning_effort).toBeUndefined();
      return Response.json({ choices: [{ message: { content: html }, finish_reason: "stop" }] });
    },
  );
  expect(calls).toBe(1);
  expect(result.files[0].content).toContain("data-xova-quality");
  expect(result.files[0].content).toContain("<h1>قائمة .</h1>");
});

test("the user's actual Arabic restaurant prompt has a useful responsive local starter", () => {
  const result = createCoderStarter(
    "اعمل موقع لمطعم عصري فيه منيو وأسعار وزر حجز، متوافق مع الموبايل",
    "موقع جديد",
    "ar",
  );
  expect(result.source).toBe("starter");
  const content = result.files[0].content;
  expect(content).toContain('dir="rtl"');
  expect(content).toContain("قائمة الطعام");
  expect(content).toContain("160 ج.م");
  expect(content).toContain("احجز طاولة");
  expect(content).toContain('id="demo-form"');
  expect(content).toContain("addEventListener('submit'");
  expect(content).toContain("لم يُرسل أي طلب");
  expect(content).toContain("قالب مبدئي محلي");
  expect(content).toContain("@media(max-width:480px)");
  expect(parseCoderProject(content, [], "New")).not.toBeNull();
});

test("shop starter includes functional cart and filtering, portfolio has contact form", () => {
  const shop = createCoderStarter("create a store with products");
  expect(shop.files[0].content).toContain('data-price="180"');
  expect(shop.files[0].content).toContain("total+=Number(button.dataset.price)");
  expect(shop.files[0].content).toContain("data-filter");
  const portfolio = createCoderStarter("Build my portfolio");
  expect(portfolio.files[0].content).toContain('id="demo-form"');
  expect(portfolio.files[0].content).toContain("Local starter");
  expect(createCoderStarter("something entirely different")).toBeNull();
});

test("starter never interprets injected markup as HTML", () => {
  const result = createCoderStarter("restaurant named <img src=x onerror=alert(1)>");
  expect(result.files[0].content).not.toContain("<img src=x");
  expect(result.files[0].content).toContain("&lt;img");
});
