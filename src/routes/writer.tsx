/* eslint-disable prettier/prettier */
import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Copy, FileText, Loader2, PenLine, SlidersHorizontal, SquarePen } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useAuth } from "@/hooks/useAuth";
import { XovaWordmark } from "@/components/xova/Logo";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/writer")({
  head: () => ({ meta: [{ title: "XOVA Writer — AI Writing Agent" }, { name: "description", content: "Write, edit and improve content with XOVA Writer." }] }),
  component: XovaWriter,
});

type WriterType = "article" | "marketing" | "email" | "document" | "rewrite";
type WriterTone = "professional" | "friendly" | "persuasive" | "simple";
type WriterResult = { output: string; createdAt: string };

function XovaWriter() {
  const { lang, dir } = useI18n();
  const ar = lang === "ar";
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [task, setTask] = useState("");
  const [source, setSource] = useState("");
  const [type, setType] = useState<WriterType>("article");
  const [tone, setTone] = useState<WriterTone>("professional");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<WriterResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!loading && !user) void navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);

  const run = async (event: FormEvent) => {
    event.preventDefault();
    if (!task.trim() || busy) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session?.access_token) throw new Error("err.auth");
      const response = await fetch("/api/writer", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + data.session.access_token },
        body: JSON.stringify({ task: task.trim(), content: source, type, tone, language: lang }),
      });
      const payload = await response.json() as WriterResult & { error?: string };
      if (!response.ok) throw new Error(payload.error || "err.writerFailed");
      setResult(payload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "err.writerFailed");
    } finally {
      setBusy(false);
    }
  };

  const errors: Record<string, string> = ar
    ? {
        "err.auth": "سجّل دخولك تاني.",
        "err.aiConfig": "خدمة الذكاء الاصطناعي مش متظبطة على السيرفر.",
        "err.aiBusy": "خدمة الذكاء الاصطناعي مشغولة حاليًا. جرّب بعد شوية.",
        "err.aiCredits": "رصيد خدمة الذكاء الاصطناعي غير كافٍ.",
        "err.rate": "طلبات كتير حاليًا. جرّب بعد شوية.",
        "err.writerRequest": "راجع وصف المهمة وحاول تاني.",
        "err.writerEmpty": "الخدمة مرجعتش نص. جرّب صياغة الطلب بشكل أوضح.",
        "err.writerTimeout": "الكتابة أخدت وقت طويل. جرّب طلب أقصر.",
        "err.writerFailed": "حصلت مشكلة أثناء إنشاء النص. جرّب تاني.",
      }
    : {
        "err.auth": "Please sign in again.",
        "err.aiConfig": "The AI provider is not configured.",
        "err.aiBusy": "The AI provider is busy. Try again shortly.",
        "err.aiCredits": "The AI provider has insufficient credits.",
        "err.rate": "Too many requests. Try again shortly.",
        "err.writerRequest": "Check the task description and try again.",
        "err.writerEmpty": "The provider returned no text. Try a clearer brief.",
        "err.writerTimeout": "Writing took too long. Try a shorter request.",
        "err.writerFailed": "Writing failed. Please try again.",
      };

  if (loading || !user) return <main role="status" dir={dir} className="grid min-h-screen place-items-center bg-background">{ar ? "جارٍ تحميل مساحة العمل…" : "Loading workspace…"}</main>;

  return (
    <main dir={dir} className="xv-agent min-h-screen bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-5xl flex-col px-4 py-6 sm:px-8 sm:py-9">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <Link to="/" className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-hover">
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />{ar ? "العودة لمساحة XOVA" : "Back to XOVA"}
          </Link>
          <XovaWordmark/>
        </div>

        <section className="mb-8 rounded-3xl border border-border bg-card p-6 sm:p-9">
          <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-500">
            <PenLine className="h-7 w-7" />
          </div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h1 className="text-3xl font-bold tracking-tight">XOVA Writer</h1>
            <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-500">{ar ? "وكيل الكتابة" : "WRITING AGENT"}</span>
          </div>
          <p className="mb-7 max-w-2xl text-sm leading-7 text-muted-foreground">
            {ar ? "اكتب مقالات ومحتوى تسويقي ورسائل ومستندات، أو حسّن أي نص بالعربي والإنجليزي." : "Create articles, marketing copy, emails and documents, or improve existing text in Arabic and English."}
          </p>

          <form onSubmit={run} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-2 text-xs font-medium text-muted-foreground">
                <span>{ar ? "نوع الكتابة" : "Content type"}</span>
                <select value={type} onChange={(event) => setType(event.target.value as WriterType)} className="xv-focus w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground">
                  <option value="article">{ar ? "مقال أو تقرير" : "Article or report"}</option>
                  <option value="marketing">{ar ? "محتوى تسويقي" : "Marketing content"}</option>
                  <option value="email">{ar ? "بريد إلكتروني" : "Email"}</option>
                  <option value="document">{ar ? "مستند أو خطاب" : "Document or letter"}</option>
                  <option value="rewrite">{ar ? "إعادة صياغة وتحسين" : "Rewrite and improve"}</option>
                </select>
              </label>
              <label className="space-y-2 text-xs font-medium text-muted-foreground">
                <span>{ar ? "أسلوب الكتابة" : "Writing tone"}</span>
                <select value={tone} onChange={(event) => setTone(event.target.value as WriterTone)} className="xv-focus w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground">
                  <option value="professional">{ar ? "احترافي" : "Professional"}</option>
                  <option value="friendly">{ar ? "ودود" : "Friendly"}</option>
                  <option value="persuasive">{ar ? "إقناعي" : "Persuasive"}</option>
                  <option value="simple">{ar ? "بسيط وواضح" : "Simple and clear"}</option>
                </select>
              </label>
            </div>
            <label className="block space-y-2 text-xs font-medium text-muted-foreground">
              <span>{ar ? "عايز تكتب إيه؟" : "What should I write?"}</span>
              <textarea value={task} onChange={(event) => setTask(event.target.value)} required minLength={3} maxLength={5000} rows={3} placeholder={ar ? "اكتب المطلوب بالتفصيل، مثل: اكتب مقالًا عن أهمية التعلم المستمر..." : "Describe the task, e.g. Write an article about lifelong learning..."} className="xv-focus w-full resize-y rounded-2xl border border-border bg-background px-4 py-3 text-sm leading-7 text-foreground outline-none placeholder:text-muted-foreground" />
            </label>
            <label className="block space-y-2 text-xs font-medium text-muted-foreground">
              <span>{ar ? "نص أو معلومات إضافية (اختياري)" : "Source text or notes (optional)"}</span>
              <textarea value={source} onChange={(event) => setSource(event.target.value)} maxLength={12000} rows={4} placeholder={ar ? "الصق النص اللي عايز تعيد صياغته أو أضف معلومات تساعد في الكتابة..." : "Paste text to rewrite or add notes for context..."} className="xv-focus w-full resize-y rounded-2xl border border-border bg-background px-4 py-3 text-sm leading-7 text-foreground outline-none placeholder:text-muted-foreground" />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">{ar ? "يدعم العربية والإنجليزية" : "Arabic and English supported"}</span>
              <button disabled={!task.trim() || busy} className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-brand-foreground disabled:opacity-50">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <SquarePen className="h-4 w-4" />}
                {busy ? (ar ? "بيكتب..." : "Writing...") : (ar ? "اكتب المحتوى" : "Generate content")}
              </button>
            </div>
          </form>
          {error && <p role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{errors[error] ?? errors["err.writerFailed"]}</p>}
        </section>

        {!result && !busy && <section className="grid gap-3 sm:grid-cols-3">
          {[{ icon: FileText, title: ar ? "محتوى متنوع" : "Multiple formats", desc: ar ? "مقالات ورسائل ومحتوى تسويقي." : "Articles, emails and marketing copy." }, { icon: SquarePen, title: ar ? "تحرير وتحسين" : "Editing and rewriting", desc: ar ? "حسّن النص مع الحفاظ على معناه." : "Improve text while preserving its meaning." }, { icon: SlidersHorizontal, title: ar ? "أساليب مختلفة" : "Flexible tone", desc: ar ? "احترافي أو ودود أو إقناعي أو بسيط." : "Professional, friendly, persuasive or simple." }].map((item) => <div key={item.title} className="rounded-2xl border border-border bg-card p-4"><item.icon className="mb-3 h-5 w-5 text-muted-foreground" /><h2 className="mb-1 text-sm font-semibold">{item.title}</h2><p className="text-xs leading-6 text-muted-foreground">{item.desc}</p></div>)}
        </section>}

        {busy && <div className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground"><Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin" />{ar ? "بنجهز المحتوى..." : "Creating your content..."}</div>}

        {result && <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">{ar ? "المحتوى الناتج" : "Generated content"}</h2>
            <button type="button" onClick={() => { void navigator.clipboard.writeText(result.output).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1800); }); }} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs hover:bg-hover"><Copy className="h-4 w-4" />{copied ? (ar ? "تم النسخ" : "Copied") : (ar ? "نسخ النص" : "Copy text")}</button>
          </div>
          <article className="rounded-2xl border border-border bg-card p-5 sm:p-7">
            <div className="prose prose-sm max-w-none break-words text-foreground dark:prose-invert prose-headings:text-foreground prose-p:text-foreground prose-li:text-foreground prose-a:text-blue-500"><ReactMarkdown remarkPlugins={[remarkGfm]}>{result.output}</ReactMarkdown></div>
          </article>
        </section>}
      </div>
    </main>
  );
}
