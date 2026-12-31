import { cn } from "@/lib/utils";

// Four arms around a square counter. Keep this outline in sync with public/favicon.svg.
const outline =
  "M0 1 31 18V24H24V40H31V46L0 63V44L20 32 0 20ZM64 1 33 18V24H40V40H33V46L64 63V44L44 32 64 20Z";

export function XovaMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className={cn("h-7 w-7 shrink-0", className)}>
      <path fill="var(--xova-mark)" d={outline} />
    </svg>
  );
}

export function XovaLogoText({ className }: { className?: string }) {
  return <span className={cn("text-xl font-extrabold tracking-[.085em]", className)}>XOVA</span>;
}

export function XovaWordmark({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <span
      dir="ltr"
      className={cn(
        "inline-flex shrink-0 items-center gap-2 leading-none text-foreground",
        className,
      )}
    >
      <XovaMark />
      {compact ? <span className="sr-only">XOVA</span> : <XovaLogoText />}
    </span>
  );
}

export function BrandPrint() {
  return (
    <svg aria-hidden="true" viewBox="0 0 560 520" className="brand-print">
      <rect width="560" height="520" fill="#163d38" />
      <g transform="translate(115 51) scale(5.9)">
        {Array.from({ length: 19 }, (_, i) => (
          <g
            key={i}
            transform={`translate(${(18 - i) * -0.38} ${(18 - i) * 0.54})`}
            fill={i === 18 ? "#99ceba" : "none"}
            stroke="#a6cbb2"
            strokeWidth=".1"
          >
            <path d={outline} />
          </g>
        ))}
      </g>
    </svg>
  );
}
