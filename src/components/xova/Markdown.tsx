import {
  Children,
  cloneElement,
  isValidElement,
  memo,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { ChartBlock } from "./ChartBlock";

interface KatexEngine {
  renderToString: (
    expression: string,
    options: {
      displayMode: boolean;
      throwOnError: false;
      trust: false;
      strict: "ignore";
      maxSize: number;
      maxExpand: number;
      output: "htmlAndMathml";
    },
  ) => string;
}

interface MathEntry {
  token: string;
  expression: string;
  display: boolean;
  index: number;
}

declare global {
  interface Window {
    katex?: KatexEngine;
  }
}

const KATEX_VERSION = "0.19.1";
const KATEX_CSS = "https://cdn.jsdelivr.net/npm/katex@" + KATEX_VERSION + "/dist/katex.min.css";
const KATEX_JS = "https://cdn.jsdelivr.net/npm/katex@" + KATEX_VERSION + "/dist/katex.min.js";
const KATEX_CSS_INTEGRITY =
  "sha384-WwGtaC6ywCHxA5cstpj/3+xIZvTez8dq2IcBQaXRkenHZ7FVVq1ZROtURwfbtTlG";
const KATEX_JS_INTEGRITY =
  "sha384-a1WQdjRj162i159OYq041X6I4K8NenkrI09LlPmiHg0YOb7CR+wJOraXwK9abpnE";

let katexPromise: Promise<KatexEngine | null> | null = null;

function loadKatex(): Promise<KatexEngine | null> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.resolve(null);
  }
  if (window.katex) return Promise.resolve(window.katex);
  if (katexPromise) return katexPromise;

  if (!document.querySelector('link[data-xova-katex="style"]')) {
    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = KATEX_CSS;
    stylesheet.integrity = KATEX_CSS_INTEGRITY;
    stylesheet.crossOrigin = "anonymous";
    stylesheet.dataset.xovaKatex = "style";
    document.head.append(stylesheet);
  }

  katexPromise = new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = KATEX_JS;
    script.integrity = KATEX_JS_INTEGRITY;
    script.crossOrigin = "anonymous";
    script.async = true;
    script.dataset.xovaKatex = "script";
    script.onload = () => resolve(window.katex ?? null);
    script.onerror = () => resolve(null);
    document.head.append(script);
  });

  return katexPromise;
}

const MATH_DELIMITER_PATTERN =
  /\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$/g;
const CODE_SEGMENT_PATTERN = /(\`{3,}|~{3,})[\s\S]*?\1|(\`+)[^\n]*?\2/g;

function replaceMathInText(text: string, entries: MathEntry[]): string {
  const pattern = new RegExp(MATH_DELIMITER_PATTERN.source, "g");
  let output = "";
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    const raw = match[0];
    const start = match.index;
    const display = raw.startsWith("$$") || raw.startsWith("\\[");
    const dollarInline = raw.startsWith("$") && !raw.startsWith("$$");
    const expression = raw.slice(display ? 2 : dollarInline ? 1 : 2, display || !dollarInline ? -2 : -1);

    // Do not interpret escaped currency markers or values such as "$20 and $10" as equations.
    if (
      dollarInline &&
      ((start > 0 && text[start - 1] === "\\") || /^\s|\s$/.test(expression))
    ) {
      continue;
    }

    output += text.slice(cursor, start);
    const index = entries.length;
    const token = "XOVAMATHPLACEHOLDER" + index + "END";
    entries.push({ token, expression: expression.trim(), display, index });
    output += token;
    cursor = start + raw.length;
  }

  return output + text.slice(cursor);
}

function prepareMarkdownMath(content: string): { content: string; entries: MathEntry[] } {
  const entries: MathEntry[] = [];
  const codePattern = new RegExp(CODE_SEGMENT_PATTERN.source, "g");
  let output = "";
  let cursor = 0;
  let match: RegExpExecArray | null;

  // Leave inline code and fenced code blocks untouched.
  while ((match = codePattern.exec(content)) !== null) {
    output += replaceMathInText(content.slice(cursor, match.index), entries);
    output += match[0];
    cursor = match.index + match[0].length;
  }

  output += replaceMathInText(content.slice(cursor), entries);
  return { content: output, entries };
}

function formatMathFallback(expression: string): string {
  const symbols: Record<string, string> = {
    "\\times": "×",
    "\\cdot": "·",
    "\\div": "÷",
    "\\pm": "±",
    "\\leq": "≤",
    "\\le": "≤",
    "\\geq": "≥",
    "\\ge": "≥",
    "\\neq": "≠",
    "\\approx": "≈",
    "\\pi": "π",
    "\\theta": "θ",
    "\\alpha": "α",
    "\\beta": "β",
    "\\gamma": "γ",
    "\\Delta": "Δ",
    "\\sum": "Σ",
    "\\infty": "∞",
  };

  let readable = expression
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1) / ($2)")
    .replace(/\\sqrt\{([^{}]+)\}/g, "√($1)")
    .replace(/\\text\{([^{}]+)\}/g, "$1")
    .replace(/\\left|\\right/g, "");
  for (const [command, symbol] of Object.entries(symbols)) {
    readable = readable.replaceAll(command, symbol);
  }
  return readable.replace(/[{}]/g, (brace) => (brace === "{" ? "(" : ")")).trim();
}

function MathExpression({
  entry,
  katex,
}: {
  entry: MathEntry;
  katex: KatexEngine | null;
}) {
  const { expression, display, index } = entry;

  if (!katex) {
    const fallback = formatMathFallback(expression);
    return (
      <span
        key={index}
        className={display ? "xv-math-fallback-block" : "xv-math-fallback"}
        dir="ltr"
      >
        {fallback}
      </span>
    );
  }

  try {
    const html = katex.renderToString(expression, {
      displayMode: display,
      throwOnError: false,
      trust: false,
      strict: "ignore",
      maxSize: 20,
      maxExpand: 1000,
      output: "htmlAndMathml",
    });

    return (
      <span
        key={index}
        className={display ? "xv-math-block" : "xv-math-inline"}
        dir="ltr"
        role="math"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  } catch {
    return (
      <code key={index} className="xv-math-fallback" dir="ltr">
        {formatMathFallback(expression)}
      </code>
    );
  }
}

function renderPreparedText(
  text: string,
  entries: MathEntry[],
  katex: KatexEngine | null,
): ReactNode[] {
  if (entries.length === 0 || !text.includes("XOVAMATHPLACEHOLDER")) return [text];

  const nodes: ReactNode[] = [];
  let cursor = 0;

  for (const entry of entries) {
    const start = text.indexOf(entry.token, cursor);
    if (start < 0) continue;
    if (start > cursor) nodes.push(text.slice(cursor, start));
    nodes.push(<MathExpression key={entry.token} entry={entry} katex={katex} />);
    cursor = start + entry.token.length;
  }

  if (cursor === 0) return [text];
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

function renderMathChildren(
  children: ReactNode,
  entries: MathEntry[],
  katex: KatexEngine | null,
): ReactNode {
  return Children.map(children, (child) => {
    if (typeof child === "string") return renderPreparedText(child, entries, katex);
    if (!isValidElement<{ children?: ReactNode }>(child)) return child;

    if (
      typeof child.type === "string" &&
      ["code", "pre", "kbd", "samp"].includes(child.type)
    ) {
      return child;
    }

    const nested = child.props.children;
    if (nested === undefined || nested === null) return child;
    return cloneElement(child, {}, renderMathChildren(nested, entries, katex));
  });
}

function CodeBlock({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  const copy = async (event: React.MouseEvent<HTMLButtonElement>) => {
    const pre = event.currentTarget.parentElement?.querySelector("pre");
    const text = pre?.textContent ?? "";
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="group/code relative">
      <button
        type="button"
        onClick={copy}
        aria-label={t("msg.copy")}
        className="absolute end-2 top-2 z-10 rounded-md border border-border bg-elevated/90 p-1.5 text-muted-foreground opacity-0 transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover/code:opacity-100"
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      </button>
      <pre dir="ltr">{children}</pre>
    </div>
  );
}

export const Markdown = memo(function Markdown({ content }: { content: string }) {
  const [katex, setKatex] = useState<KatexEngine | null>(null);
  const prepared = useMemo(() => prepareMarkdownMath(content), [content]);

  useEffect(() => {
    if (prepared.entries.length === 0) return;
    let active = true;
    void loadKatex().then((engine) => {
      if (active) setKatex(engine);
    });
    return () => {
      active = false;
    };
  }, [prepared.entries.length]);

  const components = useMemo(
    () => ({
      p: ({ children, ...props }: React.ComponentProps<"p">) => (
        <p {...props}>{renderMathChildren(children, prepared.entries, katex)}</p>
      ),
      h1: ({ children, ...props }: React.ComponentProps<"h1">) => (
        <h1 {...props}>{renderMathChildren(children, prepared.entries, katex)}</h1>
      ),
      h2: ({ children, ...props }: React.ComponentProps<"h2">) => (
        <h2 {...props}>{renderMathChildren(children, prepared.entries, katex)}</h2>
      ),
      h3: ({ children, ...props }: React.ComponentProps<"h3">) => (
        <h3 {...props}>{renderMathChildren(children, prepared.entries, katex)}</h3>
      ),
      h4: ({ children, ...props }: React.ComponentProps<"h4">) => (
        <h4 {...props}>{renderMathChildren(children, prepared.entries, katex)}</h4>
      ),
      h5: ({ children, ...props }: React.ComponentProps<"h5">) => (
        <h5 {...props}>{renderMathChildren(children, prepared.entries, katex)}</h5>
      ),
      h6: ({ children, ...props }: React.ComponentProps<"h6">) => (
        <h6 {...props}>{renderMathChildren(children, prepared.entries, katex)}</h6>
      ),
      li: ({ children, ...props }: React.ComponentProps<"li">) => (
        <li {...props}>{renderMathChildren(children, prepared.entries, katex)}</li>
      ),
      th: ({ children, ...props }: React.ComponentProps<"th">) => (
        <th {...props}>{renderMathChildren(children, prepared.entries, katex)}</th>
      ),
      td: ({ children, ...props }: React.ComponentProps<"td">) => (
        <td {...props}>{renderMathChildren(children, prepared.entries, katex)}</td>
      ),
      blockquote: ({ children, ...props }: React.ComponentProps<"blockquote">) => (
        <blockquote {...props}>{renderMathChildren(children, prepared.entries, katex)}</blockquote>
      ),
      a: ({ children, ...props }: React.ComponentProps<"a">) => (
        <a {...props} target="_blank" rel="noopener noreferrer">
          {renderMathChildren(children, prepared.entries, katex)}
        </a>
      ),
      pre: ({ children }: React.ComponentProps<"pre">) => {
        const codeNode = Children.toArray(children).find((child) => isValidElement(child));
        if (isValidElement<{ className?: string; children?: ReactNode }>(codeNode)) {
          const className = codeNode.props.className ?? "";
          if (className.split(/\s+/).includes("language-chart")) {
            const chartCode = codeNode.props.children;
            return (
              <ChartBlock
                code={
                  typeof chartCode === "string"
                    ? chartCode
                    : Children.toArray(chartCode)
                        .map((part) => String(part))
                        .join("")
                }
              />
            );
          }
        }
        return <CodeBlock>{children}</CodeBlock>;
      },
    }),
    [katex, prepared.entries],
  );

  return (
    <div className="xv-prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {prepared.content}
      </ReactMarkdown>
    </div>
  );
});
