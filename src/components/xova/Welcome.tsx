import { Link } from "@tanstack/react-router";
import { BarChart3, Code2, Image, Search, PenLine } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { XovaMark } from "./Logo";

export function Welcome({ displayName }: { displayName?: string | null }) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  return (
    <div className="chat-intro">
      <XovaMark className="size-14" />
      <h1>{ar ? "ماذا ستنجز اليوم؟" : "What will you build today?"}</h1>
      {displayName?.trim() && (
        <p>
          {ar ? "مرحبًا، " : "Welcome, "}
          <bdi>{displayName}</bdi>
        </p>
      )}
    </div>
  );
}

export function AgentLinks() {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const links = [
    ["/researcher", Search, ar ? "بحث" : "Research"],
    ["/writer", PenLine, ar ? "كتابة" : "Write"],
    ["/coder", Code2, ar ? "برمجة" : "Code"],
    ["/analyst", BarChart3, ar ? "تحليل" : "Analyze"],
    ["/images", Image, ar ? "صور" : "Images"],
  ] as const;
  return (
    <nav className="chat-tools" aria-label={ar ? "الوكلاء" : "Agents"}>
      {links.map(([to, Icon, label]) => (
        <Link key={to} to={to}>
          <Icon size={17} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
