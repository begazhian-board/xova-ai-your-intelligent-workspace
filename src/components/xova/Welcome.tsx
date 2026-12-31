import { Link } from "@tanstack/react-router";
import { MessageSquare, Image as ImageIcon, Code2, Search, BarChart3, PenLine } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function Welcome({
  onPick,
  displayName,
}: {
  onPick: (text: string) => void;
  displayName?: string | null;
}) {
  const { lang, dir } = useI18n();
  const name = displayName?.trim();
  const ar = lang === "ar";
  const features = [
    {
      to: "/researcher",
      icon: Search,
      title: ar ? "البحث الذكي" : "AI Research",
      body: ar
        ? "ابحث على الإنترنت واجمع المعلومات في تقرير منظم."
        : "Search the web and turn findings into structured reports.",
    },
    {
      to: "/coder",
      icon: Code2,
      title: "XOVA Coder",
      body: ar
        ? "حوّل فكرتك إلى موقع ويب مع معاينة مباشرة."
        : "Turn your idea into a website with a live preview.",
    },
    {
      to: "/analyst",
      icon: BarChart3,
      title: ar ? "تحليل البيانات" : "Data Analysis",
      body: ar
        ? "حلّل بياناتك واكتشف المؤشرات والاتجاهات بالرسوم."
        : "Analyze data, discover trends, and visualize results.",
    },
    {
      to: "/writer",
      icon: PenLine,
      title: ar ? "الكتابة الذكية" : "AI Writer",
      body: ar
        ? "اكتب المقالات والتقارير والمحتوى التسويقي."
        : "Create articles, reports, and marketing content.",
    },
    {
      to: "/images",
      icon: ImageIcon,
      title: ar ? "استوديو الصور" : "Image Studio",
      body: ar ? "حوّل وصفك إلى صور إبداعية." : "Turn your descriptions into creative images.",
    },
  ] as const;
  return (
    <div
      dir={dir}
      className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-10 sm:px-6"
    >
      <section className="rounded-3xl border border-border bg-card/60 px-6 py-10 sm:px-10 sm:py-14">
        <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-background text-muted-foreground">
          <MessageSquare className="h-5 w-5" />
        </span>
        <p className="text-sm font-semibold text-muted-foreground">
          {ar ? "مساحة عملك الذكية" : "YOUR AI WORKSPACE"}
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          {ar
            ? name
              ? "أهلاً بيك يا " + name
              : "أهلاً بيك في XOVA"
            : name
              ? "Welcome, " + name
              : "Welcome to XOVA"}
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
          {ar
            ? "ابدأ محادثة جديدة، أو افتح الوكيل المتخصص المناسب من قائمة «الوكلاء» في الشريط الجانبي."
            : "Start a new conversation, or open a specialized agent from the Agents menu in the sidebar."}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() =>
              onPick(
                ar
                  ? "خلينا نبدأ محادثة جديدة. أريد مساعدتك في: "
                  : "Let's start a new conversation. I need help with: ",
              )
            }
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-brand-foreground transition hover:opacity-90"
          >
            <MessageSquare className="h-4 w-4" />
            {ar ? "ابدأ محادثة" : "Start chatting"}
          </button>
          <Link
            to="/images"
            className="inline-flex items-center gap-2 rounded-xl border border-border px-5 py-3 text-sm font-semibold transition hover:bg-hover"
          >
            <ImageIcon className="h-4 w-4" />
            {ar ? "استوديو الصور" : "Image studio"}
          </Link>
        </div>
      </section>
      <section className="mt-6">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold">
              {ar ? "أهم إمكانيات XOVA" : "Explore XOVA features"}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {ar ? "اختصارات سريعة للوصول لأدواتك" : "Quick access to your tools"}
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-border px-3 py-1 text-[11px] font-medium text-muted-foreground">
            {ar ? "5 أدوات" : "5 tools"}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {features.map(({ to, icon: Icon, title, body }, index) => (
            <Link
              key={to}
              to={to}
              className="group flex min-h-[132px] flex-col justify-between rounded-2xl border border-border bg-card/50 p-4 text-start transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/50 hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <span className="flex w-full items-center justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-background text-foreground transition-colors group-hover:border-brand/40">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="text-[10px] font-semibold tabular-nums text-muted-foreground/70">
                  0{index + 1}
                </span>
              </span>
              <span className="mt-4 block min-w-0">
                <span className="block text-sm font-bold">{title}</span>
                <span className="mt-1 block text-xs leading-5 text-muted-foreground">{body}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
