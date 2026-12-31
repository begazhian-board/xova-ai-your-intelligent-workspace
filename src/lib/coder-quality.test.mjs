import { test, expect } from "bun:test";
import { normalizeCoderWebsite, inlinePreviewImages } from "./coder-quality.ts";
import { generateCoderProject } from "./coder-generation.server.ts";

export const showroomPrompt = "اعمل موقع لمعرض سيارات فيه فلترة حسب السعر والنوع";
export const badShowroom = `<!doctype html><html lang="ar" dir="rtl"><head><title>معرض السيارات</title><script src="https://cdn.tailwindcss.com"></script><link rel="stylesheet" href="missing.css"></head>
<body><header><h1>معرض السيارات</h1><p>تصفح واختر السيارة المناسبة</p></header><main><div class="filters"><label>السعر حتى<input type="range" id="priceRange" min="10000" max="900000" value="900000"></label><label>النوع<select id="carType"><option value="">الكل</option><option value="sedan">سيدان</option><option value="suv">دفع رباعي</option></select></label></div>
<div class="grid"><article class="car-card" data-price="450000" data-type="sedan"><img src="toyota.jpg" alt="Toyota Corolla"><h3>تويوتا كورولا</h3><p>سيدان</p><strong class="price">450,000 ج.م</strong></article>
<article class="car-card" data-price="620000" data-type="suv"><img src="https://example.invalid/hyundai.jpg" alt="Hyundai Tucson"><h3>هيونداي توسان</h3><p>دفع رباعي</p><strong class="price">620,000 ج.م</strong></article>
<article class="car-card" data-price="320000" data-type="sedan"><img src="https://example.invalid/kia.jpg" alt="Kia Cerato"><h3>كيا سيراتو</h3><p>سيدان</p><strong class="price">320,000 ج.م</strong></article>
<article class="car-card" data-price="780000" data-type="suv"><img src="missing.jpg" alt="Nissan X-Trail"><h3>نيسان إكس تريل</h3><p>دفع رباعي</p><strong class="price">780,000 ج.م</strong></article></div></main></body></html>`;

test("bad AI showroom response becomes an offline styled page and retains generated inventory", async () => {
  const result = await generateCoderProject(
    {
      endpoint: "https://example.invalid/chat/completions",
      apiKey: "mock",
      model: "test",
      baseUrl: "https://example.invalid",
    },
    showroomPrompt,
    "New",
    [{ path: "index.html", content: badShowroom }],
    new AbortController().signal,
    async () =>
      Response.json({ choices: [{ message: { content: badShowroom }, finish_reason: "stop" }] }),
  );
  const html = result.files[0].content;
  expect(html).not.toContain("cdn.tailwindcss.com");
  expect(html).not.toContain("missing.css");
  expect(html.match(/src="data:image\/svg\+xml,/g)).toHaveLength(4);
  expect(html).toContain("data-xova-quality");
  expect(html).toContain("data-xova-showroom-filter");
  expect(html).toContain("320,000 ج.م");
  expect(html).toContain("تويوتا كورولا");
  expect(html).toContain("اختيار السيارة الأنسب");
  expect(html).toContain("تواصل معنا");
  expect(html).toContain("لم يُرسل أي طلب");
  expect(html).toContain("<footer>");
  expect(normalizeCoderWebsite(result.files, showroomPrompt)[0].content).toBe(html);
});

test("preserves authored styling and valid local/data assets; preview inlines local svg", () => {
  const css =
    "body{background:black;color:white}main{display:grid;gap:8px}h1{font-size:24px;color:yellow}article{border:1px solid red;padding:12px}img{width:100%;height:auto}footer{background:red;padding:4px}";
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="red"/></svg>';
  const html =
    '<!doctype html><html><head><meta name="viewport" content="width=device-width"><style>' +
    css +
    '</style></head><body><main><h1>Art</h1><img src="images/logo.svg" alt="Logo"><img src="data:image/svg+xml,%3Csvg%3E%3C/svg%3E" alt="Art"></main><footer>End</footer></body></html>';
  const files = [
    { path: "index.html", content: html },
    { path: "images/logo.svg", content: svg },
  ];
  const output = normalizeCoderWebsite(files);
  expect(output[0].content).toBe(html);
  const preview = inlinePreviewImages(output[0].content, output);
  expect(preview).toContain("data:image/svg+xml,%3Csvg");
  expect(preview).not.toContain('src="images/logo.svg"');
});

test("preserves existing source scripts, removes only unavailable styling and repairs srcset", () => {
  const original = "<script>const sample='<img src=\"foo.jpg\">';</script>";
  const html =
    '<html><head><title>Shop</title></head><body><img src="broken.png" srcset="wrong.jpg 2x">' +
    original +
    "</body></html>";
  const output = normalizeCoderWebsite([{ path: "index.html", content: html }])[0].content;
  expect(output).toContain(original);
  expect(output).not.toContain("srcset=");
  expect(output).toContain('src="data:image/svg+xml,');
});
