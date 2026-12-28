import { Check, ChevronDown } from "lucide-react";
import { XovaGlyph, type XovaGlyphName } from "./XovaGlyph";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MODES, type ModeId } from "@/lib/xova";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const MODE_GLYPHS: Record<ModeId, XovaGlyphName> = {
  instant: "instant",
  reasoning: "reasoning",
  research: "web",
  vision: "vision",
  coding: "code",
  engineering: "engineering",
};

export function ModeIcon({ mode, className }: { mode: ModeId; className?: string }) {
  return <XovaGlyph name={MODE_GLYPHS[mode]} className={cn("h-4 w-4", className)} />;
}

export function ModeSelector({
  mode,
  onChange,
  compact = false,
}: {
  mode: ModeId;
  onChange: (mode: ModeId) => void;
  compact?: boolean;
}) {
  const { t } = useI18n();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("composer.mode")}
        className="xv-focus inline-flex h-8 max-w-[9.5rem] items-center gap-1.5 rounded-lg border border-border bg-elevated px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-hover"
      >
        <ModeIcon mode={mode} className="h-3.5 w-3.5 shrink-0 text-brand" />
        {!compact && <span className="truncate">{t(`mode.${mode}`)}</span>}
        <ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 border-border bg-popover">
        {MODES.map((entry) => (
          <DropdownMenuItem
            key={entry.id}
            onSelect={() => onChange(entry.id)}
            className="flex items-start gap-2.5 py-2"
          >
            <ModeIcon mode={entry.id} className="mt-0.5 shrink-0 text-brand" />
            <span className="flex min-w-0 flex-col">
              <span className="text-sm font-medium">{t(`mode.${entry.id}`)}</span>
              <span className="text-xs text-muted-foreground">{t(`mode.${entry.id}.desc`)}</span>
            </span>
            {mode === entry.id && <Check className="ms-auto mt-0.5 h-4 w-4 text-brand" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
