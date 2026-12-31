/* eslint-disable prettier/prettier */
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft, ArrowRight, BrainCircuit, Code2, FileText, Globe2,
  Image as ImageIcon, MessageSquareText, Search, Settings2 ,
} from "lucide-react";
import { BrandPrint, XovaWordmark } from "@/components/xova/Logo";
import { DeveloperSignature } from "@/components/xova/DeveloperSignature";
import { LanguageSwitch } from "@/components/xova/LanguageSwitch";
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
    <main dir={dir} className="landing">
      <header><XovaWordmark/><LanguageSwitch/><Link to="/auth">{ar?"تسجيل الدخول":"Sign in"}</Link></header>
      <section className="landing-hero">
        <div>
          <p className="label-line">{ar?"مساحة عمل بالذكاء الاصطناعي":"AI WORKSPACE"}</p>
          <h1>{ar?"ابدأ بسؤال.":"Start with a question."}<br/><em>{ar?"وابنِ فكرتك.":"Build from there."}</em></h1>
          <p>{ar?"اجمع مصادرك، اكتب مسودة، أو حوّل وصفك إلى موقع. اختر الأداة المناسبة من مساحة واحدة.":"Find sources, draft a story, or turn a brief into a website. Move between tools in one workspace."}</p>
          <Link className="landing-action" to="/auth">{ar?"افتح XOVA":"Open XOVA"}{ar?<ArrowLeft size={20}/>:<ArrowRight size={20}/>}</Link>
        </div>
        <BrandPrint/>
      </section>
      <section className="landing-index">
       <h2>{ar?"استكشف الأدوات":"Explore the tools"}</h2>
       <div>{features.map(({Icon,title,body,points})=>
       <details key={title}>
         <summary><Icon size={21}/>{title}</summary>
         <p>{body}</p><ul>{points.map(point=><li key={point}>{point}</li>)}</ul>
       </details>)}</div>
      </section>
      <footer className="xv-landing-footer"><XovaWordmark/><DeveloperSignature/><Link to="/auth">{ar?"ابدأ الآن":"Get started"}</Link></footer>
    </main>
  );
}
