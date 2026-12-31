/** Pure, offline quality guard shared by generated source and the sandboxed preview. */
export interface WebsiteFile {
  path: string;
  content: string;
}

const IMG_TAG = /<img\b(?:[^"'>]|"[^"]*"|'[^']*')*>/gi;
const RAW_HTML = /<!--[\s\S]*?-->|<(script|style|textarea)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const CAR_TOPIC =
  /معرض\s*سيارات|السيارات|سيارات|car\s*(?:showroom|dealer|listing|inventory)|vehicle\s*(?:showroom|dealer|listing)|automotive/i;

function attr(tag: string, name: string) {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return match?.[1] ?? match?.[2] ?? match?.[3] ?? "";
}
function removeAttr(tag: string, name: string) {
  return tag.replace(new RegExp(`\\s${name}\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s>]+)`, "gi"), "");
}
function setAttr(tag: string, name: string, value: string) {
  const cleaned = removeAttr(tag, name);
  return cleaned.replace(
    /\s*\/?\s*>$/,
    (end) => ` ${name}="${value.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"${end}`,
  );
}
function mapMarkup(html: string, mapper: (markup: string) => string) {
  let result = "";
  let last = 0;
  for (const match of html.matchAll(RAW_HTML)) {
    result += mapper(html.slice(last, match.index)) + match[0];
    last = match.index + match[0].length;
  }
  return result + mapper(html.slice(last));
}
function relativeAsset(value: string, pagePath: string) {
  const raw = value.split(/[?#]/)[0] ?? "";
  if (!raw || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(raw)) return null;
  const parts = raw.startsWith("/") ? [] : pagePath.split("/").slice(0, -1);
  for (const segment of raw.split("/")) {
    if (!segment || segment === ".") continue;
    if (segment === "..") parts.pop();
    else parts.push(segment);
  }
  return parts.join("/");
}

function imageData(svg: string) {
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

/** Purposeful, original vector illustrations, not purported photographs of vehicles. */
export function websiteIllustration(label: string, car: boolean, index = 0) {
  let seed = index + 17;
  for (const character of label) seed = (seed * 31 + character.charCodeAt(0)) >>> 0;
  const palettes = [
    ["#102e45", "#397ca8", "#e7f0f8"],
    ["#342338", "#b25a6e", "#f6e4eb"],
    ["#173c35", "#3a937b", "#e4f2ec"],
    ["#302a25", "#c28349", "#f5eadb"],
  ];
  const [dark, accent, pale] = palettes[seed % palettes.length]!;
  const artwork = car
    ? `<ellipse cx="360" cy="326" rx="265" ry="23" fill="#0b1624" opacity=".18"/><path d="M104 245 Q124 203 185 194 L235 139 Q253 119 288 119 H426 Q471 121 507 153 L554 194 Q615 199 635 240 L647 278 Q647 298 619 301 H106 Q77 299 77 276 L79 259 Q84 250 104 245Z" fill="${accent}" stroke="${dark}" stroke-width="4"/><path d="M224 193 260 145 Q270 135 289 135 H348 V193ZM363 135H426Q458 137 484 159L521 193H363Z" fill="${dark}" opacity=".9"/><path d="M106 245H178M563 245H633" stroke="#fff" stroke-opacity=".8" stroke-width="12" stroke-linecap="round"/><path d="M205 231H529" stroke="#fff" stroke-opacity=".27" stroke-width="4" stroke-linecap="round"/><circle cx="192" cy="294" r="46" fill="#161d29"/><circle cx="192" cy="294" r="26" fill="#b7c5d0"/><circle cx="531" cy="294" r="46" fill="#161d29"/><circle cx="531" cy="294" r="26" fill="#b7c5d0"/><path d="M377 213h42" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>`
    : `<circle cx="513" cy="110" r="74" fill="${accent}" opacity=".8"/><path d="M0 350 210 124 348 272 455 192 720 400H0Z" fill="${dark}" opacity=".86"/><path d="M0 400 280 235 408 347 555 280 720 400Z" fill="${accent}" opacity=".75"/><rect x="85" y="86" width="130" height="86" rx="16" fill="white" opacity=".55"/>`;
  return imageData(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 400"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="${pale}"/><stop offset="1" stop-color="#fdfefe"/></linearGradient></defs><rect width="720" height="400" fill="url(#bg)"/><circle cx="604" cy="72" r="125" fill="${accent}" opacity=".08"/><path d="M0 342H720" stroke="${accent}" opacity=".14"/>${artwork}<text x="680" y="378" text-anchor="end" font-family="sans-serif" font-size="13" fill="${dark}" opacity=".65">ILLUSTRATION</text></svg>`,
  );
}

function usableImage(src: string, pagePath: string, files: Map<string, string>) {
  if (/^data:image\/(?:svg\+xml|png|jpe?g|gif|webp|avif)(?:[;,])/i.test(src)) return true;
  const relative = relativeAsset(src, pagePath);
  return Boolean(
    relative && /\.(?:svg|png|jpe?g|gif|webp|avif)$/i.test(relative) && files.has(relative),
  );
}

const DETAILS_STYLE = `
.xq-details{width:min(1100px,92%);margin:2rem auto}.xq-section{background:#fff;border:1px solid #dce5ef;border-radius:18px;padding:clamp(18px,4vw,32px);color:#132638;margin:1.25rem 0;line-height:1.7;box-shadow:0 5px 18px #18324a0a}.xq-section h2{font-size:clamp(1.45rem,4vw,2rem);line-height:1.25;margin:.45rem 0 .85rem}.xq-kicker{font-weight:750;font-size:.78rem;letter-spacing:.05em;color:#2268b1}.xq-info-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:14px;margin-top:1rem}.xq-info-grid article{border:1px solid #dce5ef;border-radius:12px;background:#eef3f9;padding:16px}.xq-info-grid h3{margin:0 0 .5rem}.xq-contact-form{display:grid;gap:.8rem;max-width:640px}.xq-contact-form label{display:grid;gap:.3rem;font-weight:650}.xq-contact-form input,.xq-contact-form textarea{width:100%;padding:.65rem;border:1px solid #b8c9da;border-radius:8px;background:#fff;color:#132638;font:inherit}.xq-contact-form button{width:max-content;max-width:100%;padding:.65rem 1rem;border:0;background:#2268b1;color:#fff;border-radius:8px;font:inherit;cursor:pointer}.xq-contact-form output{color:#2268b1;font-weight:650}
`;

const BASE_STYLE = `
@layer xova-quality {
:root{--xq-ink:#132638;--xq-blue:#2268b1;--xq-bg:#eef3f9;--xq-line:#dce5ef;--xq-muted:#50627a;color-scheme:light}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--xq-bg);color:var(--xq-ink);font:clamp(14px,1.35vw,16px)/1.65 system-ui,-apple-system,"Segoe UI",Arial,sans-serif;min-height:100vh}
body>h1,body>h2,body>p{max-width:min(1100px,92%);margin-inline:auto}
header,.header,.site-header,.navbar{background:linear-gradient(120deg,#132638,#214f78);color:white;padding:clamp(18px,4vw,40px) max(4%,calc((100% - 1100px)/2));margin:0 0 1.2rem}
header a,.header a,.site-header a,.navbar a{color:inherit;text-decoration:none}
nav,.nav{display:flex;align-items:center;gap:1.2rem;flex-wrap:wrap}
nav a:hover{text-decoration:underline}
h1,h2,h3,h4{line-height:1.28;letter-spacing:-.025em;margin:0 0 .65em;font-weight:750}
h1{font-size:clamp(2rem,5vw,3.2rem)}
h2{font-size:clamp(1.45rem,3vw,2rem)}
h3{font-size:1.15rem}
p{margin:.35em 0 .9em}
main,.container,.wrapper,.content,.main-content{width:min(1100px,92%);margin-inline:auto}
main{padding-block:1rem 2.6rem}
section{margin-block:1.2rem 2rem}
.hero,.banner,.intro{background:linear-gradient(120deg,#132638,#286da1);color:white;padding:clamp(24px,5vw,56px);border-radius:18px;margin-block:1rem 1.5rem}
.filters,.filter,.filter-container,.filter-panel,.filter-section,.filter-bar,#filter,#filters,#filterForm,#filter-form,[class*="filter-container"],[data-xova-filters]{background:white;border:1px solid var(--xq-line);border-radius:15px;padding:clamp(13px,3vw,23px);box-shadow:0 5px 18px #18324a0a;margin-block:1rem;display:flex;align-items:center;flex-wrap:wrap;gap:clamp(.75rem,2vw,1.4rem)}
label{font-weight:650;display:inline-flex;flex-direction:column;gap:.35rem}
input,select,textarea,button{font:inherit}
input:not([type=range]):not([type=checkbox]):not([type=radio]),select,textarea{border:1px solid #b8c9da;border-radius:9px;background:#fff;color:var(--xq-ink);padding:.58rem .75rem;max-width:100%;min-height:42px}
input[type=range]{accent-color:var(--xq-blue);max-width:100%}
button,.button,.btn,[role=button]{border:0;border-radius:9px;background:var(--xq-blue);color:white;padding:.6rem 1rem;cursor:pointer;font-weight:650;max-width:100%}
button:hover,.button:hover,.btn:hover{filter:brightness(.93)}
a{color:var(--xq-blue)}
img{max-width:100%;height:auto;vertical-align:middle}
.grid,.cards,.car-grid,.cars-grid,.car-list,.car-container,.cars-container,.vehicle-grid,.vehicle-list,.product-grid,.product-list,#cars,#car-list,#carList,#carContainer,#car-container,[data-xova-grid]{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,235px),1fr));gap:1rem;align-items:start;margin-block:1rem}
article,.card,.car,.car-card,.car-item,.vehicle-card,.vehicle-item,.product-card,[data-xova-card]{background:white;border:1px solid var(--xq-line);border-radius:15px;overflow:hidden;padding:1rem;box-shadow:0 6px 20px #20395010;min-width:0}
article img,.card img,.car img,.car-card img,.car-item img,.vehicle-card img,.product-card img,[data-xova-card] img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px;margin-bottom:.9rem;background:#e9eff6}
.price,.car-price,.product-price,[data-price-label]{color:var(--xq-blue);font-weight:750;font-size:1.08rem}
footer,.footer{background:#132638;color:#dce8f5;padding:1.5rem 4%;text-align:center;margin-top:2rem}
footer a,.footer a{color:inherit}
.hidden,[hidden]{display:none!important}
.flex{display:flex}.flex-wrap{flex-wrap:wrap}.flex-col{flex-direction:column}.items-center{align-items:center}.justify-between{justify-content:space-between}.gap-2{gap:.5rem}.gap-4{gap:1rem}.gap-6{gap:1.5rem}.rounded-lg,.rounded-xl{border-radius:15px}.shadow,.shadow-lg{box-shadow:0 6px 20px #20395010}.bg-white{background:white}.p-4{padding:1rem}.p-6{padding:1.5rem}.text-center{text-align:center}.mx-auto{margin-inline:auto}.w-full{width:100%}
*:focus-visible{outline:3px solid #8ab5ff;outline-offset:3px}
@media(max-width:560px){.grid,.cards,.car-grid,.cars-grid,.car-list,.car-container,.cars-container,.vehicle-grid,.vehicle-list,.product-grid,.product-list,#cars,#car-list,#carList,#carContainer,#car-container,[data-xova-grid]{grid-template-columns:1fr}nav,.filters,.filter,.filter-container,[data-xova-filters]{align-items:stretch;gap:.75rem}header{padding:1.3rem 4%}main{padding-block:.6rem 2rem}}
}`;

function cssHasDesign(css: string) {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, "").match(/\{[^{}]*:[^{}]*\}/g) ?? [];
  const useful = rules.filter((rule) =>
    /(?:background|color|font-size|padding|margin|border|display|gap|width|height|grid-template|box-shadow)\s*:/i.test(
      rule,
    ),
  );
  return (
    useful.length >= 6 &&
    /(?:grid-template|display\s*:\s*(?:grid|flex)|max-width)\s*:?/i.test(css) &&
    /(?:background|border-radius|box-shadow)\s*:/i.test(css)
  );
}

function cleanCss(css: string, pagePath: string, files: Map<string, string>, car: boolean) {
  return css
    .replace(/@import\s+(?:url\([^)]*\)|["'][^"']*["'])\s*[^;]*;/gi, (rule) =>
      /(?:https?:|\/\/)/i.test(rule) ? "" : rule,
    )
    .replace(/url\(\s*(["']?)(.*?)\1\s*\)/gi, (original, _quote: string, src: string) => {
      if (!src || /^data:|^#/i.test(src)) return original;
      const local = relativeAsset(src, pagePath);
      if (local && files.has(local)) return original;
      // No unavailable background-image assets or invented photo URLs.
      if (/(?:https?:|\/\/)|\.(?:svg|png|jpe?g|gif|webp|avif)(?:[?#]|$)/i.test(src)) {
        return `url("${websiteIllustration(src, car)}")`;
      }
      return original;
    });
}

function insertHead(html: string, content: string) {
  return html.replace(/<head\b[^>]*>/i, (tag) => tag + "\n" + content + "\n");
}
function insertBodyEnd(html: string, content: string) {
  return html.replace(/<\/body\s*>/i, content + "\n</body>");
}

function carFilterScript() {
  return String.raw`<script data-xova-showroom-filter>
(function(){
function setup(){
  const number = value => { const cleaned=String(value??'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[^0-9.]/g,''); return cleaned?Number(cleaned):NaN; };
  const normalize = value => String(value??'').toLowerCase().trim().replace(/[\s_-]+/g,'');
  const types=[['suv','دفعرباعي','اسيوفي','رباعي'],['sedan','سيدان'],['hatchback','هاتشباك','هاتش'],['sport','رياضي','كوبيه','coupe'],['truck','بيكاب','بيكأب','pickup','شاحنة'],['electric','كهربائي'],['luxury','فاخرة','فاخر']];
  const key = value => {const s=normalize(value);const group=types.find(g=>g.some(v=>s.includes(v)));return group?group[0]:s;};
  const priceOf = el => { const explicit=el.dataset.price??el.querySelector('[data-price]')?.dataset.price; if(explicit!=null&&Number.isFinite(number(explicit))) return number(explicit);
    const price=el.querySelector('.price,.car-price,.vehicle-price,[class*="price"],[id*="price"]'); if(price&&Number.isFinite(number(price.textContent)))return number(price.textContent);
    const text=el.textContent??'';const m=text.match(/([٠-٩۰-۹0-9][٠-٩۰-۹0-9,،٬.\s]*)\s*(?:ج\.?م|جنيه|EGP|USD|SAR|ر\.?س|دولار|ريال|د\.?إ|AED|\$)|\$\s*([0-9,.]+)/i);return m?number(m[1]??m[2]):NaN; };
  let cards=Array.from(document.querySelectorAll('.car-card,.car-item,.vehicle-card,.vehicle-item,.card,article,[data-price]')).filter(el=>el.querySelector('img,h2,h3,h4')&&Number.isFinite(priceOf(el)));
  if(cards.length<2){for(const image of document.querySelectorAll('img')){let el=image.parentElement;while(el&&el!==document.body){if(el.querySelector('h2,h3,h4')&&Number.isFinite(priceOf(el))){cards.push(el);break}el=el.parentElement}}}
  cards=[...new Set(cards)].filter(el=>!cards.some(other=>other!==el&&el.contains(other)));
  if(cards.length<2)return;
  const inputs=[...document.querySelectorAll('input[type="range"],input[type="number"]')];
  const priceInputs=inputs.filter(input=>input.type==='range'||/price|cost|سعر/i.test([input.id,input.name,input.getAttribute('aria-label')].join(' ')));
  const min=priceInputs.find(input=>/min|from|أدنى|اقل/i.test(input.id+' '+input.name));
  const max=priceInputs.find(input=>/max|to|أقصى|اكبر/i.test(input.id+' '+input.name))??priceInputs.find(input=>input!==min);
  const select=[...document.querySelectorAll('select')].find(el=>/type|kind|category|نوع|فئة/i.test(el.id+' '+el.name+' '+(el.getAttribute('aria-label')??'')))??document.querySelector('select');
  if(!min&&!max&&!select)return;
  const parent=cards[0].parentElement;if(parent&&cards.every(el=>el.parentElement===parent))parent.setAttribute('data-xova-grid','');
  cards.forEach(card=>card.setAttribute('data-xova-card',''));
  const filterParent=(max??min??select)?.closest('.filters,.filter,.filter-container,.filter-section,.filter-panel,form')??(max??min??select)?.parentElement?.parentElement;
  filterParent?.setAttribute('data-xova-filters','');
  function filter(){
    const bottom=min?number(min.value):0,top=max?number(max.value):Infinity,selected=select?select.options[select.selectedIndex]:null;
    const value=selected?selected.value:'', label=selected?selected.textContent??'':'';
    const all=!value||/^(?:all|any|كل|الكل|جميع|الجميع|كلالأنواع|جميعالأنواع)$/i.test(normalize(value))||/الكل|جميع|كل الأنواع|all types/i.test(label);
    for(const card of cards){
      const price=priceOf(card), rawType=card.dataset.type??card.dataset.category??card.querySelector('[data-type]')?.dataset.type??card.querySelector('.type,.car-type,.vehicle-type,[class*="type"]')?.textContent??card.textContent??'';
      const typeMatches=all||key(rawType)===key(value)||key(rawType)===key(label)||normalize(rawType).includes(normalize(value))||normalize(rawType).includes(normalize(label));
      const show=(!Number.isFinite(bottom)||price>=bottom)&&(!Number.isFinite(top)||price<=top)&&typeMatches;
      card.hidden=!show;
      if(show&&card.style.display==='none')card.style.removeProperty('display');
    }
  }
  for(const control of [min,max,select])if(control){control.addEventListener('input',()=>queueMicrotask(filter));control.addEventListener('change',()=>queueMicrotask(filter));}
  // Retain original result on load; user interactions trigger the resilient local filter.
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup();
})();
</script>`;
}

function showroomDetails(html: string, prompt: string) {
  const text = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ");
  const ar = /[\u0600-\u06ff]/.test(prompt || text);
  const t = (arabic: string, english: string) => (ar ? arabic : english);
  const additions: string[] = [];
  if (!/data-xova-showroom-intro/i.test(html) && text.trim().split(/\s+/).length < 100) {
    additions.push(
      `<section data-xova-showroom-intro class="xq-section"><div class="xq-kicker">${t("دليل اختيار السيارة", "CAR BUYING GUIDE")}</div><h2>${t("اختيار السيارة الأنسب يبدأ بالمقارنة", "Find a car that suits your everyday needs")}</h2><p>${t("استخدم مرشحات السعر والنوع لمقارنة السيارات المعروضة، وراجع مواصفات كل سيارة مثل المساحة والاستهلاك وتجهيزات الأمان. الأسعار والمواصفات المعروضة في هذه النسخة للتوضيح ويمكن تعديلها قبل النشر.", "Use the price and vehicle-type filters to compare listings. Check space, fuel use, and safety features before choosing a vehicle. Prices and specifications shown in this sample can be edited before publishing.")}</p><div class="xq-info-grid"><article><h3>${t("قارن ضمن ميزانيتك", "Compare within your budget")}</h3><p>${t("اضبط الحد الأقصى للسعر واستعرض الفئات المتاحة. تذكّر أن تكاليف التسجيل والصيانة والتأمين قد تختلف.", "Adjust the price ceiling to explore categories. Registration, maintenance and insurance costs may vary.")}</p></article><article><h3>${t("اختر نوع يناسب استخدامك", "Choose the right vehicle type")}</h3><p>${t("السيدان عملية للتنقل اليومي، والسيارات العائلية توفر مساحة إضافية، والسيارات الرياضية تناسب من يفضل الأداء.", "Sedans suit daily commutes, family vehicles offer extra space, and sports cars appeal to performance-focused drivers.")}</p></article><article><h3>${t("تحقق قبل اتخاذ القرار", "Check before committing")}</h3><p>${t("اطلب تفاصيل الحالة وسجل الصيانة ومواصفات الأمان قبل الحجز أو اتخاذ قرار الشراء.", "Ask about condition, service history and safety specifications before booking or buying.")}</p></article></div></section>`,
    );
  }
  if (
    !/<(?:section|div|footer|form)\b[^>]*(?:id|class)\s*=\s*["'][^"']*(?:contact|contact-us|inquiry|enquir)/i.test(
      html,
    ) &&
    !/تواصل معنا|اتصل بنا|contact us|get in touch/i.test(text)
  ) {
    additions.push(
      `<section data-xova-showroom-contact class="xq-section" id="xova-contact"><div class="xq-kicker">${t("تواصل معنا", "CONTACT US")}</div><h2>${t("اطلب تفاصيل أو احجز زيارة للمعرض", "Ask about a vehicle or arrange a visit")}</h2><p>${t("حدد السيارة التي لفتت انتباهك وأدخل استفسارك. هذا النموذج تجريبي محلي؛ لن يتم إرسال معلوماتك لأي جهة. أضف بيانات التواصل الحقيقية للمعرض قبل نشر الموقع.", "Tell us which vehicle caught your eye and share your questions. This is a local demo form; no information is sent anywhere. Add the showroom’s verified contact details before publishing.")}</p><form class="xq-contact-form" onsubmit="event.preventDefault();this.querySelector('output').textContent='${t("تمت تجربة النموذج محليًا. لم يُرسل أي طلب.", "Local demo completed. No request was sent.")}'"><label>${t("الاسم", "Name")}<input required autocomplete="off"></label><label>${t("السيارة المطلوبة", "Vehicle of interest")}<input required></label><label>${t("رسالتك أو استفسارك", "Message or question")}<textarea rows="3" required></textarea></label><button type="submit">${t("تجربة إرسال الاستفسار", "Try submitting your inquiry")}</button><output role="status" aria-live="polite"></output></form></section>`,
    );
  }
  if (additions.length) {
    const content = `<div class="xq-details">${additions.join("")}</div>`;
    if (/<\/main\s*>/i.test(html)) html = html.replace(/<\/main\s*>/i, content + "</main>");
    else if (/<footer\b/i.test(html)) html = html.replace(/<footer\b/i, content + "<footer");
    else html = insertBodyEnd(html, content);
  }
  if (!/<footer\b/i.test(html)) {
    html = insertBodyEnd(
      html,
      `<footer>${t("معرض السيارات • تصفح وقارن واستفسر. بيانات العرض توضيحية.", "Car showroom • Browse, compare and inquire. Listing data is illustrative.")}</footer>`,
    );
  }
  return html;
}

/** Store the corrected markup in the actual project, not just its iframe. */
export function normalizeCoderWebsite(files: WebsiteFile[], prompt = ""): WebsiteFile[] {
  const lookup = new Map(files.map((file) => [file.path, file.content]));
  const root = files.find((file) => file.path.toLowerCase() === "index.html");
  const car = CAR_TOPIC.test(prompt + " " + (root?.content ?? ""));
  return files.map((file) => {
    if (/\.css$/i.test(file.path)) {
      return { ...file, content: cleanCss(file.content, file.path, lookup, car) };
    }
    if (!/\.html$/i.test(file.path)) return file;
    let html = file.content;
    let imageIndex = 0;
    let hadMissingStyle = false;
    // Do not touch source strings in existing script blocks.
    html = mapMarkup(html, (markup) =>
      markup
        .replace(/<link\b(?:[^"'>]|"[^"]*"|'[^']*')*>/gi, (tag) => {
          if (!/stylesheet/i.test(attr(tag, "rel"))) return tag;
          const href = attr(tag, "href");
          const local = relativeAsset(href, file.path);
          if (local && lookup.has(local)) return tag;
          hadMissingStyle = true;
          return "";
        })
        .replace(IMG_TAG, (tag) => {
          const src = attr(tag, "src");
          const alt = attr(tag, "alt");
          const srcSet = attr(tag, "srcset");
          // srcset can silently override the repaired src with the same unavailable URL.
          if (
            srcSet &&
            srcSet
              .split(",")
              .some((part) => !usableImage(part.trim().split(/\s+/)[0] ?? "", file.path, lookup))
          ) {
            tag = removeAttr(tag, "srcset");
          }
          if (usableImage(src, file.path, lookup)) return tag;
          const illustration = websiteIllustration(alt || src, car, imageIndex++);
          tag = setAttr(removeAttr(tag, "srcset"), "src", illustration);
          return setAttr(tag, "data-xova-illustration", "true");
        })
        .replace(/<source\b(?:[^"'>]|"[^"]*"|'[^']*')*>/gi, (tag) => {
          const srcSet = attr(tag, "srcset");
          if (
            srcSet &&
            srcSet
              .split(",")
              .some((part) => !usableImage(part.trim().split(/\s+/)[0] ?? "", file.path, lookup))
          )
            return "";
          return tag;
        }),
    );
    // These CDN styles and Tailwind bootloaders are unavailable in many offline previews.
    // Preserve locally authored scripts and third-party application logic rather than rewriting it.
    html = html.replace(/<script\b([^>]*)>[\s\S]*?<\/script\s*>/gi, (tag, attributes: string) => {
      const src = attr("<script " + attributes + ">", "src");
      if (/(?:https?:|\/\/).*?(?:tailwindcss|tailwind\.css|@tailwindcss\/browser)/i.test(src)) {
        hadMissingStyle = true;
        return "";
      }
      return tag;
    });
    html = html.replace(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi, (tag, css: string) =>
      tag.replace(css, cleanCss(css, file.path, lookup, car)),
    );
    const localStyles = [...html.matchAll(/<link\b[^>]*>/gi)]
      .filter((match) => /stylesheet/i.test(attr(match[0], "rel")))
      .map((match) => lookup.get(relativeAsset(attr(match[0], "href"), file.path) ?? "") ?? "")
      .join("\n");
    const inlineStyles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)]
      .map((match) => match[1])
      .join("\n");
    const alreadyGuarded = /data-xova-quality/i.test(html);
    const weakStyle = hadMissingStyle || !cssHasDesign(localStyles + "\n" + inlineStyles);
    if (!alreadyGuarded && weakStyle) {
      html = insertHead(html, `<style data-xova-quality>${BASE_STYLE}</style>`);
    }
    if (!/<meta\b[^>]*name=["']viewport["']/i.test(html)) {
      html = insertHead(
        html,
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
      );
    }
    if (car && file.path.toLowerCase() === "index.html") {
      html = showroomDetails(html, prompt);
      if (/class="xq-details"/.test(html) && !/data-xova-details-style/i.test(html)) {
        html = insertHead(html, `<style data-xova-details-style>${DETAILS_STYLE}</style>`);
      }
    }
    if (car && (weakStyle || alreadyGuarded) && !/data-xova-showroom-filter/i.test(html)) {
      html = insertBodyEnd(html, carFilterScript());
    }
    return { ...file, content: html };
  });
}

/** Convert actual local SVG files to data URIs for srcDoc, whose relative URL base is the app. */
export function inlinePreviewImages(html: string, files: WebsiteFile[]) {
  const lookup = new Map(files.map((file) => [file.path, file.content]));
  return mapMarkup(html, (markup) =>
    markup.replace(IMG_TAG, (tag) => {
      const path = relativeAsset(attr(tag, "src"), "index.html");
      if (!path || !/\.svg$/i.test(path) || !lookup.has(path)) return tag;
      return setAttr(removeAttr(tag, "srcset"), "src", imageData(lookup.get(path)!));
    }),
  );
}
