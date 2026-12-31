import { test, expect } from "bun:test";
import {
  selectResearchSources,
  completeResearchReport,
  fallbackResearchReport,
  researchLanguage,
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
