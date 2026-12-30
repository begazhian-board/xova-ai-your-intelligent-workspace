/* eslint-disable prettier/prettier */
import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, BarChart3, Copy, FileSpreadsheet, FileText, Loader2, Upload, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useAuth } from "@/hooks/useAuth";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/analyst")({
  head: () => ({ meta: [{ title: "XOVA Analyst — Data Analysis Agent" }, { name: "description", content: "Analyze CSV and text data with XOVA Analyst." }] }),
  component: XovaAnalyst,
});

type Result = { output: string; fileName?: string; createdAt: string };

function splitCsvLine(line: string, delimiter: string) {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      cells.push(cell.trim()); cell = "";
    } else cell += char;
  }
  cells.push(cell.trim());
  return cells;
}

function XovaAnalyst() {
  const { lang, dir } = useI18n();
  const ar = lang === "ar";
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [task, setTask] = useState("");
  const [dataText, setDataText] = useState("");
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!loading && !user) void navigate({ to: "/auth", replace: true });
  }, [loading, user, navigate]);

  const rows = useMemo(() => {
    const lines = dataText.split(/\\r?\\n/).filter((line) => line.trim()).slice(0, 8);
    if (!lines.length) return [];
    const delimiter = lines[0].includes("\\t") ? "\\t" : lines[0].includes(";") ? ";" : ",";
    return lines.map((line) => splitCsvLine(line, delimiter));
  }, [dataText]);

  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!["csv", "tsv", "txt", "md"].includes(ext ?? "")) {
      setError("err.fileType");
      event.target.value = "";
      return;
    }
    if (file.size > 200_000) {
      setError("err.fileSize");
      event.target.value = "";
      return;
    }
    setError("");
    setFileName(file.name);
    setDataText(await file.text());
  };

  const run = async (event: FormEvent) => {
    event.preventDefault();
    if (!task.trim() || !dataText.trim() || busy) return;
    setBusy(true); setError(""); setResult(null);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session?.access_token) throw new Error("err.auth");
      const response = await fetch("/api/analyst", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + data.session.access_token },
        body: JSON.stringify({ task: task.trim(), dataText: dataText.trim(), fileName, language: lang }),
      });
      const payload = await response.json() as Result & { error?: string };
      if (!response.ok) throw new Error(payload.error || "err.analystFailed");
      setResult(payload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "err.analystFailed");
    } finally { setBusy(false); }
  };

  const errors: Record<string, string> = ar ? {
    "err.auth": "سجّل دخولك تاني.",
    "err.aiConfig": "خدمة الذكاء الاصطناعي مش متظبطة على السيرفر.",
    "err.aiBusy": "الخدمة مشغولة حاليًا. جرّب بعد شوية.",
    "err.aiCredits": "رصيد خدمة الذكاء الاصطناعي غير كافٍ.",
    "err.rate": "طلبات كتير حاليًا. جرّب بعد شوية.",
    "err.fileType": "الملف غير مدعوم حاليًا. ارفع CSV أو TSV أو TXT.",
    "err.fileSize": "حجم الملف أكبر من 200 كيلوبايت.",
    "err.analystRequest": "راجع المهمة والبيانات وحاول تاني.",
    "err.analystEmpty": "الخدمة مرجعتش تقرير. جرّب تاني.",
    "err.analystTimeout": "التحليل أخد وقت طويل. جرّب بيانات أقل.",
    "err.analystFailed": "حصلت مشكلة أثناء التحليل. جرّب تاني.",
  } : {
    "err.auth": "Please sign in again.",
    "err.aiConfig": "The AI provider is not configured.",
    "err.aiBusy": "The AI provider is busy. Try again shortly.",
    "err.aiCredits": "The AI provider has insufficient credits.",
    "err.rate": "Too many requests. Try again shortly.",
    "err.fileType": "Unsupported file. Upload CSV, TSV or TXT.",
    "err.fileSize": "The file is larger than 200 KB.",
    "err.analystRequest": "Check the task and data, then try again.",
    "err.analystEmpty": "The provider returned no report. Try again.",
    "err.analystTimeout": "Analysis took too long. Try a smaller dataset.",
    "err.analystFailed": "Analysis failed. Please try again.",
  };

  if (loading || !user) return <main className="min-h-screen bg-background" />;

  return (
    <main dir={dir} className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-5xl flex-col px-4 py-6 sm:px-8 sm:py-9">
        <div className="mb-8 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-hover"><ArrowLeft className="h-4 w-4" />{ar ? "العودة لمساحة XOVA" : "Back to XOVA"}</Link>
          <span className="rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground">XOVA AGENT</span>
        </div>

        <section className="mb-8 rounded-3xl border border-border bg-card p-6 sm:p-9">
          <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-amber-500/20 bg-amber-500/10 text-amber-500"><BarChart3 className="h-7 w-7" /></div>
          <div className="mb-2 flex flex-wrap items-center gap-2"><h1 className="text-3xl font-bold tracking-tight">XOVA Analyst</h1><span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-[10px] font-semibold text-amber-500">{ar ? "وكيل تحليل البيانات" : "DATA ANALYSIS AGENT"}</span></div>
          <p className="mb-7 max-w-2xl text-sm leading-7 text-muted-foreground">{ar ? "حلّل ملفات CSV والبيانات النصية، واكتشف الأنماط والمشكلات واحصل على تقرير واضح بالتوصيات." : "Analyze CSV files and text data, uncover patterns and issues, and get a clear report with recommendations."}</p>

          <form onSubmit={run} className="space-y-4">
            <label className="block space-y-2 text-xs font-medium text-muted-foreground">
              <span>{ar ? "عايز تحلل إيه؟" : "What would you like to analyze?"}</span>
              <textarea value={task} onChange={(e) => setTask(e.target.value)} required minLength={3} maxLength={3000} rows={2} placeholder={ar ? "مثال: حلل المبيعات وحدد أعلى المنتجات وأضعف الشهور..." : "e.g. Analyze sales and identify top products and weakest months..."} className="xv-focus w-full resize-y rounded-2xl border border-border bg-background px-4 py-3 text-sm leading-7 text-foreground outline-none placeholder:text-muted-foreground" />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-hover">
                <Upload className="h-4 w-4" />{ar ? "ارفع ملف CSV أو TXT" : "Upload CSV or TXT"}
                <input type="file" accept=".csv,.tsv,.txt,.md,text/csv,text/plain" onChange={onFile} className="sr-only" />
              </label>
              {fileName && <span className="inline-flex items-center gap-2 text-xs text-muted-foreground"><FileText className="h-4 w-4" />{fileName}<button type="button" onClick={() => {setFileName("");setDataText("");}} aria-label={ar ? "إزالة الملف" : "Remove file"}><X className="h-4 w-4" /></button></span>}
            </div>
            <label className="block space-y-2 text-xs font-medium text-muted-foreground">
              <span>{ar ? "البيانات (الصق جدول أو نص هنا)" : "Data (paste a table or text here)"}</span>
              <textarea value={dataText} onChange={(e) => {setDataText(e.target.value);setFileName("");}} required maxLength={60000} rows={7} placeholder={ar ? "الصق بيانات CSV أو جدولًا من Excel أو نصًا هنا..." : "Paste CSV data, a table copied from Excel, or text here..."} className="xv-focus w-full resize-y rounded-2xl border border-border bg-background px-4 py-3 text-sm leading-7 text-foreground outline-none placeholder:text-muted-foreground" />
            </label>
            {rows.length > 0 && <div className="overflow-x-auto rounded-xl border border-border"><div className="border-b border-border px-3 py-2 text-xs font-semibold text-muted-foreground">{ar ? "معاينة أول 7 صفوف" : "Preview — first 7 rows"}</div><table className="w-full text-start text-xs"><tbody>{rows.map((row, i) => <tr key={i} className="border-b border-border last:border-0">{row.map((cell, j) => <td key={j} className={`px-3 py-2 ${i === 0 ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{cell.slice(0, 100)}</td>)}</tr>)}</tbody></table></div>}
            <div className="flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-muted-foreground">{ar ? "الملفات المدعومة: CSV وTSV وTXT — حتى 200 كيلوبايت" : "Supported files: CSV, TSV and TXT — up to 200 KB"}</span><button disabled={!task.trim() || !dataText.trim() || busy} className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-brand-foreground disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <BarChart3 className="h-4 w-4" />}{busy ? (ar ? "بيحلل البيانات..." : "Analyzing...") : (ar ? "ابدأ التحليل" : "Analyze data")}</button></div>
          </form>
          {error && <p role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{errors[error] ?? errors["err.analystFailed"]}</p>}
        </section>

        {busy && <div className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground"><Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin" />{ar ? "بنراجع البيانات ونجهز التقرير..." : "Reviewing the data and preparing your report..."}</div>}
        {result && <section className="rounded-3xl border border-border bg-card p-5 sm:p-8"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">{ar ? "تقرير التحليل" : "Analysis report"}</h2><button type="button" onClick={() => {void navigator.clipboard.writeText(result.output).then(() => setCopied(true));}} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs hover:bg-hover"><Copy className="h-4 w-4" />{copied ? (ar ? "تم النسخ" : "Copied") : (ar ? "نسخ التقرير" : "Copy report")}</button></div><article className="prose prose-sm max-w-none dark:prose-invert prose-headings:font-bold prose-p:leading-8 prose-li:leading-7"><ReactMarkdown remarkPlugins={[remarkGfm]}>{result.output}</ReactMarkdown></article></section>}
        {!result && !busy && <section className="grid gap-3 sm:grid-cols-3">{[{icon:FileSpreadsheet,title:ar?"تحليل الجداول":"Table analysis",desc:ar?"استيراد CSV ومعاينة البيانات قبل التحليل.":"Import CSV and preview data before analysis."},{icon:BarChart3,title:ar?"اكتشاف الأنماط":"Find patterns",desc:ar?"استخراج الاتجاهات والملاحظات من البيانات.":"Identify trends and useful observations."},{icon:FileText,title:ar?"تقرير واضح":"Clear reports",desc:ar?"ملخص ونتائج وتوصيات مع توضيح حدود البيانات.":"Summaries, findings and recommendations with limitations."}].map((item)=><div key={item.title} className="rounded-2xl border border-border bg-card p-4"><item.icon className="mb-3 h-5 w-5 text-muted-foreground"/><h2 className="mb-1 text-sm font-semibold">{item.title}</h2><p className="text-xs leading-6 text-muted-foreground">{item.desc}</p></div>)}</section>}
      </div>
    </main>
  );
}
