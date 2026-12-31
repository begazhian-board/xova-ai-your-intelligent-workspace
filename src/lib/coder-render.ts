import { art, interactions, stylesheet } from "./coder-assets";
import { specPath, type SiteSpec, type SiteSection } from "./coder-spec";

const escape = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export function renderSite(spec: SiteSpec) {
  const ar = spec.lang === "ar";
  const t = (arabic: string, english: string) => (ar ? arabic : english);
  const files: { path: string; content: string }[] = [];
  const currency = escape(spec.currency);
  const cart = spec.features.includes("cart");
  const catalog = spec.sections.find((s) => s.kind === "catalog")?.items ?? [];
  const action = spec.sections.find((s) => s.kind === "register" || s.kind === "booking");
  const first =
    spec.sections.find((s) => s.kind === "catalog" || s.kind === "work" || s.kind === "services") ??
    spec.sections[0]!;
  const disclaimer = t(
    "بيانات ورسوم توضيحية · نسخة تجريبية محلية بلا إرسال أو دفع حقيقي",
    "Sample data and illustrations · Local demo only. No submissions or real payments.",
  );
  function illustration(i: number) {
    const path = `assets/illustration-${i}.svg`;
    if (!files.some((f) => f.path === path)) files.push({ path, content: art(spec, i) });
    return `<img src="${path}" alt="" width="480" height="320" style="height:auto">`;
  }
  const option = (text: string) => `<option>${escape(text)}</option>`;
  function form(s: SiteSection) {
    const choose = action === s && catalog.length > 0;
    return `<form class="demo" autocomplete="off"><small>${disclaimer}</small>
 ${choose ? `<label>${t("الاختيار", "Selection")}<select id="choice" required>${catalog.map((i) => option(i.title)).join("")}</select></label>` : ""}
 <label>${t("الاسم", "Name")}<input required minlength="2" maxlength="70"></label>
 <label>${t("البريد الإلكتروني", "Email")}<input required type="email" maxlength="120"></label>
 ${s.kind === "booking" ? `<label>${t("التاريخ", "Date")}<input required type="date"></label>` : ""}
 <label>${t("الرسالة", "Message")}<textarea rows="3" maxlength="900" ${s.kind === "contact" ? "required" : ""}></textarea></label>
 <button>${t("تجربة النموذج", "Test form")}</button><output aria-live="polite"></output></form>`;
  }
  function controls() {
    return `<form id="filters"><label>${t("بحث", "Search")}<input type="search" id="query"></label>
 <label>${t("النوع", "Category")}<select id="category"><option value="">${t("الكل", "All")}</option>${[...new Set(catalog.map((i) => i.tag ?? t("عام", "General")))].map(option).join("")}</select></label>
 <label>${t("أقصى سعر", "Maximum price")} (${currency})<input id="price" min="0" step="any" type="number"></label>
 <button type="reset">${t("إعادة ضبط", "Reset")}</button><output id="resultCount" aria-live="polite"></output></form>`;
  }
  function section(s: SiteSection) {
    const product = s.kind === "catalog";
    const faq = s.kind === "faq";
    const items = (s.items ?? [])
      .map((i, index) => {
        const title = escape(i.title),
          detail = escape(i.detail);
        if (faq) return `<details><summary>${title}</summary><p>${detail}</p></details>`;
        return `<article ${product ? `data-product data-price="${i.price ?? ""}" data-tag="${escape(i.tag ?? t("عام", "General"))}"` : ""}>
 ${product || s.kind === "work" ? illustration(1 + (index % 6)) : ""}
 <small>${i.tag ? escape(i.tag) : String(index + 1).padStart(2, "0")}</small>
 <h3>${title}</h3><p>${detail}</p>
 <div class="row">
 ${i.price !== undefined ? `<strong>${i.price.toLocaleString(ar ? "ar-EG" : "en-US")} ${currency}</strong>` : ""}
 ${product && cart ? `<button data-add>${t("أضف للسلة", "Add to cart")}</button>` : ""}
 ${product && action ? `<a class="btn" href="#${action.kind}" data-select="${title}">${escape(action.title)}</a>` : ""}
 </div></article>`;
      })
      .join("");
    return `<section id="${s.kind}"><h2>${escape(s.title)}</h2>
 ${s.kind === "reviews" ? `<p>${t("آراء توضيحية وليست شهادات حقيقية", "Illustrative reviews, not real testimonials")}</p>` : ""}
 ${s.text ? `<p>${escape(s.text)}</p>` : ""}
 ${product && spec.features.includes("filter") ? controls() : ""}
 ${items ? `<div class="${faq ? "questions" : "grid"}">${items}</div>` : ""}
 ${["contact", "register", "booking"].includes(s.kind) ? form(s) : ""}</section>`;
  }
  const link = (s: SiteSection, cls = "") =>
    `<a class="${cls}" href="#${s.kind}">${escape(s.title)}</a>`;
  const html = `<!doctype html>
<html lang="${spec.lang}" dir="${ar ? "rtl" : "ltr"}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; form-action 'none'; base-uri 'none'">
<title>${escape(spec.name)}</title><link rel="stylesheet" href="styles.css"></head>
<body class="${spec.layout}"><div class="wrap">
<header id="top"><strong>${escape(spec.name)}</strong><nav>${spec.sections.map((s) => link(s)).join("")}</nav>
${cart ? `<button id="open">${t("السلة", "Cart")} (<span id="count">0</span>)</button>` : ""}</header>
<main><section class="hero"><div><span class="badge">${t("عرض تجريبي", "Demo site")}</span><h1>${escape(spec.headline)}</h1>
<p>${escape(spec.intro)}</p><div class="actions">${link(first, "btn")}${action && first !== action ? link(action) : ""}</div></div>
${illustration(0)}</section>${spec.sections.map(section).join("\n")}</main>
<footer><span>${disclaimer}</span><a href="#top">${t("للأعلى", "Back to top")} ↑</a></footer></div>
${cart ? `<dialog id="basket" data-currency="${currency}"><h2>${t("سلة المشتريات", "Your cart")}</h2><ul id="lines"></ul><strong id="total"></strong><p>${disclaimer}</p><form method="dialog"><button>${t("متابعة التسوق", "Continue shopping")}</button></form></dialog>` : ""}
<script src="script.js"></script></body></html>`;
  return {
    name: spec.name,
    description: t(
      "تم بناء موقع ثابت ببيانات توضيحية. النماذج والسلة محلية فقط، دون خادم أو دفع أو تسجيل حقيقي.",
      "Static demo with sample data. Forms and cart run locally. No backend, real payments or account creation.",
    ),
    files: [
      { path: "index.html", content: html },
      { path: "styles.css", content: stylesheet(spec) },
      { path: "script.js", content: interactions },
      { path: specPath, content: JSON.stringify(spec, null, 2) },
      ...files,
    ],
  };
}
