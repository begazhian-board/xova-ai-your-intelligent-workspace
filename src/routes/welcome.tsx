import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, BrainCircuit, Code2, Globe2, Image, MessageSquareText, Search } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useAppearance } from "@/lib/appearance";

export const Route = createFileRoute("/welcome")({
  head: () => ({
    meta: [
      { title: "XOVA AI — مساحة واحدة لكل أفكارك" },
      { name: "description", content: "اكتشف كيف يساعدك XOVA AI في المحادثة والبحث والبرمجة وإنشاء الصور." },
    ],
  }),
  component: WelcomePage,
});

function WelcomePage() {
  const { lang, dir } = useI18n();
  const { theme } = useAppearance();
  const ar = lang === "ar";
  const features = [
    { Icon: MessageSquareText, title: ar ? "محادثة ذكية" : "AI conversations", body: ar ? "اسأل، افهم، واكتب واحصل على إجابات واضحة." : "Ask questions, understand topics and create content." },
    { Icon: Search, title: ar ? "بحث على الإنترنت" : "Web research", body: ar ? "اجمع معلومات حديثة من الويب في مكان واحد." : "Find and organize useful information from the web." },
    { Icon: Code2, title: "XOVA Coder", body: ar ? "حوّل وصف فكرتك إلى موقع ويب قابل للمعاينة والتصدير." : "Turn an idea into a website you can preview and export." },
    { Icon: Image, title: ar ? "إنشاء الصور" : "Image creation", body: ar ? "حوّل وصفك إلى صورة داخل استوديو الصور." : "Create visuals from your own descriptions." },
    { Icon: BrainCircuit, title: ar ? "فهم الملفات والأفكار" : "Understand files and ideas", body: ar ? "حلّل المحتوى، لخّصه، ونظّم أفكارك." : "Analyze content, summarize and organize your ideas." },
    { Icon: Globe2, title: ar ? "مساحة عمل واحدة" : "One workspace", body: ar ? "احتفظ بمحادثاتك ومشاريعك وأدواتك مع بعض." : "Keep your chats, projects and tools together." },
  ];
  return (
    <main dir={dir} className="xv-welcome-page min-h-screen overflow-hidden bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-5 py-5 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between">
          <Link to="/auth" className="text-xl font-bold tracking-tight">XOVA AI</Link>
          <Link to="/auth" className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:bg-hover">
            {ar ? "ابدأ الآن" : "Get started"} {ar ? <ArrowLeft size={16}/> : <ArrowRight size={16}/>}
          </Link>
        </header>
        <section className="xv-welcome-hero mt-8 grid flex-1 items-center gap-8 overflow-hidden rounded-3xl border border-border lg:grid-cols-[1fr_0.9fr]">
          <div className="relative z-10 px-6 py-10 sm:px-10 lg:px-14">
            <p className="mb-4 text-sm font-semibold text-brand">{ar ? "مساحة عملك بالذكاء الاصطناعي" : "YOUR AI WORKSPACE"}</p>
            <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              {ar ? "فكرتك تبدأ هنا." : "Your next idea starts here."}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">
              {ar ? "XOVA بيساعدك تتكلم مع الذكاء الاصطناعي، تبحث على الإنترنت، تفهم ملفاتك، تكتب الكود، وتنشئ الصور — كل ده من مساحة واحدة." : "XOVA helps you chat with AI, research the web, understand files, write code and create images — all in one workspace."}
            </p>
            <Link to="/auth" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-bold text-brand-foreground transition hover:opacity-90">
              {ar ? "ادخل إلى XOVA" : "Enter XOVA"} {ar ? <ArrowLeft size={17}/> : <ArrowRight size={17}/>}
            </Link>
          </div>
          <div className="xv-welcome-photo min-h-[300px] self-stretch lg:min-h-[510px]" role="img" aria-label={ar ? "مساحة عمل حديثة" : "A modern creative workspace"} />
        </section>
        <section className="py-12 sm:py-16">
          <div className="mb-7">
            <h2 className="text-2xl font-bold">{ar ? "إيه اللي تقدر تعمله مع XOVA؟" : "What can you do with XOVA?"}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{ar ? "أدوات عملية تساعدك من أول سؤال لحد تنفيذ فكرتك." : "Practical tools to help move from a question to a finished idea."}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ Icon, title, body }) => (
              <article key={title} className="rounded-2xl border border-border bg-card p-5">
                <Icon className="mb-4 h-6 w-6 text-brand" strokeWidth={1.8}/>
                <h3 className="font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">{body}</p>
              </article>
            ))}
          </div>
        </section>
        <footer className="border-t border-border py-5 text-center text-xs text-muted-foreground">XOVA AI</footer>
      </div>
    </main>
  );
}
