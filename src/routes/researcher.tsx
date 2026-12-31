import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Clock3,
  Globe2,
  Loader2,
  Search,
  ShieldCheck,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useAuth } from "@/hooks/useAuth";
import { XovaWordmark } from "@/components/xova/Logo";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/researcher")({
  head: () => ({
    meta: [
      { title: "XOVA Researcher — AI Research Agent" },
      {
        name: "description",
        content: "Research topics with web sources and structured AI reports.",
      },
    ],
  }),
  component: XovaResearcher,
});
type Source = { title: string; url: string; snippet: string; publishedDate?: string };
type Result = {
  report: string;
  sources: Source[];
  query: string;
  researchedAt: string;
  language?: "ar" | "en";
  reportMode?: "synthesis" | "sources";
};
function XovaResearcher() {
  const { lang, dir } = useI18n();
  const ar = lang === "ar";
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [query, setQuery] = useState("");
  const [depth, setDepth] = useState<"basic" | "advanced">("basic");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  useEffect(() => {
    if (!loading && !user) void navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);
  const run = async (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim() || busy) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session?.access_token) throw Error("err.auth");
      const response = await fetch("/api/researcher", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + data.session.access_token,
        },
        body: JSON.stringify({ query: query.trim(), language: lang, depth }),
      });
      const payload = (await response.json()) as Result & { error?: string };
      if (!response.ok) throw Error(payload.error || "err.researchFailed");
      setResult(payload);
    } catch (e) {
      setError(e instanceof Error ? e.message : "err.researchFailed");
    } finally {
      setBusy(false);
    }
  };
  const errors: Record<string, string> = ar
    ? {
        "err.auth": "سجّل دخولك تاني.",
        "err.researchConfig": "خدمة البحث مش متظبطة على السيرفر.",
        "err.researchRequest": "اكتب سؤال بحث أوضح.",
        "err.researchSearch": "محرك البحث مش متاح دلوقتي.",
        "err.researchEmpty": "ملقيناش مصادر كفاية للبحث ده.",
        "err.researchNoRecent":
          "ملقيناش مصادر بتاريخ موثوق في الفترة المطلوبة. مش هنعرض أخبار قديمة على إنها جديدة.",
        "err.researchTimeout": "البحث أخد وقت طويل. جرّب سؤال أضيق.",
        "err.researchSearchTimeout": "محرك البحث اتأخر في الرد. جرّب بحث سريع أو سؤال أضيق.",
        "err.aiTimeout": "المصادر اتجمعت، لكن خدمة كتابة التقرير اتأخرت. جرّب تاني.",
        "err.researchFailed": "حصلت مشكلة أثناء البحث. جرّب تاني.",
        "err.aiConfig": "خدمة الذكاء الاصطناعي مش متظبطة.",
        "err.aiBusy": "خدمة الذكاء الاصطناعي مشغولة حاليًا.",
        "err.aiCredits": "رصيد خدمة الذكاء الاصطناعي غير كافٍ.",
        "err.rate": "طلبات كتير حاليًا. جرّب بعد شوية.",
      }
    : {
        "err.auth": "Please sign in again.",
        "err.researchConfig": "Web research is not configured on the server.",
        "err.researchRequest": "Enter a clearer research question.",
        "err.researchSearch": "Search is unavailable right now.",
        "err.researchEmpty": "No usable sources were found.",
        "err.researchNoRecent":
          "No reliably dated sources were found in that period. Older reports are not presented as recent.",
        "err.researchTimeout": "Research took too long. Try a narrower question.",
        "err.researchSearchTimeout":
          "The web search timed out. Try quick search or a narrower question.",
        "err.aiTimeout": "Sources were collected, but the AI report timed out. Please try again.",
        "err.researchFailed": "Research failed. Please try again.",
        "err.aiConfig": "The AI provider is not configured.",
        "err.aiBusy": "The AI provider is temporarily busy.",
        "err.aiCredits": "The AI provider has insufficient credits.",
        "err.rate": "Too many requests. Try again shortly.",
      };
  if (loading || !user)
    return (
      <main role="status" dir={dir} className="grid min-h-screen place-items-center bg-background">
        {ar ? "جارٍ تحميل مساحة العمل…" : "Loading workspace…"}
      </main>
    );
  return (
    <main dir={dir} className="xv-agent min-h-screen bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-5xl flex-col px-4 py-6 sm:px-8 sm:py-9">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-hover"
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            {ar ? "العودة لمساحة XOVA" : "Back to XOVA"}
          </Link>
          <XovaWordmark />
        </div>
        <section className="mb-8 rounded-3xl border border-border bg-card p-6 sm:p-9">
          <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-violet-500/20 bg-violet-500/10 text-violet-500">
            <Search className="h-7 w-7" />
          </div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-bold tracking-tight">XOVA Researcher</h1>
            <span className="rounded-full bg-violet-500/10 px-2.5 py-1 text-[10px] font-semibold text-violet-500">
              {ar ? "وكيل البحث" : "RESEARCH AGENT"}
            </span>
          </div>
          <p className="mb-7 max-w-2xl text-sm leading-7 text-muted-foreground">
            {ar
              ? "ابحث في الويب واحصل على ملخص واحد من أقوى المصادر مع روابط تقدر تراجعها بنفسك."
              : "Search the web and get one clear summary of the strongest sources with verifiable links."}
          </p>
          <form onSubmit={run} className="space-y-3">
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={6000}
              rows={4}
              placeholder={
                ar ? "عايز تبحث عن إيه؟ اكتب سؤالك بالتفصيل..." : "What would you like to research?"
              }
              className="xv-focus w-full resize-y rounded-2xl border border-border bg-background px-4 py-3 text-sm leading-7 outline-none placeholder:text-muted-foreground"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Globe2 className="h-4 w-4" />
                {ar ? "مصادر ويب مباشرة عبر Tavily" : "Live web sources via Tavily"}
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={depth}
                  onChange={(e) => setDepth(e.target.value as "basic" | "advanced")}
                  className="xv-focus rounded-lg border border-border bg-background px-3 py-2 text-xs"
                >
                  <option value="basic">{ar ? "بحث سريع" : "Quick search"}</option>
                  <option value="advanced">{ar ? "بحث متعمق" : "Deep research"}</option>
                </select>
                <button
                  disabled={!query.trim() || busy}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground disabled:opacity-50"
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                  {busy
                    ? ar
                      ? "بيبحث..."
                      : "Researching..."
                    : ar
                      ? "ابدأ البحث"
                      : "Start research"}
                </button>
              </div>
            </div>
          </form>
          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            >
              {errors[error] ?? errors["err.researchFailed"]}
            </p>
          )}
        </section>
        {!result && !busy && (
          <section className="grid gap-3 sm:grid-cols-3">
            {[
              {
                icon: Globe2,
                title: ar ? "بحث ويب" : "Web search",
                desc: ar ? "جمع نتائج من الويب." : "Gather relevant web results.",
              },
              {
                icon: ShieldCheck,
                title: ar ? "مصادر واضحة" : "Traceable sources",
                desc: ar ? "كل معلومة مرتبطة بمصدرها." : "Findings linked to source URLs.",
              },
              {
                icon: BookOpen,
                title: ar ? "تقرير منظم" : "Structured report",
                desc: ar ? "ملخص واحد يغطي أهم النتائج." : "One synthesis of the key findings.",
              },
            ].map((x) => (
              <div key={x.title} className="rounded-2xl border border-border bg-card p-4">
                <x.icon className="mb-3 h-5 w-5 text-muted-foreground" />
                <h2 className="mb-1 text-sm font-semibold">{x.title}</h2>
                <p className="text-xs leading-6 text-muted-foreground">{x.desc}</p>
              </div>
            ))}
          </section>
        )}
        {busy && (
          <div className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
            <Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin" />
            {ar
              ? "بنجمع المصادر وبنجهز التقرير..."
              : "Gathering sources and preparing your report..."}
          </div>
        )}
        {result && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-bold">{ar ? "نتيجة البحث" : "Research report"}</h2>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock3 className="h-3.5 w-3.5" />
                {new Date(result.researchedAt).toLocaleString(ar ? "ar-EG" : "en-US")}
              </span>
            </div>
            <article
              dir={result.language === "ar" ? "rtl" : result.language === "en" ? "ltr" : dir}
              className="rounded-2xl border border-border bg-card p-5 sm:p-7"
            >
              {result.reportMode === "sources" && (
                <span className="mb-4 inline-block rounded-md bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                  {result.language === "ar"
                    ? "ملخص مستخرج من المصادر"
                    : "Extractive evidence summary"}
                </span>
              )}
              <div className="prose prose-sm max-w-none break-words text-foreground dark:prose-invert prose-headings:text-foreground prose-p:text-foreground prose-li:text-foreground prose-a:text-blue-500">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{result.report}</ReactMarkdown>
              </div>
            </article>
            <div className="rounded-2xl border border-border bg-card p-5">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-bold">
                <BookOpen className="h-4 w-4" />
                {ar ? "المصادر" : "Sources"} ({result.sources.length})
              </h3>
              <div className="space-y-3">
                {result.sources.map((s, i) => (
                  <a
                    key={s.url}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group block rounded-xl border border-border p-3 hover:bg-hover"
                  >
                    <div className="mb-1 flex items-center gap-2">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-muted text-[10px] font-bold">
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                        {s.title}
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                    {s.publishedDate && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {ar ? "نشر أو تحديث تقديري: " : "Estimated publication/update: "}
                        <time dateTime={s.publishedDate}>{s.publishedDate}</time>
                      </p>
                    )}
                    <p className="mt-1 truncate text-[10px] text-blue-500">{s.url}</p>
                  </a>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
