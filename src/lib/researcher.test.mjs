import { test, expect } from "bun:test";
import {
  selectResearchSources,
  completeResearchReport,
  fallbackResearchReport,
  researchLanguage,
  planResearchSearch,
  researchEvidence,
  researchSynthesisOptions,
  researchSynthesisText,
} from "./researcher.server.ts";

const fixtures = [
  {
    title: "Solar power generation growth",
    url: "https://www.example.org/report?utm_source=x",
    score: 0.95,
    content:
      "Solar power generation grew in 2025. The report measured actual installed capacity across regions. Unrelated footer about subscriptions.",
  },
  {
    title: "Solar power generation growth",
    url: "http://example.org/report#section",
    score: 0.92,
    content: "Solar power generation grew in 2025. A duplicated page repeats the same report.",
  },
  {
    title: "Official energy capacity data",
    url: "https://energy.gov/data",
    score: 0.87,
    content:
      "Solar power generation capacity reached a record. The official analysis distinguishes annual capacity from cumulative installations.",
  },
  {
    title: "Independent solar power analysis",
    url: "https://academic.edu/paper",
    score: 0.77,
    content:
      "Solar power generation is changing quickly. Grid expansion and storage influence the operational impact.",
  },
  {
    title: "Independent solar generation review",
    url: "https://research.org/paper",
    score: 0.7,
    content:
      "A solar power generation review analyzes the variation of production and costs in different regions.",
  },
  {
    title: "A cooking recipe",
    url: "https://recipes.com/pie",
    score: 0.12,
    content: "This is an excellent recipe for baking apple pie on a rainy day.",
  },
  {
    title: "Unsafe URL",
    url: "javascript:alert(1)",
    score: 1,
    content: "This should never be presented as a source link to the user.",
  },
];

test("research ranks and deduplicates sources, discards unrelated low scores, caps mode count", () => {
  const advanced = selectResearchSources(fixtures, "solar power generation", "advanced");
  expect(advanced).toHaveLength(4);
  expect(advanced[0].url).toBe("https://www.example.org/report");
  expect(advanced.map((s) => s.url)).not.toContain("https://recipes.com/pie");
  expect(selectResearchSources(fixtures, "solar power generation", "basic")).toHaveLength(3);
  expect(
    selectResearchSources(
      [
        {
          title: "Spam",
          url: "https://spam.test",
          score: 0.02,
          content: "Irrelevant spam with some random text that is not useful at all.",
        },
      ],
      "solar power",
      "basic",
    ),
  ).toEqual([]);
});
test("Arabic prompt gets Arabic report preference regardless of UI language", () => {
  expect(researchLanguage("ما أحدث أخبار الطاقة؟", "en")).toBe("ar");
  expect(researchLanguage("solar power", "en")).toBe("en");
});
test("valid synthesis returns one report, without reappending all snippets", () => {
  const sources = selectResearchSources(fixtures, "solar power generation", "basic");
  const raw =
    "The evidence indicates growth in 2025 [1], record capacity [2], and grid challenges [3].";
  expect(completeResearchReport(raw, sources, "solar power", "en")).toEqual({
    report: raw,
    reportMode: "synthesis",
  });
});
test("missing source is covered with concise cited evidence; invalid citations trigger transparent fallback", () => {
  const sources = selectResearchSources(fixtures, "solar power generation", "basic");
  const partial = completeResearchReport(
    "The available evidence indicates growth in 2025 [1] and record capacity [2].",
    sources,
    "solar power",
    "en",
  );
  expect(partial.report).toContain("[3]");
  expect(partial.report).toContain("Additional source evidence");
  const invalid = completeResearchReport(
    "Provider fabricated an unavailable report number [9].",
    sources,
    "solar power",
    "en",
  );
  expect(invalid.reportMode).toBe("sources");
  expect(invalid.report).not.toContain("[9]");
  const fallback = fallbackResearchReport(sources, "solar power", "ar");
  expect(fallback).toContain("تعذّر");
  expect(fallback).toContain("[1]");
  expect(fallback).toContain("[2]");
  expect(fallback).toContain("[3]");
});

test("Arabic and English recent news searches use a strict publication window; ordinary lookups stay basic", () => {
  const recent = planResearchSearch("إيه أحدث تطورات الذكاء الاصطناعي خلال الأسبوع؟");
  expect(recent.topic).toBe("news");
  expect(recent.time_range).toBe("week");
  expect(recent.filter_by_published_date).toBe(true);
  expect(recent.include_published_date).toBe(true);
  expect(recent.search_depth).toBe("basic");
  expect(planResearchSearch("Latest science news today", "advanced").time_range).toBe("day");
  expect(planResearchSearch("ما سعر الدولار النهارده؟").time_range).toBeUndefined();
  expect(planResearchSearch("Explain the history of ancient Egypt").time_range).toBeUndefined();
  expect(planResearchSearch("Solar energy", "advanced").search_depth).toBe("advanced");
});
test("recent dated sources survive, stale, future and undated sources do not; date reaches synthesis and fallback", () => {
  const now = new Date("2026-12-31T18:00:00Z");
  const recent = { ...fixtures[0], published_date: "2026-12-30T14:00:00Z", score: 0.65 };
  const dated = [
    recent,
    { ...fixtures[2], published_date: "2026-12-01", score: 0.99 },
    { ...fixtures[3], score: 0.99 },
    { ...fixtures[4], published_date: "2027-01-05", score: 0.99 },
  ];
  const sources = selectResearchSources(dated, "solar power generation", "basic", "week", now);
  expect(sources).toHaveLength(1);
  expect(sources[0].publishedDate).toBe("2026-12-30");
  expect(researchEvidence(sources)[0].published_or_updated_date).toBe("2026-12-30");
  expect(fallbackResearchReport(sources, "solar power", "en")).toContain("2026-12-30");
  expect(
    selectResearchSources(dated.slice(1), "solar power generation", "basic", "week", now),
  ).toEqual([]);
  expect(
    selectResearchSources(dated, "solar power generation", "basic", undefined, now).length,
  ).toBeGreaterThan(1);
});

test("today's news does not promote yesterday's source into today's reports", () => {
  const results = [
    { ...fixtures[0], published_date: "2026-12-30" },
    { ...fixtures[2], published_date: "2026-12-31" },
  ];
  const sources = selectResearchSources(
    results,
    "solar power news today",
    "basic",
    "day",
    new Date("2026-12-31T18:00:00Z"),
  );
  expect(sources).toHaveLength(1);
  expect(sources[0].publishedDate).toBe("2026-12-31");
});

test("explicit relative time phrases work without the word news in either language", () => {
  expect(planResearchSearch("What changed at NASA this week?").time_range).toBe("week");
  expect(
    planResearchSearch("ما أهم قرارات البنك المركزي المصري خلال الأسبوع الماضي؟").time_range,
  ).toBe("week");
  expect(planResearchSearch("What was the exchange rate today?").time_range).toBeUndefined();
  expect(planResearchSearch("Latest reports in 2024").time_range).toBeUndefined();
});
test("synthesis uses the fast non-thinking direct model, preserves custom config, handles native and OpenAI response forms", () => {
  const direct = researchSynthesisOptions(
    "https://api.cloudflare.com/client/v4/accounts/test/ai/v1/chat/completions",
    "@cf/qwen/qwen3.8-27b",
    "basic",
  );
  expect(direct.model).toBe("@cf/google/gemma-4-26b-a4b-it");
  expect(direct.chat_template_kwargs.enable_thinking).toBe(false);
  expect(direct.max_tokens).toBe(1100);
  const custom = researchSynthesisOptions(
    "https://example.invalid/v1/chat/completions",
    "custom",
    "advanced",
  );
  expect(custom.model).toBe("custom");
  expect(custom.chat_template_kwargs).toBeUndefined();
  expect(researchSynthesisText({ result: { response: "One report [1]." } })).toBe(
    "One report [1].",
  );
  expect(
    researchSynthesisText({
      choices: [{ message: { content: [{ text: "One report " }, { text: "[1]." }] } }],
    }),
  ).toBe("One report [1].");
  expect(researchSynthesisText({ response: "Plain text [1]." })).toBe("Plain text [1].");
});
