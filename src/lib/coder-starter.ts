/** Local, deliberately limited starters. They are not custom AI output or real transactions. */
export interface CoderStarter {
  name: string;
  description: string;
  files: Array<{ path: string; content: string }>;
  source: "starter";
}

type Category = "restaurant" | "store" | "portfolio" | "business";

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] ?? character,
  );
}

function findCategory(prompt: string): Category | null {
  if (
    /مطعم|مطاعم|مقه[ىي]|كافيه|كاف[ىي]|منيو|قائمة طعام|restaurant|caf[eé]|diner|food menu/i.test(
      prompt,
    )
  )
    return "restaurant";
  if (/متجر|تسوق|تسوّق|ملابس|سلة|منتجات/i.test(prompt)) return "store";
  if (/e-commerce|ecommerce|store|shop|shopping cart/i.test(prompt)) return "store";
  if (
    /بورتفوليو|معرض أعمال|معرض اعمال|موقع شخصي|سيرة ذاتية|portfolio|personal website/i.test(prompt)
  )
    return "portfolio";
  if (/شركة|مكتب|وكالة|خدمات|business|agency|company|service website/i.test(prompt))
    return "business";
  return null;
}

export function createCoderStarter(
  prompt: string,
  projectName = "",
  language?: "ar" | "en",
): CoderStarter | null {
  const category = findCategory(prompt);
  if (!category) return null;
  const ar = /[\u0600-\u06ff]/.test(prompt)
    ? !/بالإنجليزي|بالانجليزي|in english/i.test(prompt)
    : language === "ar" || /in arabic/i.test(prompt);
  const names: Record<Category, [string, string]> = {
    restaurant: ["مذاق", "Savor"],
    store: ["اختيار", "The Edit"],
    portfolio: ["مساحة إبداع", "Creative Space"],
    business: ["خطوة", "Next Step"],
  };
  const explicitName = prompt
    .match(/(?:باسم|اسمه|إسمه|اسمها|named|called)\s+["']?([^"'\n،,؛.!؟]{2,45})/i)?.[1]
    ?.split(/\s+(?:فيه|ويكون|مع|with|and)\s+/i)[0]
    ?.trim();
  const name = (
    explicitName ||
    (!/^(?:موقع جديد|new website)$/i.test(projectName.trim()) ? projectName.trim() : "") ||
    names[category][ar ? 0 : 1]
  ).slice(0, 60);
  const title = escapeHtml(name);
  const t = (arabic: string, english: string) => (ar ? arabic : english);
  const accent = /أزرق|ازرق|blue/i.test(prompt)
    ? "#1763ae"
    : /أخضر|اخضر|green/i.test(prompt)
      ? "#2d7257"
      : category === "restaurant"
        ? "#a9472e"
        : "#6053ac";
  const dark = category === "restaurant" ? "#252017" : "#20263b";
  const form = (kind: "reservation" | "contact") => {
    const booking = kind === "reservation";
    return `<section id="contact"><div class="panel"><p class="eyebrow">${t("نموذج محلي", "LOCAL DEMO")}</p>
      <h2>${booking ? t("احجز طاولتك", "Reserve a table") : t("تواصل معنا", "Get in touch")}</h2>
      <p>${t("هذا نموذج تجريبي. لا يتم إرسال البيانات أو تأكيد طلب حقيقي.", "This is a demo. No information will be sent and no real request is confirmed.")}</p>
      <form id="demo-form"><label>${t("الاسم", "Name")}<input name="name" required autocomplete="off"></label>
      ${booking ? `<label>${t("التاريخ", "Date")}<input type="date" name="date" required></label><label>${t("الوقت", "Time")}<input type="time" name="time" required></label><label>${t("عدد الضيوف", "Guests")}<select name="guests"><option>2</option><option>3</option><option>4</option><option>6</option></select></label>` : `<label>${t("الرسالة", "Message")}<textarea name="message" required rows="3"></textarea></label>`}
      <button class="button" type="submit">${booking ? t("تجربة الحجز", "Try reservation") : t("تجربة الإرسال", "Try submitting")}</button>
      <output id="form-result" role="status" aria-live="polite"></output></form></div></section>`;
  };
  const categories = {
    restaurant: [t("أطباق رئيسية", "Mains"), t("مقبلات", "Starters"), t("حلويات", "Desserts")],
    store: [t("ملابس", "Clothing"), t("إكسسوارات", "Accessories"), t("أحذية", "Shoes")],
    portfolio: [t("التصميم", "Design"), t("التطوير", "Development"), t("الهوية", "Branding")],
    business: [t("الخدمات", "Services"), t("الاستشارات", "Consulting"), t("الدعم", "Support")],
  }[category];
  const data: Array<[string, string, number, number, string]> =
    category === "restaurant"
      ? [
          [
            t("دجاج مشوي بالأعشاب", "Herb grilled chicken"),
            t("مع خضروات موسمية وصلصة الليمون", "Seasonal vegetables and lemon sauce"),
            160,
            0,
            "01",
          ],
          [
            t("سلطة البحر المتوسط", "Mediterranean salad"),
            t("خضروات طازجة وزيت الزيتون", "Fresh greens and olive oil"),
            85,
            1,
            "02",
          ],
          [
            t("باستا كريمية", "Creamy pasta"),
            t("صلصة الفطر والبارميزان", "Mushroom sauce and parmesan"),
            135,
            0,
            "03",
          ],
          [t("تشيز كيك", "Cheesecake"), t("مع صلصة التوت", "With berry sauce"), 75, 2, "✿"],
        ]
      : category === "store"
        ? [
            [
              t("قميص أساسي", "Everyday shirt"),
              t("مقاس مريح للاستخدام اليومي", "A comfortable everyday fit"),
              180,
              0,
              "01",
            ],
            [
              t("حقيبة قماش", "Canvas bag"),
              t("خفيفة وعملية", "Lightweight and practical"),
              120,
              1,
              "02",
            ],
            [
              t("حذاء كاجوال", "Casual shoes"),
              t("تصميم مريح وعصري", "Comfortable modern design"),
              280,
              2,
              "03",
            ],
            [
              t("جاكيت خفيف", "Light jacket"),
              t("طبقة أنيقة لكل يوم", "A versatile everyday layer"),
              320,
              0,
              "04",
            ],
          ]
        : category === "portfolio"
          ? [
              [
                t("مشروع واجهة", "Interface project"),
                t("مثال لواجهة رقمية متجاوبة", "Example responsive interface"),
                0,
                0,
                "01",
              ],
              [
                t("تطبيق ويب", "Web application"),
                t("مثال لمشروع تطوير", "Example development project"),
                0,
                1,
                "02",
              ],
              [
                t("هوية بصرية", "Visual identity"),
                t("مثال لتصميم العلامة", "Example brand identity"),
                0,
                2,
                "03",
              ],
            ]
          : [
              [
                t("خدمات مخصصة", "Tailored services"),
                t("وصف قابل للتعديل للخدمة", "Editable service description"),
                0,
                0,
                "01",
              ],
              [
                t("تخطيط واستشارات", "Planning and consulting"),
                t("مثال لحلول عملية", "Example practical solutions"),
                0,
                1,
                "02",
              ],
              [
                t("متابعة وتطوير", "Support and improvement"),
                t("وصف تجريبي للدعم", "Example support description"),
                0,
                2,
                "03",
              ],
            ];
  const currency =
    /دولار|\$|usd/i.test(prompt) || !ar ? "$" : /ريال|sar/i.test(prompt) ? "ر.س" : "ج.م";
  const items = data
    .map(
      ([label, detail, price, group, mark]) =>
        `<article class="card" data-category="${group}"><div class="visual" aria-hidden="true">${mark}</div><div class="card-body"><p class="eyebrow">${categories[group]}</p><h3>${label}</h3><p>${detail}</p>${price ? `<strong>${price} ${currency}</strong>` : ""}${category === "store" ? `<button class="button secondary add" data-price="${price}" type="button">${t("أضف للسلة", "Add to cart")}</button>` : ""}</div></article>`,
    )
    .join("");
  const sectionName =
    category === "restaurant"
      ? t("قائمة الطعام", "Our menu")
      : category === "store"
        ? t("المنتجات", "Explore products")
        : category === "portfolio"
          ? t("أعمال مختارة", "Selected work")
          : t("خدماتنا", "Our services");
  const tagline =
    category === "restaurant"
      ? t("مذاق مميز. تجربة بسيطة.", "Good food. A memorable experience.")
      : category === "store"
        ? t("اختيارات يومية بتصميم عصري.", "Everyday essentials, thoughtfully selected.")
        : category === "portfolio"
          ? t("أفكار تتحول إلى أعمال.", "Ideas turned into thoughtful work.")
          : t("حلول عملية لأهداف واضحة.", "Practical solutions for clear goals.");
  const cta =
    category === "restaurant"
      ? t("احجز طاولة", "Reserve a table")
      : category === "store"
        ? t("تصفح المنتجات", "Browse products")
        : t("تواصل معنا", "Get in touch");
  const target = category === "store" ? "#items" : "#contact";
  const description = t(
    "تم إنشاء قالب مبدئي محلي قابل للتعديل والتنزيل. هذه ليست نتيجة توليد الذكاء الاصطناعي.",
    "A local, editable and downloadable starter was created. This is not custom AI-generated output.",
  );
  const html = `<!doctype html>
<html lang="${ar ? "ar" : "en"}" dir="${ar ? "rtl" : "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>
:root{--accent:${accent};--ink:${dark};--paper:#faf8f4;--muted:#69645e}*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.65 system-ui,sans-serif}a{color:inherit;text-decoration:none}button,input,select,textarea{font:inherit}header{padding:1rem max(5%,calc((100% - 1080px)/2));display:flex;gap:1rem;justify-content:space-between;align-items:center;flex-wrap:wrap;border-bottom:1px solid #e4dfd6;background:#fff}nav{display:flex;gap:1rem;flex-wrap:wrap}nav a:hover{text-decoration:underline}.brand{font-size:1.3rem;font-weight:800}.hero{background:var(--ink);color:white;padding:4.5rem max(5%,calc((100% - 1080px)/2));min-height:300px;display:grid;align-content:center}.hero h1{font-size:clamp(2rem,7vw,4.5rem);line-height:1.05;margin:.7rem 0}.hero p{max-width:38rem}.eyebrow{font-size:.77rem;text-transform:uppercase;letter-spacing:.07em;font-weight:750;color:var(--muted)}.hero .eyebrow{color:#e8dcd1}.button{display:inline-flex;align-items:center;justify-content:center;background:var(--accent);color:white;border:0;border-radius:9px;padding:.75rem 1.15rem;font-weight:700;cursor:pointer;text-decoration:none;width:max-content;max-width:100%}.button:hover{filter:brightness(.85)}.secondary{background:var(--ink);margin-top:.65rem}main{max-width:1080px;margin:auto;padding:1rem 5% 3rem}section{padding:2rem 0}h2{font-size:clamp(1.6rem,4vw,2.35rem);line-height:1.2;margin:0 0 .8rem}.filters{display:flex;gap:.5rem;flex-wrap:wrap;margin:1.25rem 0}.filters button{background:white;border:1px solid #cfc8bf;color:var(--ink);border-radius:999px;padding:.45rem .85rem;cursor:pointer}.filters button[aria-pressed="true"]{background:var(--ink);color:white}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:1rem}.card{background:white;border:1px solid #e4dfd6;border-radius:14px;overflow:hidden}.card[hidden]{display:none}.visual{height:115px;background:linear-gradient(130deg,var(--ink),var(--accent));color:white;display:grid;place-items:center;font-size:2rem}.card-body{padding:1rem}.card h3{margin:.3rem 0}.card p{margin:.3rem 0 .65rem}.panel{background:white;border:1px solid #e4dfd6;border-radius:16px;padding:clamp(1rem,4vw,2rem)}form{display:grid;gap:.7rem;max-width:500px}label{font-weight:650;display:grid;gap:.25rem}input,textarea,select{width:100%;border:1px solid #bdb5ac;border-radius:7px;padding:.65rem;background:white;color:var(--ink)}output{font-weight:700;color:var(--accent)}footer{border-top:1px solid #e4dfd6;padding:1.3rem 5%;text-align:center;color:var(--muted)}.demo{padding:.55rem 5%;background:#fff0d2;color:#704616;font-size:.85rem;text-align:center}*:focus-visible{outline:3px solid var(--accent);outline-offset:3px}@media(max-width:480px){.hero{padding-block:3rem}header{align-items:flex-start}nav{font-size:.9rem}}
</style></head><body><div class="demo">${t("قالب مبدئي محلي • كل البيانات والأسعار نموذج للعرض فقط", "Local starter • All content and prices are examples")}</div>
<header><a class="brand" href="#">${title}</a><nav aria-label="${t("التنقل", "Navigation")}"><a href="#items">${sectionName}</a>${category !== "store" ? `<a href="#contact">${cta}</a>` : `<a href="#cart">${t("السلة", "Cart")}</a>`}</nav></header>
<div class="hero"><p class="eyebrow">${title}</p><h1>${tagline}</h1><p>${t("اكتشف التفاصيل واجعل الموقع نقطة انطلاق لمشروعك.", "Explore this layout as a starting point for your project.")}</p><a class="button" href="${target}">${cta}</a></div>
<main><section id="items"><h2>${sectionName}</h2><p>${t("محتوى تجريبي قابل للتعديل.", "Editable example content.")}</p><div class="filters" aria-label="${t("تصفية العناصر", "Filter items")}"><button type="button" data-filter="all" aria-pressed="true">${t("الكل", "All")}</button>${categories.map((label, i) => `<button type="button" data-filter="${i}" aria-pressed="false">${label}</button>`).join("")}</div><div class="grid">${items}</div></section>
${category === "store" ? `<section id="cart"><div class="panel"><h2>${t("سلة التسوق التجريبية", "Demo shopping cart")}</h2><output id="cart-total" aria-live="polite">0 ${currency}</output><p>${t("لا توجد عملية دفع حقيقية.", "No actual payment is processed.")}</p><button type="button" class="button" id="clear-cart">${t("إفراغ السلة", "Clear cart")}</button></div></section>` : form(category === "restaurant" ? "reservation" : "contact")}
</main><footer>${title} · ${t("مشروع HTML تجريبي قابل للتعديل", "Editable HTML starter project")}</footer>
<script>
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('[data-filter]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));document.querySelectorAll('[data-category]').forEach(card=>{card.hidden=button.dataset.filter!=='all'&&card.dataset.category!==button.dataset.filter})}));
const form=document.getElementById('demo-form');if(form)form.addEventListener('submit',e=>{e.preventDefault();document.getElementById('form-result').textContent=${JSON.stringify(t("تمت تجربة النموذج محليًا فقط. لم يُرسل أي طلب.", "Local demo completed. No request was sent."))}});
let total=0;const cart=document.getElementById('cart-total');const update=()=>{if(cart)cart.textContent=total.toLocaleString()+" "+${JSON.stringify(currency)}};document.querySelectorAll('.add').forEach(button=>button.addEventListener('click',()=>{total+=Number(button.dataset.price);update()}));document.getElementById('clear-cart')?.addEventListener('click',()=>{total=0;update()});
</script></body></html>`;
  return { name, description, files: [{ path: "index.html", content: html }], source: "starter" };
}
