import { z } from "zod";

export const specPath = "xova-site.json";
const short = z.string().trim().min(2).max(88);
const detail = z
  .string()
  .trim()
  .min(14)
  .max(420)
  .refine((s) => !/^(\.{2,}|lorem ipsum|placeholder|todo\b)/i.test(s));
const item = z
  .object({
    title: short,
    detail: z
      .string()
      .trim()
      .min(2)
      .max(420)
      .refine((s) => !/^(\.{2,}|lorem ipsum|placeholder|todo\b)/i.test(s)),
    tag: short.optional(),
    price: z.number().finite().min(0).max(1e9).optional(),
  })
  .strict();
const kind = z.enum([
  "catalog",
  "team",
  "about",
  "faq",
  "reviews",
  "work",
  "services",
  "skills",
  "pricing",
  "features",
  "hours",
  "location",
  "contact",
  "register",
  "booking",
]);
const section = z
  .object({
    kind,
    title: short,
    text: detail.optional(),
    items: z.array(item).min(1).max(12).optional(),
  })
  .strict();
const fields = z
  .object({
    name: short,
    lang: z.enum(["ar", "en"]),
    headline: z.string().trim().min(5).max(108),
    intro: detail,
    palette: z.enum(["pine", "indigo", "clay", "ocean", "berry", "graphite"]),
    layout: z.enum(["split", "poster", "editorial"]),
    art: z.enum(["code", "car", "fashion", "architecture", "food", "abstract"]),
    currency: z.string().trim().min(1).max(12).default("USD"),
    features: z
      .array(z.enum(["filter", "cart"]))
      .max(2)
      .default([]),
    sections: z.array(section).min(2).max(15),
  })
  .strict();
const schema = fields.extend({ version: z.literal(1).default(1) });

// Only repair representational differences, never invent missing products or copy.
// The stored schema stays strict; model output still passes all substantive checks.
function record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}
function rename(obj: Record<string, unknown>, from: string, to: string) {
  if (!(from in obj)) return;
  if (!(to in obj)) obj[to] = obj[from];
  if (obj[to] === obj[from]) delete obj[from];
}
function normalizePrice(value: unknown) {
  if (typeof value !== "string") return value;
  const number = value
    .trim()
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/٫/g, ".")
    .replace(/٬/g, ",");
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(number)) return value;
  return Number(number.replaceAll(",", ""));
}
const sectionAliases: Record<string, string> = {
  products: "catalog",
  courses: "catalog",
  collection: "catalog",
  listings: "catalog",
  properties: "catalog",
  rentals: "catalog",
  trips: "catalog",
  tours: "catalog",
  events: "catalog",
  gallery: "catalog",
  menu: "catalog",
  "about us": "about",
  about_us: "about",
  "contact us": "contact",
  contact_us: "contact",
  testimonials: "reviews",
  registration: "register",
  portfolio: "work",
  "frequently asked questions": "faq",
  faqs: "faq",
  منتجات: "catalog",
  المنتجات: "catalog",
  العقارات: "catalog",
  الرحلات: "catalog",
  الفعاليات: "catalog",
  الدورات: "catalog",
  الملابس: "catalog",
  "قائمة الطعام": "catalog",
  "قائمة طعام": "catalog",
  "من نحن": "about",
  "اتصل بنا": "contact",
  "تواصل معنا": "contact",
  "الأسئلة الشائعة": "faq",
  الخدمات: "services",
  التسجيل: "register",
  الحجز: "booking",
  "فريق العمل": "team",
};
function normalizePlan(value: unknown, prompt: string, editing: boolean) {
  const obj = record(value);
  if (!obj) return value;
  rename(obj, "language", "lang");
  rename(obj, "brand", "name");
  rename(obj, "description", "intro");
  // A renderer plan is a flat list of sections, not independently named page objects.
  // Canonicalize equivalent representations, keeping actual generated content intact.
  rename(obj, "pages", "sections");
  const namedSections = record(obj["sections"]);
  if (namedSections) {
    obj["sections"] = Object.entries(namedSections).map(([key, value]) => {
      const content = record(value);
      return content ? { kind: key, ...content } : { kind: key, items: value };
    });
  }
  for (const key of Object.keys(obj)) {
    if (key === "features") continue;
    const canonical = sectionAliases[key] ?? key;
    if (!kind.options.includes(canonical as SiteSection["kind"])) continue;
    const alternate = obj[key];
    if (!Array.isArray(alternate) && !record(alternate)) continue;
    if (!Array.isArray(obj["sections"])) obj["sections"] = [];
    const list = obj["sections"] as unknown[];
    const duplicate = list.some((value) => {
      const candidate = record(value);
      const rawKind = String(candidate?.["kind"] ?? candidate?.["type"] ?? "").toLowerCase();
      return (sectionAliases[rawKind] ?? rawKind) === canonical;
    });
    if (duplicate) continue;
    const content = record(alternate);
    list.push(
      content ? { kind: canonical, ...content } : { kind: canonical, title: key, items: alternate },
    );
    delete obj[key];
  }
  if (typeof obj["lang"] === "string") {
    const lang = obj["lang"].trim().toLowerCase();
    obj["lang"] = /^(ar(?:[-_]eg)?|arabic|العربية)$/.test(lang)
      ? "ar"
      : /^(en(?:[-_]us|[-_]gb)?|english)$/.test(lang)
        ? "en"
        : obj["lang"];
  }
  if (!editing) {
    // Defaults cover design metadata only, not the actual site content.
    obj["lang"] ??= /[\u0600-\u06ff]/.test(String(obj["headline"] ?? prompt)) ? "ar" : "en";
    obj["palette"] ??= "pine";
    obj["layout"] ??= "split";
    obj["art"] ??= /clothing|fashion|ملابس|أزياء/i.test(prompt)
      ? "fashion"
      : /cars?|سيارات/i.test(prompt)
        ? "car"
        : /courses?|programming|برمجة|كورسات/i.test(prompt)
          ? "code"
          : "abstract";
  }
  if (Array.isArray(obj["sections"])) {
    for (const sectionValue of obj["sections"]) {
      const section = record(sectionValue);
      if (!section) continue;
      rename(section, "type", "kind");
      rename(section, "description", "text");
      if (typeof section["kind"] === "string") {
        const kind = section["kind"].trim().toLowerCase();
        section["kind"] = Object.hasOwn(sectionAliases, kind) ? sectionAliases[kind] : kind;
      }
      if (section["kind"] === "catalog") {
        for (const alias of [
          "products",
          "listings",
          "properties",
          "courses",
          "trips",
          "tours",
          "events",
          "entries",
        ])
          rename(section, alias, "items");
      }
      rename(section, "heading", "title");
      rename(section, "content", "text");
      if (Array.isArray(section["items"])) {
        for (const itemValue of section["items"]) {
          const item = record(itemValue);
          if (!item) continue;
          rename(item, "name", "title");
          rename(item, "description", "detail");
          rename(item, "category", "tag");
          rename(item, "type", "tag");
          rename(item, "summary", "detail");
          // Preserve useful descriptive attributes the renderer knows how to display.
          for (const attribute of [
            "area",
            "size",
            "location",
            "duration",
            "capacity",
            "bedrooms",
          ]) {
            const val = item[attribute];
            if (typeof val !== "number" && typeof val !== "string") continue;
            if (typeof item["detail"] !== "string") continue;
            item["detail"] = item["detail"] + " · " + String(val);
            delete item[attribute];
          }
          if (section["kind"] === "faq") {
            rename(item, "question", "title");
            rename(item, "answer", "detail");
          }
          if ("price" in item) item["price"] = normalizePrice(item["price"]);
          if (item["tag"] === null) delete item["tag"];
          if (item["price"] === null) delete item["price"];
        }
      }
      if (section["text"] === null || section["text"] === "") delete section["text"];
      if (
        section["items"] === null ||
        (Array.isArray(section["items"]) && section["items"].length === 0)
      )
        delete section["items"];
    }
  }
  return obj;
}
export type SiteSpec = z.infer<typeof schema>;
export type SiteSection = SiteSpec["sections"][number];
const rules: Partial<Record<SiteSection["kind"], RegExp>> = {
  catalog:
    /courses?|دورات|كورسات|منتجات|products?|سيارات|vehicles?|showroom|clothing store|متجر|menu\b|قائمة طعام|properties|property listings|real estate listings|عقارات|عقار(?:ات)?|رحلات|tour packages|listings/i,
  team: /teachers?|instructors?|our team|مدر[ّ]?س|مدرب|محاضر|فريق/i,
  faq: /faq|frequently asked|[اأ]سئلة\s*(?:ال)?شائعة/i,
  reviews: /testimonials?|reviews?|آراء|تقييمات/i,
  about: /about(?: us| me)?\s*(?:section|page)|\babout (?:us|me)\b|من نحن|عن الشركة|نبذة عن/i,
  contact: /contact|اتصل|تواصل/i,
  register: /register|registration|enrol|sign[ -]?up|تسجيل|اشتراك/i,
  booking: /reservations?|booking|حجز/i,
  work: /portfolio|selected projects|مشاريعي|أعمالي|اعمالي/i,
  services: /services|خدمات/i,
  skills: /skills|مهارات/i,
  hours: /opening hours|مواعيد العمل/i,
  location: /location|موقعنا|عنوان المطعم/i,
  pricing: /pricing (?:section|plans|table)|باقات الأسعار/i,
};
const counts: Partial<Record<SiteSection["kind"], string>> = {
  catalog:
    "courses?|products?|cars?|vehicles?|properties|listings|trips|tours|events|دورات|كورسات|منتجات|سيارات|عقارات|رحلات|فعاليات",
  team: "teachers?|instructors?|مدرسين|مدربين|محاضرين",
  faq: "questions?|faqs?|أسئلة|اسئلة",
  work: "projects?|مشاريع",
  reviews: "reviews?|تقييمات",
};
function requirements(prompt: string) {
  const brief = prompt
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/\bsix\b|ستة|ست\s+(?=دورات|كورسات)/gi, "6");
  const affirmative = brief
    .replace(/\b(?:no|without|remove|delete|exclude)\s+(?:the\s+)?[^,;.!،؛]+/gi, "")
    .replace(/(?:بدون|بلا|احذف|حذف|شيل|من غير)\s+[^,;.!،؛]+/g, "");
  const needed = kind.options.filter((k) => rules[k]?.test(affirmative));
  if (/\bfilters?\b|\bfiltering\b|فلتر|تصفية/i.test(affirmative) && !needed.includes("catalog"))
    needed.push("catalog");
  const minimum: Partial<Record<SiteSection["kind"], number>> = {};
  for (const k of needed) {
    const words = counts[k];
    if (!words) continue;
    const match = brief.match(new RegExp(`(\\d+)\\s*(?:(?:detailed|مفصلة)\\s+)?(?:${words})`, "i"));
    if (match) minimum[k] = Number(match[1]);
  }
  return {
    needed,
    minimum,
    filter:
      /\bfilters?\b|\bfiltering\b|\bsearch (?:bar|box|field|products|catalog|items)\b|فلتر|تصفية|(?:شريط|خانة|مربع|خاصية)\s*(?:ال)?بحث/i.test(
        affirmative,
      ),
    cart: /\b(?:shopping cart|cart|basket)\b|سلة|سله/i.test(affirmative),
    prices: /prices?|pricing|[اأ]سعار|سعر/i.test(affirmative),
  };
}

export const siteInstructions = `You create original, complete responsive website content for an offline website renderer. Return a single compact JSON object, without markdown or HTML. Use the requesting language for all visible copy. Required fields: name, headline, intro, sections. Optional fields lang (ar or en), palette (pine, indigo, clay, ocean, berry, graphite), layout (split, poster, editorial), art (code, car, fashion, architecture, food, abstract), currency, features (filter or cart only for catalogs). Sections: each has kind and title, plus either useful paragraph text or items (each title, detail; catalog items also numeric price and category tag). Allowed section kinds: catalog, team, about, faq, reviews, work, services, skills, pricing, features, hours, location, contact, register, booking. For a short brief create 3-5 relevant sections and 2-4 substantive entries per list. For detailed requests include all specified sections and counts. Keep the JSON compact. Include all requested kinds/counts and a contact section. Contact, register and booking only need a title. Use realistic but clearly illustrative content, not real claims or personal data. Avoid nulls, repeat sections, unsupported keys and placeholders. Return valid JSON only. Follow this exact structure (example keys, not literal content): {"name":"Brand","headline":"Main heading","intro":"A helpful introduction.","sections":[{"kind":"catalog","title":"Listings","items":[{"title":"Item name","detail":"Specific description and any requested attributes","tag":"Category","price":100}]},{"kind":"contact","title":"Contact us"}]}. All actual pages and lists belong INSIDE the sections array; do not emit separate root keys for pages, catalog, booking or contact. Put area, size, duration, address, qualifications and other requested attributes into detail; do not make extra keys or repeat the same text. When the request includes filtering, use kind catalog with numeric price (if price filtering is requested), distinct tags and the requested item count. Keep individual paragraphs concise. Do not invent actual customers, awards, testimonials or performance figures; label examples as fictional. FAQ needs two distinct question-answer pairs. Catalog entries need meaningful descriptions; price and tag only when needed for shopping or filtering. Respect explicit item counts even if greater. No real transactions.`;

/** Native structured output constrains shape before the local semantic validator runs. */
export function planResponseFormat(editing: boolean) {
  const string = { type: "string" };
  const entry = {
    type: "object",
    properties: { title: string, detail: string, tag: string, price: { type: "number" } },
    required: ["title", "detail"],
    additionalProperties: false,
  };
  const sectionSchema = {
    type: "object",
    properties: {
      kind: { type: "string", enum: kind.options },
      title: string,
      text: string,
      items: { type: "array", items: entry },
    },
    required: ["kind", "title"],
    additionalProperties: false,
  };
  return {
    type: "json_schema",
    json_schema: {
      name: "website_plan",
      strict: false,
      schema: {
        type: "object",
        properties: {
          name: string,
          headline: string,
          intro: string,
          lang: { type: "string", enum: ["ar", "en"] },
          palette: {
            type: "string",
            enum: ["pine", "indigo", "clay", "ocean", "berry", "graphite"],
          },
          layout: { type: "string", enum: ["split", "poster", "editorial"] },
          art: {
            type: "string",
            enum: ["code", "car", "fashion", "architecture", "food", "abstract"],
          },
          currency: string,
          features: { type: "array", items: { type: "string", enum: ["filter", "cart"] } },
          sections: { type: "array", items: sectionSchema, minItems: editing ? 1 : 2 },
        },
        required: editing ? [] : ["name", "headline", "intro", "sections"],
        additionalProperties: false,
      },
    },
  };
}

export function planRequest(prompt: string, old?: SiteSpec) {
  return JSON.stringify({
    request: prompt,
    required: requirements(prompt),
    ...(old
      ? {
          current: old,
          edit: "Return ONLY changed fields. For changed sections send complete replacements by kind; unchanged sections are kept. No version or file keys.",
        }
      : {}),
  });
}

export function readStoredSpec(raw: string): SiteSpec {
  return schema.parse(JSON.parse(raw));
}

export function parsePlan(raw: string, prompt: string, old?: SiteSpec): SiteSpec {
  if (/-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:sk-|sb_secret_)[a-zA-Z0-9_-]{16,}/.test(raw))
    throw Error("credential-like content");
  const value: unknown = normalizePlan(JSON.parse(raw), prompt, Boolean(old));
  let spec: SiteSpec;
  if (old) {
    const patch = fields
      .partial()
      .extend({
        // Zod 4 applies nested defaults in optional properties. Patches must
        // retain the old currency and interactive features unless explicitly set.
        currency: z.string().trim().min(1).max(12).optional(),
        features: z
          .array(z.enum(["filter", "cart"]))
          .max(2)
          .optional(),
        sections: z.array(section).min(1).max(15).optional(),
        version: z.literal(1).optional(),
      })
      .parse(value);
    const changed = patch.sections ?? [];
    if (new Set(changed.map((s) => s.kind)).size !== changed.length)
      throw Error("duplicate section");
    const sections = old.sections.map((s) => changed.find((c) => c.kind === s.kind) ?? s);
    for (const s of changed) if (!old.sections.some((c) => c.kind === s.kind)) sections.push(s);
    spec = schema.parse({ ...old, ...patch, sections });
  } else spec = schema.parse(value);
  const req = requirements(prompt);
  if (req.cart && !spec.features.includes("cart")) spec.features.push("cart");
  if (req.filter && !spec.features.includes("filter")) spec.features.push("filter");
  const kinds = new Set(spec.sections.map((s) => s.kind));
  if (kinds.size !== spec.sections.length || req.needed.some((k) => !kinds.has(k)))
    throw Error("missing or repeated section");
  if (spec.features.length && !kinds.has("catalog")) throw Error("missing catalog");
  const allowReduction = /remove|delete|reduce|احذف|حذف|قلل|تقليل/i.test(prompt);
  if (old && !allowReduction && old.features.some((f) => !spec.features.includes(f)))
    throw Error("lost interaction");
  for (const s of spec.sections) {
    const items = s.items ?? [];
    const prior = old?.sections.find((c) => c.kind === s.kind)?.items?.length ?? 0;
    const count = req.minimum[s.kind] ?? 0;
    if (items.length < count || (!allowReduction && items.length < prior))
      throw Error("missing items");
    if (new Set(items.map((i) => i.title.toLowerCase())).size !== items.length)
      throw Error("duplicate item");
    if (["contact", "register", "booking"].includes(s.kind)) continue;
    if (["about", "hours", "location"].includes(s.kind)) {
      if (!s.text && !items.length) throw Error("missing text");
      continue;
    }
    if (
      !["hours", "location", "faq", "pricing", "catalog"].includes(s.kind) &&
      items.length > 0 &&
      items.every((i) => i.detail.length < 14) &&
      !s.text
    )
      throw Error("short item detail");
    const listRequired = ["catalog", "faq", "pricing"].includes(s.kind) || count > 0 || prior > 0;
    if ((!items.length && (listRequired || !s.text)) || (s.kind === "faq" && items.length < 2))
      throw Error("empty section");
    if (s.kind === "pricing" && items.some((i) => i.price === undefined))
      throw Error("missing pricing");
    if (s.kind === "catalog") {
      // A catalog is also used for menus, galleries, listings and courses without commercial details.
      // Price is mandatory for a cart, or when prices were explicitly requested, not for every catalog.
      if (
        items.length < Math.max(1, count) ||
        ((spec.features.includes("cart") || req.prices) && items.some((i) => i.price === undefined))
      )
        throw Error("missing catalog details");
      if (spec.features.includes("filter") && items.some((i) => !i.tag))
        throw Error("filter has no choices");
      if (new Set(items.map((i) => i.detail)).size !== items.length)
        throw Error("repeated details");
    }
  }
  if (!spec.sections.some((s) => s.items?.length || s.text)) throw Error("no substantive content");
  if (req.prices && !spec.sections.some((s) => s.items?.some((i) => i.price !== undefined)))
    throw Error("missing prices");
  if (old && JSON.stringify(old) === JSON.stringify(spec)) throw Error("no change");
  return spec;
}

// Return only schema paths, never raw provider output or user content, in logs/repair prompts.
export function planIssue(error: unknown): string {
  if (error instanceof SyntaxError) return "invalid JSON";
  if (error instanceof z.ZodError) {
    const safeKeys = new Set([
      "name",
      "lang",
      "headline",
      "intro",
      "palette",
      "layout",
      "art",
      "currency",
      "features",
      "sections",
      "kind",
      "title",
      "text",
      "items",
      "detail",
      "tag",
      "price",
      "version",
    ]);
    return error.issues
      .slice(0, 6)
      .map(
        (issue) =>
          (issue.path
            .map((key) =>
              typeof key === "number"
                ? String(key)
                : typeof key === "string" && safeKeys.has(key)
                  ? key
                  : "field",
            )
            .join(".") || "object") +
          ": " +
          issue.code,
      )
      .join("; ");
  }
  const safeReasons = [
    "credential-like content",
    "duplicate section",
    "missing or repeated section",
    "missing catalog",
    "lost interaction",
    "missing items",
    "duplicate item",
    "missing text",
    "short item detail",
    "empty section",
    "missing pricing",
    "missing catalog details",
    "filter has no choices",
    "repeated details",
    "no substantive content",
    "missing prices",
    "no change",
  ];
  return error instanceof Error && safeReasons.includes(error.message)
    ? error.message
    : "invalid site plan";
}
