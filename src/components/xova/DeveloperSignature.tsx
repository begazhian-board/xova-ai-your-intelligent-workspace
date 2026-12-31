import { useI18n } from "@/lib/i18n";
import "./DeveloperSignature.css";

type DeveloperSignatureProps = {
  variant?: "compact" | "footer" | "about";
};

export function DeveloperSignature({ variant = "footer" }: DeveloperSignatureProps) {
  const { lang, dir } = useI18n();
  const ar = lang === "ar";

  return (
    <div dir={dir} className={`xv-developer-signature xv-developer-signature--${variant}`}>
      <span className="xv-developer-mark">
        <img
          src="/bega-zhian-signature.png"
          alt=""
          width={1254}
          height={1254}
          loading="lazy"
          decoding="async"
        />
      </span>
      <span className="xv-developer-copy">
        <span className="xv-developer-label">{ar ? "من تطوير" : "Created by"}</span>
        <strong className="xv-developer-name">{ar ? "بجاد زهيان" : "Bega Zhian"}</strong>
      </span>
    </div>
  );
}
