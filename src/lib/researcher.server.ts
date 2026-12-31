export type ResearchLanguage = "ar" | "en";
export type ResearchDepth = "basic" | "advanced";
export type ResearchSource = {
  title: string;
  url: string;
  snippet: string;
  publishedDate?: string;
};
export type ResearchTimeRange = "day" | "week" | "month" | "year";
export const DEFAULT_RESEARCH_DEPTH: ResearchDepth = "basic";
export type ResearchSearchPlan = {
  query: string;
  topic: "general" | "news";
  search_depth: ResearchDepth;
  max_results: number;
  include_answer: false;
  include_raw_content: false;
  include_published_date: true;
  time_range?: ResearchTimeRange;
  filter_by_published_date?: true;
};

type Candidate = ResearchSource & {
  rank: number;
  providerScore: number | null;
  relevance: number;
  canonical: string;
  domain: string;
  normalizedTitle: string;
};

const STOP_WORDS = new Set(
  "the a an in on to at and or of from with for what how where when why is are was were research search please latest news today معلومات عن في من على الى الي ان و او ماذا ما هو هي هل كيف متى اين لماذا ابحث بحث اريد عايز اخبار اخر جديد اليوم احدث التطورات تطورات مستجدات خلال الاسبوع الماضي الحالي هذا week month year past last recent updates developments this".split(
    " ",
  ),
);
function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");
}
/** Ask for publication windows only for reports/events, not live prices or reference pages. */
export function planResearchSearch(
  query: string,
  depth: ResearchDepth = DEFAULT_RESEARCH_DEPTH,
): ResearchSearchPlan {
  const normalized = normalize(query);
  const news =
    /\b(news|headlines|updates|developments|announcements|breaking)\b|اخبار|عاجل|تطورات|مستجدات|تحديثات|احداث|اعلانات/i.test(
      normalized,
    );
  const continuouslyUpdated =
    /\b(weather|forecast|exchange rate|stock price|live score|current price)\b|الطقس|درجه الحراره|سعر الصرف|سعر الدولار|سعر الذهب|نتيجه مباراه/i.test(
      normalized,
    );
  let range: ResearchTimeRange | undefined;
  if (!continuouslyUpdated) {
    if (/\b(today|last 24 hours|past 24 hours)\b|اليوم|النهارده|اخر 24 ساعه/i.test(normalized))
      range = "day";
    else if (
      /\b(this week|last week|past week|last 7 days|past 7 days)\b|(?:خلال|اخر|ال)\s*(?:ال)?اسبوع|الاسبوع (?:الحالي|الماضي)|اخر 7 ايام/i.test(
        normalized,
      )
    )
      range = "week";
    else if (
      /\b(this month|last month|past month|last 30 days|past 30 days)\b|(?:خلال|اخر)\s*(?:ال)?شهر|الشهر (?:الحالي|الماضي)|اخر 30 يوم/i.test(
        normalized,
      )
    )
      range = "month";
    else if (
      /\b(this year|last year|past year|last 12 months)\b|(?:خلال|اخر)\s*(?:ال)?(?:سنه|عام)|السنه (?:الحاليه|الماضيه)|العام (?:الحالي|الماضي)/i.test(
        normalized,
      )
    )
      range = "year";
    else if (
      news &&
      !/(?:19|20)\d{2}/.test(normalized) &&
      /\b(latest|recent|breaking)\b|احدث|اخر|عاجل/i.test(normalized)
    )
      range = "week";
  }
  const searchQuery =
    query.length > 400
      ? query
          .slice(0, 400)
          .replace(/\s+\S*$/, "")
          .trim() || query.slice(0, 400)
      : query;
  return {
    query: searchQuery,
    topic: news && !continuouslyUpdated ? "news" : "general",
    search_depth: depth,
    max_results: depth === "advanced" ? 8 : 6,
    include_answer: false,
    include_raw_content: false,
    include_published_date: true,
    ...(range ? { time_range: range, filter_by_published_date: true } : {}),
  };
}

function publishedDate(value: unknown, now: Date) {
  if (typeof value !== "string" || value.length > 100 || !/\d{4}/.test(value)) return undefined;
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return undefined;
  const date = parsed.toISOString().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(value) && date !== value) return undefined;
  if (date > now.toISOString().slice(0, 10) || date < "1900-01-01") return undefined;
  return date;
}

function lowerDate(range: ResearchTimeRange, now: Date, query: string) {
  if (range === "day" && /\btoday\b|اليوم|النهارده/i.test(normalize(query)))
    return now.toISOString().slice(0, 10);
  const days = { day: 1, week: 7, month: 31, year: 366 }[range];
  return new Date(now.getTime() - days * 86400000).toISOString().slice(0, 10);
}

export function researchEvidence(sources: ResearchSource[]) {
  return sources.map((source, index) => ({
    id: index + 1,
    title: source.title,
    published_or_updated_date: source.publishedDate ?? null,
    excerpt: source.snippet,
  }));
}

/** Keep custom providers unchanged; Cloudflare direct uses its fast, multilingual non-thinking model. */
export function researchSynthesisOptions(endpoint: string, model: string, depth: ResearchDepth) {
  const direct = new URL(endpoint);
  const cloudflare =
    direct.hostname === "api.cloudflare.com" &&
    /^\/client\/v4\/accounts\/[^/]+\/ai\/v1\/chat\/completions$/.test(direct.pathname);
  const chosen = cloudflare ? "@cf/google/gemma-4-26b-a4b-it" : model;
  return {
    model: chosen,
    temperature: 0.2,
    max_tokens: depth === "advanced" ? 1500 : 1100,
    ...(cloudflare ? { chat_template_kwargs: { enable_thinking: false } } : {}),
  };
}

export function researchSynthesisText(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";
  const data = payload as {
    choices?: Array<{ message?: { content?: unknown } }>;
    result?: { response?: unknown; choices?: Array<{ message?: { content?: unknown } }> };
    response?: unknown;
  };
  const raw =
    data.choices?.[0]?.message?.content ??
    data.result?.choices?.[0]?.message?.content ??
    data.result?.response ??
    data.response;
  if (typeof raw === "string") return raw;
  if (Array.isArray(raw))
    return raw
      .map((entry) =>
        entry && typeof entry === "object" && typeof entry.text === "string" ? entry.text : "",
      )
      .join("");
  return "";
}

function words(text: string) {
  return normalize(text).match(/[\p{L}\p{N}]+/gu) ?? [];
}
function queryWords(query: string) {
  return [...new Set(words(query).filter((word) => word.length >= 2 && !STOP_WORDS.has(word)))];
}
function overlap(text: string, terms: string[]) {
  if (!terms.length) return 0;
  const tokenSet = new Set(words(text));
  return terms.filter((term) => tokenSet.has(term)).length / terms.length;
}
function cleanText(text: string) {
  return text.replace(/\s+/g, " ").trim();
}
function excerpt(text: string, max: number) {
  if (text.length <= max) return text;
  const lastSpace = text.lastIndexOf(" ", max - 1);
  return text.slice(0, lastSpace > max * 0.8 ? lastSpace : max - 1).trimEnd() + "…";
}
function sourceKey(url: URL) {
  const canonical = new URL(url.toString());
  canonical.hash = "";
  for (const param of [...canonical.searchParams.keys()]) {
    if (/^(utm_.*|fbclid|gclid|msclkid|ref|ref_src)$/i.test(param))
      canonical.searchParams.delete(param);
  }
  canonical.searchParams.sort();
  return {
    url: canonical.toString(),
    key:
      canonical.hostname.toLowerCase().replace(/^www\./, "") +
      canonical.pathname.replace(/\/+$/, "") +
      canonical.search,
  };
}
function sourceDomain(hostname: string) {
  // Keep the usual country-code domains intact, and group mobile/www subdomains.
  const parts = hostname
    .toLowerCase()
    .replace(/^www\./, "")
    .split(".");
  const suffix = parts.slice(-2).join(".");
  return parts.slice(-(/^(co|com|org|net|gov|ac)\.[a-z]{2}$/.test(suffix) ? 3 : 2)).join(".");
}

/** A few distinct sources; never let irrelevant/duplicate results pad the report. */
export function selectResearchSources(
  results: unknown,
  query: string,
  depth: ResearchDepth,
  timeRange?: ResearchTimeRange,
  now: Date = new Date(),
): ResearchSource[] {
  if (!Array.isArray(results)) return [];
  const terms = queryWords(query);
  const candidates: Candidate[] = results.flatMap((item: unknown, index): Candidate[] => {
    if (!item || typeof item !== "object") return [];
    const value = item as Record<string, unknown>;
    const rawUrl = value["url"];
    const content = value["content"];
    if (typeof rawUrl !== "string" || typeof content !== "string") return [];
    try {
      const url = new URL(rawUrl);
      if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return [];
      const date = publishedDate(value["published_date"], now);
      // Even if the upstream service returns stale or unknown results, never treat
      // them as evidence inside an explicitly requested recent publication window.
      if (timeRange && (!date || date < lowerDate(timeRange, now, query))) return [];
      const snippet = excerpt(cleanText(content), 1400);
      if (snippet.length < 35) return [];
      const rawTitle = value["title"];
      const title = excerpt(
        typeof rawTitle === "string" ? cleanText(rawTitle) || url.hostname : url.hostname,
        160,
      );
      const relevance = overlap(title, terms) * 0.55 + overlap(snippet, terms) * 0.45;
      const score = value["score"];
      const providerScore =
        typeof score === "number" && Number.isFinite(score)
          ? Math.min(1, Math.max(0, score))
          : null;
      const { url: cleanedUrl, key } = sourceKey(url);
      return [
        {
          title,
          url: cleanedUrl,
          snippet,
          ...(date ? { publishedDate: date } : {}),
          rank: (providerScore ?? Math.max(0.2, 0.8 - index * 0.07)) * 0.8 + relevance * 0.2,
          providerScore,
          relevance,
          canonical: key,
          domain: sourceDomain(url.hostname),
          normalizedTitle: words(title).join(" "),
        },
      ];
    } catch {
      return [];
    }
  });
  candidates.sort((left, right) => right.rank - left.rank);
  const bestScore = Math.max(0, ...candidates.map((source) => source.providerScore ?? 0));
  const selected: Candidate[] = [];
  const limit = depth === "basic" ? 3 : 4;
  for (const source of candidates) {
    if (
      source.providerScore !== null &&
      source.relevance < 0.3 &&
      source.providerScore < Math.max(0.22, bestScore * 0.55)
    )
      continue;
    if (
      selected.some(
        (other) =>
          other.canonical === source.canonical ||
          (source.normalizedTitle.length > 22 && other.normalizedTitle === source.normalizedTitle),
      )
    )
      continue;
    if (selected.some((other) => other.domain === source.domain)) continue;
    selected.push(source);
    if (selected.length >= limit) break;
  }
  // If distinct publishers are scarce, allow another genuinely relevant page from
  // the same publisher. Do not fill the list with lower-quality results.
  if (selected.length < 2) {
    for (const source of candidates) {
      if (
        source.providerScore !== null &&
        source.relevance < 0.3 &&
        source.providerScore < Math.max(0.22, bestScore * 0.55)
      )
        continue;
      if (
        selected.some(
          (other) =>
            other.canonical === source.canonical ||
            (source.normalizedTitle.length > 22 &&
              other.normalizedTitle === source.normalizedTitle),
        )
      )
        continue;
      selected.push(source);
      if (selected.length >= 2) break;
    }
  }
  return selected.map(({ title, url, snippet, publishedDate }) => ({
    title,
    url,
    snippet,
    ...(publishedDate ? { publishedDate } : {}),
  }));
}

export function researchLanguage(query: string, uiLanguage: ResearchLanguage): ResearchLanguage {
  return /[\u0600-\u06ff]/u.test(query) ? "ar" : /[A-Za-z]{3,}/.test(query) ? "en" : uiLanguage;
}

function escapeMarkdown(text: string) {
  return text.replace(/[\\`*_{}[\]<>]/g, "\\$&");
}

function evidenceDate(source: ResearchSource, language: ResearchLanguage) {
  if (!source.publishedDate) return "";
  return language === "ar"
    ? " (نشر/تحديث تقديري: " + source.publishedDate + ")"
    : " (estimated publication/update: " + source.publishedDate + ")";
}

function relevantExcerpt(snippet: string, query: string) {
  const terms = queryWords(query);
  const sentences = snippet
    .split(/(?<=[.!?؟])\s+/)
    .filter((sentence) => sentence.trim().length > 20);
  const ranked = sentences.map((sentence, index) => ({
    sentence,
    index,
    rank: overlap(sentence, terms),
  }));
  const top = ranked.sort((a, b) => b.rank - a.rank || a.index - b.index).slice(0, 2);
  const selected = top.filter((entry, index) => index === 0 || entry.rank > 0);
  return excerpt(
    selected.length
      ? selected
          .sort((a, b) => a.index - b.index)
          .map((entry) => entry.sentence)
          .join(" ")
      : snippet,
    420,
  );
}

/** A transparent extractive summary when the model is unavailable, not raw link lists. */
export function fallbackResearchReport(
  sources: ResearchSource[],
  query: string,
  language: ResearchLanguage,
  indices = sources.map((_, index) => index),
) {
  const arabic = language === "ar";
  const intro = arabic
    ? "تعذّر إنشاء التحليل الكامل. هذا ملخص مُستخرج من أبرز المقاطع ذات الصلة بالمصادر المتاحة (قد تُعرض بلغة المصدر الأصلية)، وليس استنتاجًا مؤكّدًا."
    : "The full AI synthesis was unavailable. This is an extractive summary of the relevant evidence, not a verified conclusion.";
  const body = indices.flatMap((index) => {
    const source = sources[index];
    return source
      ? [
          `- **${escapeMarkdown(source.title)}:**${evidenceDate(source, language)} ${escapeMarkdown(relevantExcerpt(source.snippet, query))} [${index + 1}]`,
        ]
      : [];
  });
  return [intro, ...body].join("\n\n");
}

/** Cite only supplied evidence; fill any unaddressed source with a short excerpt. */
export function completeResearchReport(
  raw: unknown,
  sources: ResearchSource[],
  query: string,
  language: ResearchLanguage,
): { report: string; reportMode: "synthesis" | "sources" } {
  if (typeof raw !== "string" || raw.trim().length < 30) {
    return { report: fallbackResearchReport(sources, query, language), reportMode: "sources" };
  }
  // Source cards are the only link authority; drop links invented by the model.
  const report = raw
    .trim()
    .replace(/\[([^\]\n]+)\]\([^\s)]+\)/g, "$1")
    .replace(/https?:\/\/[^\s)>]+/gi, "");
  const ids = [...report.matchAll(/\[(\d+)\]/g)].map((match) => Number(match[1]));
  if (!ids.length || ids.some((id) => id < 1 || id > sources.length)) {
    return { report: fallbackResearchReport(sources, query, language), reportMode: "sources" };
  }
  const missing = sources.map((_, index) => index).filter((index) => !ids.includes(index + 1));
  if (!missing.length) return { report, reportMode: "synthesis" };
  const remaining = missing.flatMap((index) => {
    const source = sources[index];
    return source
      ? [
          `- ${escapeMarkdown(relevantExcerpt(source.snippet, query))}${evidenceDate(source, language)} [${index + 1}]`,
        ]
      : [];
  });
  const heading =
    language === "ar" ? "**معلومات إضافية من المصادر:**" : "**Additional source evidence:**";
  return { report: [report, heading, ...remaining].join("\n\n"), reportMode: "synthesis" };
}
