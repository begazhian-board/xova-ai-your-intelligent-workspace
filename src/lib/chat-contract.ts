import type { ModeId } from "@/lib/xova";
import { isXovaCapabilityQuestion } from "./xova-product-knowledge";

const NO_WEB =
  /\b(?:no (?:web|internet|online|search)|without (?:web|internet|searching|browsing)|don['’]t (?:search|browse)|do not (?:search|browse))\b|(?:بدون|بلا|من غير)\s*(?:بحث|انترنت|إنترنت|الانترنت|الإنترنت)|(?:متبحثش|ماتبحثش|لا تبحث|بلاش بحث)/i;
const EXPLICIT_WEB =
  /\b(?:look\s*up|find online|search (?:the web|online|the internet|for)|web search|browse (?:the web|online)|verify online|fact.check)\b|(?:ابحث|دور|فتش)\s*(?:لي|ليّ|على|عن|في|علي)|(?:على|عبر|في)\s*(?:الإنترنت|الانترنت|النت)|(?:اتأكد|تحقق)\s*(?:من|على)/i;
const LIVE_FACTS =
  /\b(?:latest|current|today|right now|recent|news|weather|exchange rate|stock price|live score|new release|latest version|who is (?:the )?(?:president|ceo|prime minister))\b|(?:أحدث|احدث|آخر|اخر)\s*(?:أخبار|اخبار|التطورات|تطورات|المستجدات|تحديثات|إصدار|اصدار|نسخة)|(?:اليوم|النهارده|دلوقتي|حاليًا|حاليا|مؤخرًا|مؤخرا)|(?:أخبار|اخبار|الطقس|سعر (?:الدولار|الذهب|الصرف)|توقعات الطقس|مباراة|مين رئيس|من رئيس|رئيس الوزراء)/i;
const SOURCE_REQUEST =
  /\b(?:cite sources|provide sources|with sources|official sources|reference links|source links|provide citations)\b|(?:هات|جيب|اذكر|اكتب|مع|بـ)\s*(?:المصادر|مصادر|روابط المصادر|مراجع)/i;
const CREATION =
  /^(?:\s*(?:please\s+)?(?:write|create|build|design|make|translate|summarize|rewrite|edit|fix|implement|code|draft|generate)\b|\s*(?:اكتب|اعمل|صمم|أنشئ|انشئ|ترجم|لخص|عدّل|عدل|صلح|برمج|نفذ|اخلق|حوّل))/i;
const DATE_ONLY =
  /^(?:\s*(?:what(?:'s| is) (?:today's date|the date today|the current year)|what day is it today|النهارده كام|النهاردة كام|ما تاريخ اليوم|تاريخ اليوم|النهارده يوم ايه|احنا في سنة كام))[؟?!.\s]*$/i;
const LIVE_PRICE =
  /\b(?:what(?:'s| is) the price|how much (?:does|is)|price of|cost of|latest price)\b|(?:كام|بكام|بكم|كم)\s*(?:سعر|تكلفة)|(?:سعر|أسعار|اسعار)\s+\S+/i;

export function shouldSearchWeb(mode: ModeId, text: string) {
  if (!text.trim() || NO_WEB.test(text) || DATE_ONLY.test(text)) return false;
  if (EXPLICIT_WEB.test(text)) return true;
  if (isXovaCapabilityQuestion(text)) return false;
  if (mode === "research") return true;
  if (
    CREATION.test(text) &&
    !SOURCE_REQUEST.test(text) &&
    !/(?:report|article|summary|analysis|تقرير|مقال|ملخص|تحليل).*(?:latest|recent|current|today|news|أخبار|اخبار|أحدث|احدث|اليوم)/i.test(
      text,
    )
  )
    return false;
  return (
    LIVE_FACTS.test(text) ||
    SOURCE_REQUEST.test(text) ||
    LIVE_PRICE.test(text) ||
    /^(?:\s*(?:and|what about)\s+(?:the )?(?:price|cost)\b|\s*(?:طب|طيب)?\s*(?:والسعر|السعر|سعره|سعرها|بكام|بكم))[؟?!.\s]*$/i.test(
      text,
    )
  );
}

type ContextLine = {
  role: "user" | "assistant";
  content: string;
  failed?: boolean;
  streaming?: boolean;
};
const TERM_STOP = new Set(
  "with from about what when where does this that explain please more some again the and for are was كيف ماذا ايه مين علي على عن من في اللي عايز عايزه ده دي ديه نفس كمان دلوقتي".split(
    " ",
  ),
);
function contextTerms(value: string) {
  return new Set(
    (
      value
        .toLowerCase()
        .normalize("NFKC")
        .match(/[\p{L}\p{N}]+/gu) ?? []
    ).filter((word) => word.length >= 3 && !TERM_STOP.has(word)),
  );
}

/** Keep the newest exchange, initial instructions and relevant earlier exchanges;
 * send bounded context instead of the full unbounded history. */
export function selectChatContext<T extends ContextLine>(history: T[]): T[] {
  const eligible = history.filter((m) => !m.streaming && !(m.role === "assistant" && m.failed));
  if (eligible.length <= 32) return eligible;
  const last = eligible.length - 1;
  const selected = new Set<number>();
  let chars = 0;
  const add = (index: number, force = false) => {
    const line = eligible[index];
    if (!line || selected.has(index)) return;
    if (!force && (selected.size >= 44 || chars + line.content.length > 100000)) return;
    selected.add(index);
    chars += line.content.length;
  };
  // Always keep the latest request and immediately preceding messages, even if long.
  for (let index = last; index >= Math.max(0, last - 27); index--) add(index, index >= last - 2);
  const firstUser = eligible.findIndex((m) => m.role === "user");
  if (firstUser >= 0) {
    add(firstUser);
    if (eligible[firstUser + 1]?.role === "assistant") add(firstUser + 1);
  }
  const terms = contextTerms(eligible[last]!.content);
  const related = eligible
    .slice(0, Math.max(0, last - 27))
    .flatMap((line, index) => {
      if (line.role !== "user" || selected.has(index)) return [];
      const tokens = contextTerms(line.content);
      const score = [...terms].filter((term) => tokens.has(term)).length;
      return score ? [{ index, score }] : [];
    })
    .sort((a, b) => b.score - a.score || b.index - a.index);
  for (const { index } of related.slice(0, 6)) {
    add(index);
    if (selected.has(index) && eligible[index + 1]?.role === "assistant") add(index + 1);
  }
  return [...selected].sort((a, b) => a - b).map((index) => eligible[index]!);
}

/** Search short follow-ups with their previous topic, never upload file contents to search. */
export function chatSearchQuery(messages: ContextLine[]) {
  const users = messages.filter((message) => message.role === "user");
  const latest = users.at(-1)?.content.trim() ?? "";
  const followup =
    latest.length < 100 &&
    /^(?:\s*(?:and|also|what about|how about|its|their|it|then|what is its|what's its)\b|\s*(?:و|طب|طيب|وكمان|بالنسبه|بالنسبة|سعره|سعرها|امتى|إمتى|متى|تاريخه|تاريخها))/i.test(
      latest,
    );
  const previous = followup
    ? users
        .slice(0, -1)
        .reverse()
        .find((message) => message.content.trim().length >= 12)
        ?.content.trim()
    : undefined;
  return (previous ? previous.slice(0, 250) + "\n" + latest : latest)
    .replace(/\b(?:sk-|tvly-|sb_secret_|gh[pousr]_)[A-Za-z0-9_-]{10,}/g, "[redacted]")
    .replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, "[redacted]")
    .slice(0, 400);
}

export function searchNoticeCode(requested: boolean, count: number, failed: boolean) {
  if (!requested) return null;
  if (failed) return "err.searchOffline";
  if (!count) return "err.searchNoSources";
  return null;
}
