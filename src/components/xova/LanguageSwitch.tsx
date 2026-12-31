import { useAppearance } from "@/lib/appearance";

export function LanguageSwitch() {
  const { lang, setAppearance } = useAppearance();
  const next = lang === "ar" ? "en" : "ar";
  return (
    <button
      type="button"
      className="ms-auto me-2 min-h-11 rounded-xl px-3 text-sm font-semibold hover:bg-hover"
      lang={next}
      onClick={() => setAppearance({ lang: next })}
    >
      {next === "ar" ? "العربية" : "English"}
    </button>
  );
}
