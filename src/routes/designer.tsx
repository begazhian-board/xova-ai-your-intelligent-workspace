import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Palette, Sparkles, Loader2, Copy, ImagePlus } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/designer")({
  head: () => ({ meta: [{ title: "XOVA Designer — Design Agent" }, { name: "description", content: "Create visual concepts, brand directions and interface design briefs with XOVA Designer." }] }),
  component: XovaDesigner,
});

function XovaDesigner() {
  const { lang, dir } = useI18n();
  const ar = lang === "ar";
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [brief, setBrief] = useState("");
  const [kind, setKind] = useState("brand");
  const [style, setStyle] = useState("modern");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState("");
  const [imagePrompt, setImagePrompt] = useState("");

  useEffect(() => { if (!loading && !user) void navigate({ to: "/auth", replace: true }); }, [loading, user, navigate]);

  const run = async (event: FormEvent) => {
    event.preventDefault();
    if (brief.trim().length < 5 || busy) return;
    setBusy(true); setError(""); setResult(""); setImagePrompt("");
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("err.auth");
      const response = await fetch("/api/designer", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ brief: brief.trim(), kind, style, language: lang }),
      });
      const json = await response.json() as { output?: string; imagePrompt?: string; error?: string };
      if (!response.ok || !json.output) throw new Error(json.error ?? "err.designerFailed");
      setResult(json.output);
      setImagePrompt(json.imagePrompt ?? "");
    } catch (caught) {
      setError(caught instanceof Error && caught.message === "err.auth"
        ? (ar ? "انتهت جلسة الدخول. سجّل دخولك تاني." : "Your session expired. Sign in again.")
        : (ar ? "حصلت مشكلة أثناء إعداد التصميم. جرّب تاني." : "The design request failed. Please try again."));
    } finally { setBusy(false); }
  };

  const copy = async (value: string) => {
    try { await navigator.clipboard.writeText(value); } catch { /* Clipboard may be unavailable. */ }
  };

  return (
    <main dir={dir} className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-5xl flex-col px-4 py-6 sm:px-8 sm:py-9">
        <div className="mb-8 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-hover"><ArrowLeft className="h-4 w-4"/>{ar ? "العودة لمساحة XOVA" : "Back to XOVA"}</Link>
          <span className="rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground">XOVA AGENT 05</span>
        </div>
        <section className="mb-7 rounded-3xl border border-border bg-card p-6 sm:p-9">
          <div className="mb-5 grid h-14 w-14 place-items-center rounded-2xl border border-fuchsia-500/20 bg-fuchsia-500/10 text-fuchsia-500"><Palette className="h-7 w-7"/></div>
          <h1 className="text-3xl font-bold tracking-tight">XOVA Designer</h1>
          <p className="mb-7 mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">{ar ? "حوّل فكرتك إلى اتجاه بصري واضح: هوية علامة تجارية، واجهة موقع أو تطبيق، أو تصميم حملة ومحتوى بصري." : "Turn your idea into a clear visual direction: brand identity, website or app interface, or campaign and visual content."}</p>
          <form onSubmit={run} className="space-y-4">
            <label className="block text-sm font-semibold">{ar ? "نوع التصميم" : "Design type"}
              <select value={kind} onChange={e=>setKind(e.target.value)} className="xv-focus mt-2 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm">
                <option value="brand">{ar ? "هوية بصرية وشعار" : "Brand identity and logo"}</option>
                <option value="website">{ar ? "واجهة موقع ويب" : "Website interface"}</option>
                <option value="app">{ar ? "واجهة تطبيق" : "App interface"}</option>
                <option value="campaign">{ar ? "تصميم حملة إعلانية" : "Advertising campaign"}</option>
                <option value="social">{ar ? "منشورات سوشيال ميديا" : "Social media visuals"}</option>
              </select>
            </label>
            <label className="block text-sm font-semibold">{ar ? "الأسلوب البصري" : "Visual style"}
              <select value={style} onChange={e=>setStyle(e.target.value)} className="xv-focus mt-2 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm">
                <option value="modern">{ar ? "عصري وبسيط" : "Modern and minimal"}</option>
                <option value="luxury">{ar ? "فاخر وأنيق" : "Luxury and elegant"}</option>
                <option value="playful">{ar ? "مرح وحيوي" : "Playful and vibrant"}</option>
                <option value="corporate">{ar ? "احترافي ورسمي" : "Corporate and professional"}</option>
                <option value="bold">{ar ? "جريء ولافت" : "Bold and expressive"}</option>
              </select>
            </label>
            <label className="block text-sm font-semibold">{ar ? "اشرح فكرتك" : "Describe your idea"}
              <textarea value={brief} onChange={e=>setBrief(e.target.value)} rows={5} maxLength={5000} placeholder={ar ? "مثال: عايز هوية بصرية لمتجر قهوة مختصة، بألوان دافئة وشكل بسيط..." : "Example: A visual identity for a specialty coffee shop, with warm colors and a minimal look..."} className="xv-focus mt-2 w-full resize-y rounded-2xl border border-border bg-background px-4 py-3 text-sm leading-7 outline-none placeholder:text-muted-foreground"/>
            </label>
            <button disabled={busy || brief.trim().length < 5} className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-brand-foreground disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin"/> : <Sparkles className="h-4 w-4"/>}{busy ? (ar ? "بيجهز تصور التصميم..." : "Preparing design...") : (ar ? "أنشئ تصور التصميم" : "Create design brief")}</button>
          </form>
          {error && <p role="alert" className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p>}
        </section>
        {result && <section className="space-y-4">
          <article className="rounded-2xl border border-border bg-card p-5 sm:p-7">
            <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-xl font-bold">{ar ? "تصور التصميم" : "Design concept"}</h2><button type="button" onClick={()=>void copy(result)} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs hover:bg-hover"><Copy className="h-3.5 w-3.5"/>{ar ? "نسخ" : "Copy"}</button></div>
            <div className="prose prose-sm max-w-none break-words text-foreground dark:prose-invert prose-headings:text-foreground prose-p:text-foreground prose-li:text-foreground"><ReactMarkdown remarkPlugins={[remarkGfm]}>{result}</ReactMarkdown></div>
          </article>
          {imagePrompt && <div className="rounded-2xl border border-border bg-card p-5"><h3 className="mb-2 flex items-center gap-2 text-sm font-bold"><ImagePlus className="h-4 w-4"/>{ar ? "وصف جاهز لتوليد صورة" : "Ready-to-use image prompt"}</h3><p className="text-sm leading-7 text-muted-foreground">{imagePrompt}</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={()=>void copy(imagePrompt)} className="rounded-lg border border-border px-3 py-2 text-xs hover:bg-hover">{ar ? "نسخ وصف الصورة" : "Copy image prompt"}</button><Link to="/images" className="rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-brand-foreground">{ar ? "افتح استوديو الصور" : "Open image studio"}</Link></div></div>}
        </section>}
      </div>
    </main>
  );
}
