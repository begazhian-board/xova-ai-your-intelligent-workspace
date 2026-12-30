/* eslint-disable prettier/prettier */
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft, ArrowRight, BrainCircuit, Code2, FileText, Globe2,
  Image as ImageIcon, MessageSquareText, Search, Settings2, Palette,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/welcome")({
  head: () => ({
    meta: [
      { title: "XOVA AI — مساحة واحدة لكل أفكارك" },
      { name: "description", content: "اكتشف إمكانيات XOVA AI في المحادثة والبحث والبرمجة وإنشاء الصور والعمل مع الملفات." },
    ],
  }),
  component: WelcomePage,
});

function WelcomePage() {
  const { lang, dir } = useI18n();
  const ar = lang === "ar";
  const features = [
    {
      Icon: MessageSquareText,
      title: ar ? "المحادثة الذكية" : "AI Conversations",
      body: ar ? "تحدث مع الذكاء الاصطناعي واسأله عن أي موضوع، واحصل على مساعدة في الفهم والكتابة والتفكير." : "Chat with AI about any topic and get help understanding, writing, planning and thinking through ideas.",
      points: ar
        ? ["شرح المعلومات وتبسيط الموضوعات", "كتابة النصوص وإعادة صياغتها وترجمتها", "تلخيص المحتوى ومواصلة المحادثات"]
        : ["Explain and simplify complex topics", "Write, rewrite and translate content", "Summarize information and continue conversations"],
    },
    {
      Icon: Search,
      title: ar ? "البحث على الإنترنت" : "Web Search",
      body: ar ? "ابحث عن المعلومات الحديثة واجمع نتائج مفيدة من الويب في إجابة منظمة." : "Explore up-to-date information and bring useful web findings together in an organized answer.",
      points: ar
        ? ["البحث عن معلومات ومصادر حديثة", "تلخيص نتائج البحث", "مقارنة المعلومات وتنظيمها"]
        : ["Find current information and sources", "Summarize search results", "Compare and organize findings"],
    },
    {
      Icon: Search,
      title: "XOVA Researcher",
      body: ar ? "وكيل بحث متخصص يجمع نتائج الويب ومصادرها وينظمها في تقرير واضح." : "A dedicated research agent that gathers web results and sources into a clear report.",
      points: ar
        ? ["البحث المتقدم على الإنترنت", "عرض النتائج وروابط المصادر", "تلخيص المعلومات ومقارنتها"]
        : ["Advanced web research", "Display results and source links", "Summarize and compare findings"],
    },
    {
      Icon: FileText,
      title: "XOVA Writer",
      body: ar ? "وكيل كتابة يساعدك في إعداد المحتوى والمقالات والتقارير بصياغة منظمة." : "A writing agent for creating structured content, articles and reports.",
      points: ar
        ? ["كتابة المقالات والتقارير", "تنظيم الأفكار وصياغتها", "إعداد محتوى عربي وإنجليزي"]
        : ["Write articles and reports", "Organize and refine ideas", "Create Arabic and English content"],
    },
    {
      Icon: BrainCircuit,
      title: "XOVA Analyst",
      body: ar ? "وكيل لتحليل البيانات واستخراج المؤشرات والأنماط وعرض الرسوم البيانية المناسبة." : "A data analysis agent that finds metrics and patterns and displays relevant charts.",
      points: ar
        ? ["تحليل جداول CSV والبيانات النصية", "مقارنة المخزون والمبيعات أو الإيرادات والمصروفات", "رسوم بيانية قابلة للتنزيل"]
        : ["Analyze CSV tables and text data", "Compare inventory and sales or revenue and expenses", "Downloadable charts"],
    },
    {
      Icon: Palette,
      title: "XOVA Designer",
      body: ar ? "وكيل تصميم متخصص يجهز تصورات الهوية البصرية وواجهات المواقع والتطبيقات والحملات." : "A design agent for brand identities, website and app interfaces, and campaigns.",
      points: ar
        ? ["اقتراح لوحات ألوان وخطوط", "تخطيط العناصر والتكوين البصري", "إعداد وصف جاهز لتوليد صورة مرجعية"]
        : ["Suggest color palettes and typography", "Plan layout and visual composition", "Prepare prompts for visual references"],
    },
    {
      Icon: Code2,
      title: "XOVA Coder",
      body: ar ? "حوّل وصف فكرتك إلى مشروع موقع ويب، وشاهد النتيجة قبل تصدير ملفات المشروع." : "Turn a written idea into a website project, preview the result and export its files.",
      points: ar
        ? ["إنشاء صفحات ومواقع من وصف نصي", "معاينة التصميم على أحجام شاشات مختلفة", "تصدير ملفات المشروع في ملف ZIP"]
        : ["Generate websites from a text description", "Preview layouts at different screen sizes", "Export project files as a ZIP archive"],
    },
    {
      Icon: ImageIcon,
      title: ar ? "استوديو الصور" : "Image Studio",
      body: ar ? "حوّل وصفك وأفكارك إلى صور داخل مساحة مخصصة لإنشاء الصور." : "Transform descriptions and ideas into visuals in a dedicated image creation space.",
      points: ar
        ? ["إنشاء صور من الأوصاف النصية", "تحويل الأفكار إلى محتوى مرئي", "استخدام الصور في أعمالك ومشروعاتك"]
        : ["Generate images from text prompts", "Turn concepts into visual content", "Use visuals in your work and projects"],
    },
    {
      Icon: FileText,
      title: ar ? "فهم الملفات والمحتوى" : "Files and Content",
      body: ar ? "استعن بالذكاء الاصطناعي لفهم المحتوى واستخراج أهم المعلومات منه." : "Use AI to understand content and identify the information that matters.",
      points: ar
        ? ["تحليل محتوى الملفات والمستندات", "تلخيص النصوص واستخراج النقاط المهمة", "تنظيم الأفكار والمعلومات"]
        : ["Analyze documents and file content", "Summarize text and extract key points", "Organize ideas and information"],
    },
    {
      Icon: Globe2,
      title: ar ? "مساحة عمل موحدة" : "One Workspace",
      body: ar ? "اجمع محادثاتك وأدواتك ومشروعاتك في مكان واحد بدل التنقل بين خدمات كثيرة." : "Bring your conversations, tools and projects together instead of switching between multiple services.",
      points: ar
        ? ["محادثات منفصلة لموضوعاتك المختلفة", "الرجوع إلى سجل المحادثات", "الوصول إلى الأدوات من واجهة واحدة"]
        : ["Separate conversations for different topics", "Return to your conversation history", "Access tools from one interface"],
    },
    {
      Icon: Settings2,
      title: ar ? "تجربة استخدام مرنة" : "A Flexible Experience",
      body: ar ? "واجهة مصممة لتناسب طريقة استخدامك وتعمل على أحجام الشاشات المختلفة." : "An interface designed to fit your workflow and adapt to different screen sizes.",
      points: ar
        ? ["اللغة العربية والإنجليزية", "الوضع الفاتح والداكن", "تصميم متجاوب للموبايل والتابلت والكمبيوتر"]
        : ["Arabic and English interface", "Light and dark themes", "Responsive layouts for phones, tablets and desktops"],
    },
  ];

  return (
    <main dir={dir} className="xv-welcome-page min-h-screen overflow-hidden bg-background text-foreground">
      <div className="xv-welcome-container mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 py-5 sm:px-8 lg:px-12">
        <header className="xv-welcome-header flex items-center justify-between gap-4">
          <Link to="/auth" className="text-xl font-bold tracking-tight">XOVA AI</Link>
          <Link to="/auth" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-semibold transition hover:bg-hover">
            {ar ? "ابدأ الآن" : "Get started"} {ar ? <ArrowLeft size={16}/> : <ArrowRight size={16}/>}
          </Link>
        </header>

        <section className="xv-welcome-hero mt-8 grid items-center gap-7 overflow-hidden rounded-3xl border border-border lg:grid-cols-[1fr_0.9fr]">
          <div className="relative z-10 px-6 py-9 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
            <p className="mb-4 text-sm font-bold uppercase tracking-wider text-brand">
              {ar ? "مساحة عملك بالذكاء الاصطناعي" : "YOUR AI WORKSPACE"}
            </p>
            <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              {ar ? "فكّر. ابحث. أنشئ. نفّذ." : "Think. Explore. Create. Build."}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">
              {ar
                ? "XOVA يجمع لك المحادثة الذكية والبحث على الإنترنت ووكلاء متخصصين للبحث والكتابة وتحليل البيانات، مع إنشاء المواقع والصور وفهم الملفات في مساحة واحدة تساعدك على الانتقال من الفكرة إلى التنفيذ."
                : "XOVA brings AI conversations, web search, specialized research, writing and data analysis agents, website creation, image generation and file understanding into one workspace that helps you move from idea to execution."}
            </p>
            <Link to="/auth" className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-bold text-brand-foreground transition hover:opacity-90">
              {ar ? "ادخل إلى XOVA" : "Enter XOVA"} {ar ? <ArrowLeft size={17}/> : <ArrowRight size={17}/>}
            </Link>
          </div>
          <div className="xv-welcome-photo min-h-[260px] self-stretch sm:min-h-[340px] lg:min-h-[510px]" role="img" aria-label={ar ? "مساحة عمل حديثة" : "A modern creative workspace"} />
        </section>

        <section className="xv-welcome-features py-12 sm:py-16">
          <div className="mb-8 max-w-3xl">
            <p className="mb-2 text-sm font-bold text-brand">{ar ? "إمكانيات XOVA" : "WHAT XOVA CAN DO"}</p>
            <h2 className="text-2xl font-bold sm:text-3xl">
              {ar ? "كل أدواتك الذكية في مكان واحد" : "Your AI tools, all in one place"}
            </h2>
            <p className="mt-3 text-base leading-8 text-muted-foreground">
              {ar
                ? "من أول سؤال يخطر في بالك، لحد البحث والتصميم وبناء مشروعك؛ هتلاقي مجموعة من الأدوات تساعدك في كل خطوة."
                : "From your first question to research, design and building a project, find tools that can help at every step."}
            </p>
          </div>

          <div className="xv-welcome-feature-grid flex flex-col gap-0">
            {features.map(({ Icon, title, body, points }) => (
              <article key={title} className="xv-welcome-feature-card border-b border-border/50 py-7 first:pt-0 last:border-0">
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand">
                  <Icon className="h-6 w-6" strokeWidth={1.8}/>
                </div>
                <h3 className="text-lg font-bold">{title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">{body}</p>
                <ul className="mt-4 space-y-2 border-t border-border/70 pt-4">
                  {points.map((point) => (
                    <li key={point} className="flex items-start gap-2 text-sm leading-6">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true"/>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="xv-welcome-closing mb-10 rounded-3xl border border-border px-6 py-9 text-center sm:px-10 sm:py-12">
          <h2 className="text-2xl font-bold sm:text-3xl">
            {ar ? "ابدأ فكرتك مع XOVA" : "Bring your next idea to XOVA"}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
            {ar
              ? "مكان واحد للمحادثة والبحث والإبداع وبناء المشروعات. ابدأ واستكشف الأدوات المتاحة."
              : "One place for conversation, research, creativity and building projects. Get started and explore the available tools."}
          </p>
          <Link to="/auth" className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-7 py-3 text-sm font-bold text-brand-foreground transition hover:opacity-90">
            {ar ? "ابدأ استخدام XOVA" : "Start using XOVA"} {ar ? <ArrowLeft size={17}/> : <ArrowRight size={17}/>}
          </Link>
        </section>

        <footer className="mt-auto border-t border-border py-6 text-center text-xs text-muted-foreground">XOVA AI</footer>
      </div>
    </main>
  );
}
