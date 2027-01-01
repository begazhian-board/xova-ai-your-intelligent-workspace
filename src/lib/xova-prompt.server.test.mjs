import { describe, expect, it } from "bun:test";
import { aiProviderErrorCode } from "./ai-provider.server.ts";
import {
  chatSearchQuery,
  selectChatContext,
  searchNoticeCode,
  shouldSearchWeb,
} from "./chat-contract.ts";
import { chatCompletionOptions } from "./chat-provider.server.ts";
import { buildSystemPrompt } from "./xova-prompt.server.ts";

describe("AI provider errors", () => {
  it("maps provider failures to actionable error codes", () => {
    expect(aiProviderErrorCode(402)).toBe("err.aiCredits");
    expect(aiProviderErrorCode(404)).toBe("err.aiModel");
    expect(aiProviderErrorCode(413)).toBe("err.aiOutputLimit");
    expect(aiProviderErrorCode(422)).toBe("err.aiRequest");
    expect(aiProviderErrorCode(429)).toBe("err.rate");
    expect(aiProviderErrorCode(503)).toBe("err.aiBusy");
    expect(aiProviderErrorCode(520)).toBe("err.aiBusy");
  });
});

describe("Tavily web search routing", () => {
  it("honors research mode but skips irrelevant live search in reasoning mode", () => {
    expect(shouldSearchWeb("research", "Explain photosynthesis")).toBe(true);
    expect(shouldSearchWeb("reasoning", "Compare political systems")).toBe(false);
    expect(shouldSearchWeb("reasoning", "What is the current exchange rate?")).toBe(true);
    expect(shouldSearchWeb("research", "اشرح النسبية من غير بحث")).toBe(false);
    expect(shouldSearchWeb("instant", "النهارده كام")).toBe(false);
  });

  it("recognizes explicit current web searches in English and Arabic", () => {
    expect(shouldSearchWeb("instant", "Find the latest news about NASA")).toBe(true);
    expect(shouldSearchWeb("instant", "ابحث على الإنترنت عن آخر أخبار الفضاء")).toBe(true);
  });

  it("does not search ordinary stable questions by default", () => {
    expect(shouldSearchWeb("instant", "What is a metaphor?")).toBe(false);
    expect(shouldSearchWeb("coding", "Write a function to sort an array")).toBe(false);
  });

  it("reports missing search sources", () => {
    expect(searchNoticeCode(true, 0, true)).toBe("err.searchOffline");
    expect(searchNoticeCode(true, 0, false)).toBe("err.searchNoSources");
    expect(searchNoticeCode(true, 3, false)).toBeNull();
    expect(searchNoticeCode(false, 0, false)).toBeNull();
  });
});

describe("buildSystemPrompt", () => {
  it("provides the current UTC date", () => {
    const prompt = buildSystemPrompt(
      {
        mode: "instant",
        personality: "friendly",
        responseStyle: "balanced",
        language: "ar",
        searchAvailable: false,
      },
      new Date("2026-11-06T08:54:00.000Z"),
    );
    expect(prompt).toContain("The current date is 2026-11-06 (UTC)");
    expect(prompt).toContain("never claim the year is 2024");
  });

  it("requires readable, delimited mathematical notation", () => {
    const prompt = buildSystemPrompt({
      mode: "engineering",
      personality: "friendly",
      responseStyle: "balanced",
      language: "ar",
      searchAvailable: false,
    });
    expect(prompt).toContain("MATHEMATICAL FORMATTING");
    expect(prompt).toContain("raw LaTeX commands");
    expect(prompt).toContain("plain language");
    expect(prompt).toContain("CHART OUTPUT");
    expect(prompt).toContain("fenced block labeled chart");
  });

  it("uses only real Tavily source URLs", () => {
    const prompt = buildSystemPrompt({
      mode: "research",
      personality: "friendly",
      responseStyle: "balanced",
      language: "ar",
      searchAvailable: true,
    });
    expect(prompt).toContain("real Tavily results");
    expect(prompt).toContain("cite only URLs from that block");
    expect(prompt).not.toContain("Google Search");
  });
});

it("distinguishes code and writing requests from current facts", () => {
  expect(shouldSearchWeb("instant", "Build a search bar and price filter")).toBe(false);
  expect(shouldSearchWeb("instant", "اعمل موقع فيه بحث وسعر")).toBe(false);
  expect(shouldSearchWeb("instant", "اكتب تقرير عن أحدث أخبار ناسا")).toBe(true);
  expect(shouldSearchWeb("instant", "سعر الدولار دلوقتي كام؟")).toBe(true);
  expect(shouldSearchWeb("instant", "طيب والسعر؟")).toBe(true);
  expect(shouldSearchWeb("coding", "ابحث على الإنترنت عن إصدار المكتبة")).toBe(true);
});

it("retains topic, recent context and relevant earlier exchange within the server limit", () => {
  const history = [
    { role: "user", content: "The project name is Juniper. Use navy, no gradients." },
    { role: "assistant", content: "Understood." },
    { role: "user", content: "Juniper has three plans called Cedar, Pine and Maple." },
    { role: "assistant", content: "We will keep those plan names." },
    ...Array.from({ length: 130 }, (_, i) => ({
      role: i % 2 ? "assistant" : "user",
      content: "Unrelated discussion " + i,
    })),
    { role: "user", content: "Update Juniper pricing for Cedar and Maple." },
  ];
  const result = selectChatContext(history);
  expect(result.length).toBeLessThanOrEqual(44);
  expect(result[0]).toEqual(history[0]);
  expect(result).toContain(history[2]);
  expect(result.at(-1)).toEqual(history.at(-1));
  expect(
    selectChatContext([
      { role: "assistant", content: "failed partial", failed: true },
      history.at(-1),
    ]),
  ).toEqual([history.at(-1)]);
});
it("uses conversational follow-up subject without exposing attachments to web search", () => {
  const lines = [
    {
      role: "user",
      content: "Compare the iPhone 17 and Pixel 11",
      attachments: [{ text: "private attached note" }],
    },
    { role: "assistant", content: "Comparison" },
    { role: "user", content: "What about the current price?" },
  ];
  const query = chatSearchQuery(lines);
  expect(query).toContain("iPhone 17");
  expect(query).toContain("current price");
  expect(query).not.toContain("private attached note");
  const secretLike = "tvly-" + "SyntheticExampleOnly".repeat(2);
  expect(
    chatSearchQuery([{ role: "user", content: "Search for docs " + secretLike }]),
  ).not.toContain(secretLike);
});
it("uses fast model only for supported direct text chat modes", () => {
  const provider = {
    endpoint: "https://api.cloudflare.com/client/v4/accounts/test/ai/v1/chat/completions",
    model: "@cf/qwen/qwen3.8-27b",
    baseUrl: "https://api.cloudflare.com",
    apiKey: "mock",
  };
  const instant = chatCompletionOptions(provider, "instant", 8192, false);
  expect(instant.model).toBe("@cf/google/gemma-4-26b-a4b-it");
  expect(instant.chat_template_kwargs.enable_thinking).toBe(false);
  expect(instant.stream).toBe(true);
  expect(chatCompletionOptions(provider, "reasoning", 8192, false).model).toBe(provider.model);
  expect(chatCompletionOptions(provider, "instant", 8192, true).model).toBe(provider.model);
  expect(
    chatCompletionOptions(
      { ...provider, endpoint: "https://example.invalid/chat/completions" },
      "instant",
      8192,
      false,
    ).model,
  ).toBe(provider.model);
});

describe("XOVA product grounding", () => {
  it("provides accurate product capabilities and tool boundaries in every mode", () => {
    const modes = ["instant", "reasoning", "research", "vision", "coding", "engineering"];
    for (const mode of modes) {
      const prompt = buildSystemPrompt({
        mode,
        personality: "friendly",
        responseStyle: "balanced",
        language: "ar",
        searchAvailable: false,
      });
      expect(prompt).toContain("XOVA PRODUCT KNOWLEDGE");
      for (const tool of [
        "XOVA Coder (/coder)",
        "XOVA Researcher (/researcher)",
        "XOVA Analyst (/analyst)",
        "XOVA Writer (/writer)",
        "Image Studio (/images)",
      ]) {
        expect(prompt).toContain(tool);
      }
      expect(prompt).toContain("static HTML/CSS/JavaScript");
      expect(prompt).toContain("does not automatically host sites");
      expect(prompt).toContain("up to 8 MB per file");
      expect(prompt).toContain("do not claim native PDF");
      expect(prompt).toContain("do not promise that audio works on every device");
      expect(prompt).toContain("Distinguish the chat's own actions");
      expect(prompt).toContain("not itself a separately trained foundation model");
    }
  });

  it("answers direct self-knowledge questions from internal product facts, not web results", () => {
    for (const request of [
      "What can you do?",
      "Who created you?",
      "What are the features of XOVA AI?",
      "إيه مميزاتك؟",
      "انت بتعمل ايه",
      "كسوفا بيعمل ايه؟",
      "ايه مميزات كسوفا دلوقتي؟",
    ]) {
      expect(shouldSearchWeb("instant", request)).toBe(false);
      expect(shouldSearchWeb("research", request)).toBe(false);
    }
    expect(shouldSearchWeb("research", "ابحث على الإنترنت عن XOVA AI")).toBe(true);
    expect(shouldSearchWeb("research", "What can Google Gemini do?")).toBe(true);
    expect(shouldSearchWeb("research", "ايه مميزات أحدث نسخة من Gemini")).toBe(true);
    expect(shouldSearchWeb("instant", "Explain how to build a website")).toBe(false);
  });

  it("does not allow custom voice or personality to replace product facts", () => {
    const prompt = buildSystemPrompt({
      mode: "instant",
      personality: "custom",
      customPersonality: "Use light Egyptian humor",
      responseStyle: "balanced",
      language: "ar",
      searchAvailable: false,
    });
    expect(prompt).toContain("XOVA PRODUCT KNOWLEDGE");
    expect(prompt).toContain("style/preferences only when consistent with product facts");
  });
});
