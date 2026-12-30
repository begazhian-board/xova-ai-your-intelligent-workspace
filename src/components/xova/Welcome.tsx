import { XovaGlyph, type XovaGlyphName } from "./XovaGlyph";
import { Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";

export function Welcome({
  onPick,
  displayName,
}: {
  onPick: (text: string) => void;
  displayName?: string | null;
}) {
  const { lang, dir } = useI18n();
  const preferredName = displayName?.trim();
  const greeting =
    lang === "ar"
      ? preferredName
        ? "أهلاً يا " + preferredName
        : "أهلاً بيك"
      : preferredName
        ? "Welcome, " + preferredName
        : "Welcome to";

  const tools = [
    {
      glyph: "image",
      title: lang === "ar" ? "استوديو الصور" : "Image studio",
      description: lang === "ar" ? "حوّل أفكارك لصور مميزة" : "Turn ideas into images",
      action: "link-images",
      tone: "image",
    },
    {
      glyph: "idea",
      title: lang === "ar" ? "تخيّل ما تحب" : "Imagine anything",
      description: lang === "ar" ? "أفكار جديدة من غير حدود" : "Fresh ideas without limits",
      action: "ideas",
      tone: "ideas",
    },
    {
      glyph: "code",
      title: lang === "ar" ? "مساعد برمجي" : "Coding assistant",
      description: lang === "ar" ? "اكتب وراجع الكود" : "Write and review code",
      action: "code",
      tone: "code",
    },
    {
      glyph: "brain",
      title: lang === "ar" ? "اشرح أي حاجة" : "Explain anything",
      description: lang === "ar" ? "شرح بسيط وأمثلة مفهومة" : "Clear answers and examples",
      action: "explain",
      tone: "explain",
    },
    {
      glyph: "web",
      title: lang === "ar" ? "ابحث عن معلومات" : "Search the web",
      description: lang === "ar" ? "معلومات مفيدة على الإنترنت" : "Find useful information online",
      action: "search",
      tone: "search",
    },
    {
      glyph: "web",
      title: lang === "ar" ? "وكيل البحث Researcher" : "Researcher agent",
      description:
        lang === "ar"
          ? "اعرض كل نتائج البحث وروابطها حتى لو تعذّر إنشاء التقرير الذكي"
          : "Show every search result and source link even if AI report generation is unavailable",
      action: "link-researcher",
      tone: "search",
    },
    {
      glyph: "idea",
      title: lang === "ar" ? "وكيل الكتابة Writer" : "Writer agent",
      description: lang === "ar" ? "اكتب المقالات والرسائل والمحتوى التسويقي" : "Create articles, emails and marketing content",
      action: "link-writer",
      tone: "ideas",
    },
    {
      glyph: "brain",
      title: lang === "ar" ? "وكيل تحليل البيانات Analyst" : "Analyst agent",
      description: lang === "ar" ? "حلل البيانات واعرض مقارنة المخزون والمبيعات أو الإيرادات والمصاريف حسب الأعمدة المتاحة، مع رسوم قابلة للتنزيل" : "Analyze data with inventory and sales or revenue and expense charts based on available columns, with downloadable charts",
      action: "link-analyst",
      tone: "explain",
    },
    {
      glyph: "workspace",
      title: lang === "ar" ? "صمّم موقع ويب" : "Build a website",
      description: lang === "ar" ? "ابدأ مشروعك مع XOVA Coder" : "Start a project with XOVA Coder",
      action: "link-coder",
      tone: "coder",
    },
  ] as const;

  const prompts: Record<string, string> = {
    ideas:
      lang === "ar"
        ? "ساعدني أبتكر أفكارًا جديدة ومميزة عن: "
        : "Help me brainstorm fresh and original ideas about: ",
    code:
      lang === "ar"
        ? "ساعدني في كتابة أو مراجعة الكود التالي: "
        : "Help me write or review this code: ",
    explain:
      lang === "ar"
        ? "اشرح لي الموضوع ده ببساطة وبأمثلة واضحة: "
        : "Explain this topic simply with clear examples: ",
    search:
      lang === "ar"
        ? "ابحث على الإنترنت عن معلومات حديثة وموثوقة حول: "
        : "Search the web for recent, reliable information about: ",
  };

  return (
    <div
      dir={dir}
      className="xv-welcome xv-home-dashboard mx-auto flex w-full max-w-6xl flex-1 flex-col gap-7 px-4 py-6 sm:px-6 sm:py-8 xl:px-8"
    >
      <section className="xv-home-intro flex flex-col items-start gap-3 px-1 py-3 sm:py-5">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {greeting}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
            {lang === "ar"
              ? "ابدأ رحلتك مع الذكاء الاصطناعي بطريقة أسهل وأذكى."
              : "Your ideas, tools, and AI workspace — all in one place."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              onPick(
                lang === "ar"
                  ? "خلينا نبدأ محادثة جديدة. أريد مساعدتك في: "
                  : "Let's start a new conversation. I need help with: ",
              )
            }
            className="xv-home-primary-action xv-focus inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
          >
            <XovaGlyph name="chat" className="h-4 w-4" />
            {lang === "ar" ? "ابدأ محادثة" : "Start chatting"}
            <XovaGlyph name="arrow" className="h-4 w-4" />
          </button>
          <Link
            to="/images"
            className="xv-home-secondary-action xv-focus inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors"
          >
            <XovaGlyph name="image" className="h-4 w-4" />
            {lang === "ar" ? "استوديو الصور" : "Image studio"}
          </Link>
        </div>
      </section>

      <section aria-labelledby="xv-home-tools-title" className="xv-home-tools-section">
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <span className="xv-home-section-kicker block text-[10px] font-bold uppercase tracking-[0.18em]">
              {lang === "ar" ? "ابدأ من هنا" : "GET STARTED"}
            </span>
            <h2 id="xv-home-tools-title" className="mt-1 text-lg font-bold sm:text-xl">
              {lang === "ar" ? "اكتشف إمكانيات XOVA" : "Explore what XOVA can do"}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {lang === "ar"
                ? "اختار الأداة المناسبة وابدأ على طول"
                : "Choose a tool and jump right in"}
            </p>
          </div>
          <span className="xv-home-tools-mark hidden h-10 w-10 place-items-center rounded-xl sm:grid">
            <XovaGlyph name="workspace" className="h-5 w-5" />
          </span>
        </div>

        <div className="xv-home-tools-grid grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {tools.map(({ glyph, title, description, action, tone }) => {
            const content = (
              <>
                <span className={`xv-home-tool-icon xv-home-tool-icon-${tone}`}>
                  <XovaGlyph name={glyph as XovaGlyphName} className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold">{title}</span>
                  <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                    {description}
                  </span>
                </span>
                <span className="xv-home-tool-arrow grid h-8 w-8 shrink-0 place-items-center rounded-full">
                  <XovaGlyph name="arrow" className="h-4 w-4" />
                </span>
              </>
            );

            if (action === "link-images") {
              return (
                <Link
                  key={action}
                  to="/images"
                  className={`xv-home-tool-card xv-home-tool-${tone} xv-focus group flex min-h-[126px] items-center gap-3 rounded-2xl border p-4 text-start transition-all`}
                >
                  {content}
                </Link>
              );
            }

            if (action === "link-researcher") {
              return (
                <Link
                  key={action}
                  to="/researcher"
                  className={`xv-home-tool-card xv-home-tool-${tone} xv-focus group flex min-h-[126px] items-center gap-3 rounded-2xl border p-4 text-start transition-all`}
                >
                  {content}
                </Link>
              );
            }

            if (action === "link-writer") {
              return (
                <Link key={action} to="/writer" className={`xv-home-tool-card xv-home-tool-${tone} xv-focus group flex min-h-[126px] items-center gap-3 rounded-2xl border p-4 text-start transition-all`}>
                  {content}
                </Link>
              );
            }

            if (action === "link-analyst") {
              return (
                <Link key={action} to="/analyst" className={`xv-home-tool-card xv-home-tool-${tone} xv-focus group flex min-h-[126px] items-center gap-3 rounded-2xl border p-4 text-start transition-all`}>
                  {content}
                </Link>
              );
            }

            if (action === "link-coder") {
              return (
                <Link
                  key={action}
                  to="/coder"
                  className={`xv-home-tool-card xv-home-tool-${tone} xv-focus group flex min-h-[126px] items-center gap-3 rounded-2xl border p-4 text-start transition-all`}
                >
                  {content}
                </Link>
              );
            }

            return (
              <button
                key={action}
                type="button"
                onClick={() => onPick(prompts[action] ?? "")}
                className={`xv-home-tool-card xv-home-tool-${tone} xv-focus group flex min-h-[126px] w-full items-center gap-3 rounded-2xl border p-4 text-start transition-all`}
              >
                {content}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
