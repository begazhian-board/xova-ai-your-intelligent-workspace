import { Children, cloneElement, isValidElement, memo, useEffect, useMemo, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";
import { useI18n } from "@/lib/i18n";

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

declare global {
  interface Window {
    katex?: KatexEngine;
  }
}

const KATEX_VERSION = "0.19.1";
const KATEX_CSS = `https://cdn.jsdelivr.net/npm/katex@${KATEX_VERSION}/dist/katex.min.css`;
const KATEX_JS = `https://cdn.jsdelivr.net/npm/katex@${KATEX_VERSION}/dist/katex.min.js`;
const KATEX_CSS_INTEGRITY = "sha384-WwGtaC6ywCHxA5cstpj/3+xIZvTez8dq2IcBQaXRkenHZ7FVVq1ZROtURwfbtTlG";
const KATEX_JS_INTEGRITY = "sha384-a1WQdjRj162i159OYq041X6I4K8NenkrI09LlPmiHg0YOb7CR+wJOraXwK9abpnE";

let katexPromise: Promise<KatexEngine | null> | null = null;

function loadKatex(): Promise<KatexEngine | null> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.resolve(null);
  }
  if (window.katex) return Promise.resolve(window.katex);
  if (katexPromise) return katexPromise;

  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = KATEX_CSS;
  stylesheet.integrity = KATEX_CSS_INTEGRITY;
  stylesheet.crossOrigin = "anonymous";
  stylesheet.dataset.xovaKatex = "style";
  if (!document.querySelector('link[data-xova-katex="style"]')) {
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

const MATH_DELIMITER_PATTERN = /\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$/g;

function containsMath(content: string): boolean {
  return MATH_DELIMITER_PATTERN.test(content);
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
  expression,
  display,
  katex,
  index,
}: {
  expression: string;
  display: boolean;
  katex: KatexEngine | null;
  index: number;
}) {
  if (!katex) {
    const fallback = formatMathFallback(expression);
    return display ? (
      <div key={index} className="xv-math-fallback-block" dir="ltr">
        {fallback}
      </div>
    ) : (
      <code key={index} className="xv-math-fallback" dir="ltr">
        {fallback}
      </code>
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

    return display ? (
      <div
        key={index}
        className="xv-math-block"
        dir="ltr"
        role="math"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    ) : (
      <span
        key={index}
        className="xv-math-inline"
        dir="ltr"
        role="math"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  } catch {
    const fallback = formatMathFallback(expression);
    return <code key={index} className="xv-math-fallback" dir="ltr">{fallback}</code>;
  }
}

function renderTextWithMath(text: string, katex: KatexEngine | null): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = new RegExp(MATH_DELIMITER_PATTERN.source, "g");
  let cursor = 0;
  let index = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    const raw = match[0];
    const start = match.index;
    const isDisplay = raw.startsWith("$$") || raw.startsWith("\\[");
    const isDollarInline = raw.startsWith("$") && !raw.startsWith("$$");
    const expression = isDisplay
      ? raw.startsWith("$$")
        ? raw.slice(2, -2)
        : raw.slice(2, -2)
      : isDollarInline
        ? raw.slice(1, -1)
        : raw.slice(2, -2);

    if (
      isDollarInline &&
      ((start > 0 && text[start - 1] === "\\") || /^\s|\s$/.test(expression))
    ) {
      continue;
    }

    if (start > cursor) nodes.push(text.slice(cursor, start));
    nodes.push(
      <MathExpression
        key={`math-${start}-${index}`}
        expression={expression.trim()}
        display={isDisplay}
        katex={katex}
        index={index}
      />,
    );
    cursor = start + raw.length;
    index += 1;
  }

  if (cursor === 0) return [text];
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

function renderMathChildren(children: ReactNode, katex: KatexEngine | null): ReactNode {
  return Children.map(children, (child) => {
    if (typeof child === "string") {
      return katex || containsMath(child) ? renderTextWithMath(child, katex) : child;
    }

    if (!isValidElement<{ children?: ReactNode }>(child)) return child;
    if (
      typeof child.type === "string" &&
      ["code", "pre", "kbd", "samp"].includes(child.type)
    ) {
      return child;
    }

    const nested = child.props.children;
    if (nested === undefined || nested === null) return child;
    return cloneElement(child, {}, renderMathChildren(nested, katex));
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

  useEffect(() => {
    if (!containsMath(content)) return;
    let active = true;
    void loadKatex().then((engine) => {
      if (active) setKatex(engine);
    });
    return () => {
      active = false;
    };
  }, [content]);

  const components = useMemo(
    () => ({
      p: ({ children, ...props }: React.ComponentProps<"p">) => (
        <p {...props}>{renderMathChildren(children, katex)}</p>
      ),
      h1: ({ children, ...props }: React.ComponentProps<"h1">) => (
        <h1 {...props}>{renderMathChildren(children, katex)}</h1>
      ),
      h2: ({ children, ...props }: React.ComponentProps<"h2">) => (
        <h2 {...props}>{renderMathChildren(children, katex)}</h2>
      ),
      h3: ({ children, ...props }: React.ComponentProps<"h3">) => (
        <h3 {...props}>{renderMathChildren(children, katex)}</h3>
      ),
      h4: ({ children, ...props }: React.ComponentProps<"h4">) => (
        <h4 {...props}>{renderMathChildren(children, katex)}</h4>
      ),
      h5: ({ children, ...props }: React.ComponentProps<"h5">) => (
        <h5 {...props}>{renderMathChildren(children, katex)}</h5>
      ),
      h6: ({ children, ...props }: React.ComponentProps<"h6">) => (
        <h6 {...props}>{renderMathChildren(children, katex)}</h6>
      ),
      li: ({ children, ...props }: React.ComponentProps<"li">) => (
        <li {...props}>{renderMathChildren(children, katex)}</li>
      ),
      th: ({ children, ...props }: React.ComponentProps<"th">) => (
        <th {...props}>{renderMathChildren(children, katex)}</th>
      ),
      td: ({ children, ...props }: React.ComponentProps<"td">) => (
        <td {...props}>{renderMathChildren(children, katex)}</td>
      ),
      blockquote: ({ children, ...props }: React.ComponentProps<"blockquote">) => (
        <blockquote {...props}>{renderMathChildren(children, katex)}</blockquote>
      ),
      a: ({ children, ...props }: React.ComponentProps<"a">) => (
        <a {...props} target="_blank" rel="noopener noreferrer">
          {renderMathChildren(children, katex)}
        </a>
      ),
      pre: ({ children }: React.ComponentProps<"pre">) => <CodeBlock>{children}</CodeBlock>,
    }),
    [katex],
  );

  return (
    <div className="xv-prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
});
