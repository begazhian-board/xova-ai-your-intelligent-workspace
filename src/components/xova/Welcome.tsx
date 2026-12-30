import { Link } from "@tanstack/react-router";
import { MessageSquare, Image as ImageIcon } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function Welcome({ onPick, displayName }: { onPick: (text: string) => void; displayName?: string | null }) {
  const { lang, dir } = useI18n();
  const name = displayName?.trim();
  const ar = lang === "ar";
  return (
    <div dir={dir} className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
      <section className="rounded-3xl border border-border bg-card/60 px-6 py-10 sm:px-10 sm:py-14">
        <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-background text-muted-foreground"><MessageSquare className="h-5 w-5"/></span>
        <p className="text-sm font-semibold text-muted-foreground">{ar ? "مساحة عملك الذكية" : "YOUR AI WORKSPACE"}</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{ar ? (name ? "أهلاً بيك يا " + name : "أهلاً بيك في XOVA") : (name ? "Welcome, " + name : "Welcome to XOVA")}</h1>
        <p className="mt-4 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">{ar ? "ابدأ محادثة جديدة، أو افتح الوكيل المتخصص المناسب من قائمة «الوكلاء» في الشريط الجانبي." : "Start a new conversation, or open a specialized agent from the Agents menu in the sidebar."}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={()=>onPick(ar ? "خلينا نبدأ محادثة جديدة. أريد مساعدتك في: " : "Let's start a new conversation. I need help with: ")} className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-brand-foreground transition hover:opacity-90"><MessageSquare className="h-4 w-4"/>{ar ? "ابدأ محادثة" : "Start chatting"}</button>
          <Link to="/images" className="inline-flex items-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-semibold transition hover:bg-hover"><ImageIcon className="h-4 w-4"/>{ar ? "استوديو الصور" : "Image studio"}</Link>
        </div>
      </section>
    </div>
  );
}
