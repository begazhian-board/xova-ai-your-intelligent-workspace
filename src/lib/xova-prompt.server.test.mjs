import { describe, expect, it } from "bun:test";
import { GEMINI_MODEL } from "./gemini.server.ts";
import { chatProviderErrorCode, searchNoticeCode } from "./chat-contract.ts";
import { buildSystemPrompt } from "./xova-prompt.server.ts";

describe("Gemini chat model", () => {
  it("uses Google's recommended Gemini 3.8 Flash model for direct chat requests", () => {
    expect(GEMINI_MODEL).toBe("gemini-3.8-flash");
  });
});

describe("current direct Gemini chat and research status", () => {
  it("maps provider failures to safe existing messages", () => {
    expect(chatProviderErrorCode("gemini", 429)).toBe("err.rate");
    expect(chatProviderErrorCode("gemini", 401)).toBe("err.geminiConfig");
    expect(chatProviderErrorCode("gemini", 404)).toBe("err.geminiConfig");
    expect(chatProviderErrorCode("gemini", 503)).toBe("err.unavailable");
  });
  it("warns research users when verified sources are unavailable", () => {
    expect(searchNoticeCode("reasoning", 0, true)).toBeNull();
    expect(searchNoticeCode("research", 0, true)).toBe("err.searchFallbackUnavailable");
    expect(searchNoticeCode("research", 0, false)).toBe("err.searchNoSources");
    expect(searchNoticeCode("research", 2, false)).toBeNull();
    expect(searchNoticeCode("instant", 0, true)).toBeNull();
  });
});

describe("buildSystemPrompt current date", () => {
  it("provides the authoritative current UTC date to the assistant", () => {
    const prompt = buildSystemPrompt(
      {
        mode: "instant",
        personality: "friendly",
        responseStyle: "balanced",
        language: "ar",
        searchAvailable: true,
      },
      new Date("2026-11-06T08:54:00.000Z"),
    );

    expect(prompt).toContain("The current date is 2026-11-06 (UTC)");
    expect(prompt).toContain("never claim the year is 2024");
  });

  it("does not claim verified search without live evidence", () => {
    for (const mode of ["reasoning", "research"]) {
      const prompt = buildSystemPrompt({
        mode,
        personality: "friendly",
        responseStyle: "balanced",
        language: "ar",
        searchAvailable: false,
      });

      expect(prompt).toContain("NO verified live web search results");
      expect(prompt).toContain("never present invented links or citations as sources");
    }
  });
});
