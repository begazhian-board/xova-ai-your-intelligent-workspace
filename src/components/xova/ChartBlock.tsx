import { useId } from "react";
import { useI18n } from "@/lib/i18n";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type ChartKind = "bar" | "line" | "area" | "pie";
type ChartRow = Record<string, string | number>;

interface ChartSeries {
  key: string;
  label: string;
}

interface ChartSpec {
  type: ChartKind;
  title: string;
  description: string | null;
  xKey: string;
  series: ChartSeries[];
  data: ChartRow[];
}

const KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_]{0,39}$/;
const MAX_POINTS = 48;
const MAX_SERIES = 5;
const CHART_COLORS = [
  "var(--brand)",
  "oklch(0.48 0.16 255)",
  "oklch(0.68 0.12 250)",
  "oklch(0.78 0.08 245)",
  "oklch(0.42 0.025 255)",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseChartSpec(source: string, fallbackTitle: string): ChartSpec | null {
  try {
    const raw: unknown = JSON.parse(source);
    if (!isRecord(raw)) return null;

    // Accept both XOVA's native schema and the common chart schema emitted by AI models.
    const rawType = raw["type"] ?? raw["chartType"];
    const type = rawType === "pie" ? "pie" : rawType;
    const title = raw["title"] ?? raw["name"] ?? fallbackTitle;
    const xKey = raw["xKey"] ?? raw["xAxisKey"] ?? raw["nameKey"] ?? "x";
    const rawData = raw["data"];
    const rawSeries = Array.isArray(raw["series"])
      ? raw["series"]
      : type === "pie" && typeof raw["valueKey"] === "string"
        ? [{ dataKey: raw["valueKey"], label: raw["valueKey"] }]
        : raw["series"];

    if (
      (type !== "bar" && type !== "line" && type !== "area" && type !== "pie") ||
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 140 ||
      typeof xKey !== "string" ||
      !KEY_PATTERN.test(xKey) ||
      !Array.isArray(rawSeries) ||
      rawSeries.length < 1 ||
      rawSeries.length > MAX_SERIES ||
      !Array.isArray(rawData) ||
      rawData.length < 1 ||
      rawData.length > MAX_POINTS
    ) {
      return null;
    }

    const series: ChartSeries[] = [];
    const seenKeys = new Set<string>();

    for (const item of rawSeries) {
      if (!isRecord(item)) {
        return null;
      }
      const key = item["key"] ?? item["dataKey"] ?? item["yKey"];
      const label = item["label"] ?? item["name"] ?? key;
      if (
        typeof key !== "string" ||
        !KEY_PATTERN.test(key) ||
        key === xKey ||
        typeof label !== "string" ||
        !label.trim() ||
        label.length > 80 ||
        seenKeys.has(key)
      ) {
        return null;
      }

      seenKeys.add(key);
      series.push({ key, label });
    }

    if (type === "pie" && series.length !== 1) return null;

    const data: ChartRow[] = [];
    for (const item of rawData) {
      if (!isRecord(item)) return null;
      const category = item[xKey];

      if (
        (typeof category !== "string" && typeof category !== "number") ||
        (typeof category === "number" && !Number.isFinite(category)) ||
        (typeof category === "string" && (!category.trim() || category.length > 90))
      ) {
        return null;
      }

      const row: ChartRow = { [xKey]: category };
      for (const itemSeries of series) {
        const value = item[itemSeries.key];
        if (typeof value !== "number" || !Number.isFinite(value) || Math.abs(value) > 1e15) {
          return null;
        }
        row[itemSeries.key] = value;
      }
      data.push(row);
    }

    return {
      type,
      title: title.trim(),
      description: typeof raw["description"] === "string" ? raw["description"].slice(0, 240) : null,
      xKey,
      series,
      data,
    };
  } catch {
    return null;
  }
}

const chartTypeLabels: Record<ChartKind, { ar: string; en: string }> = {
  bar: { ar: "أعمدة", en: "Bar chart" },
  line: { ar: "خطي", en: "Line chart" },
  area: { ar: "مساحي", en: "Area chart" },
  pie: { ar: "دائري", en: "Pie chart" },
};

export function ChartBlock({ code }: { code: string }) {
  const chartId = useId().replace(/:/g, "");
  const { dir } = useI18n();
  const spec = parseChartSpec(code, dir === "rtl" ? "الرسم البياني" : "Chart");

  if (!spec) {
    return (
      <div
        role="status"
        className="my-4 rounded-xl border border-border bg-subtle p-3 text-sm text-muted-foreground"
      >
        {dir === "rtl"
          ? "مش قادر أعرض الرسم بالصيغة دي. جرّب تطلب رسم بياني ببيانات واضحة."
          : "This chart format could not be rendered. Ask for a chart with clearly labeled data."}
      </div>
    );
  }

  const labelByKey = Object.fromEntries(spec.series.map((item) => [item.key, item.label]));
  const tooltipStyle = {
    border: "1px solid var(--border)",
    borderRadius: "12px",
    backgroundColor: "var(--surface)",
    color: "var(--foreground)",
    boxShadow: "var(--shadow-panel)",
  };
  const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });
  const axisTick = { fill: "var(--muted-foreground)", fontSize: 11 };
  const axisLine = { stroke: "var(--border)" };

  return (
    <figure
      dir="auto"
      aria-labelledby={"xova-chart-title-" + chartId}
      className="my-5 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm"
    >
      <figcaption className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h3
            id={"xova-chart-title-" + chartId}
            className="text-sm font-semibold leading-relaxed text-foreground sm:text-base"
          >
            {spec.title}
          </h3>
          {spec.description && (
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{spec.description}</p>
          )}
        </div>
        <span className="shrink-0 rounded-full border border-brand/20 bg-brand-soft px-2.5 py-1 text-[11px] font-medium text-brand">
          {chartTypeLabels[spec.type][dir === "rtl" ? "ar" : "en"]}
        </span>
      </figcaption>

      <div className="h-[280px] w-full px-2 py-4 sm:h-[340px] sm:px-4">
        <ResponsiveContainer width="100%" height="100%">
          {spec.type === "pie" ? (
            <PieChart>
              <Tooltip
                contentStyle={tooltipStyle}
                formatter={(value) => numberFormat.format(Number(value))}
              />
              <Legend
                verticalAlign="bottom"
                formatter={(value) => labelByKey[String(value)] ?? String(value)}
              />
              <Pie
                data={spec.data}
                dataKey={spec.series[0]!.key}
                nameKey={spec.xKey}
                cx="50%"
                cy="46%"
                innerRadius="48%"
                outerRadius="76%"
                paddingAngle={3}
                stroke="var(--surface)"
                strokeWidth={3}
              >
                {spec.data.map((row, index) => (
                  <Cell
                    key={String(row[spec.xKey]) + "-" + index}
                    fill={CHART_COLORS[index % CHART_COLORS.length]!}
                  />
                ))}
              </Pie>
            </PieChart>
          ) : (
            <>
              {spec.type === "bar" && (
                <BarChart
                  data={spec.data}
                  margin={{ top: 8, right: 8, bottom: 8, left: 0 }}
                  barGap={6}
                >
                  <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                  <XAxis
                    dataKey={spec.xKey}
                    tick={axisTick}
                    tickLine={false}
                    axisLine={axisLine}
                    minTickGap={18}
                  />
                  <YAxis
                    tick={axisTick}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value: number) => numberFormat.format(value)}
                    width={48}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  {spec.series.length > 1 && (
                    <Legend formatter={(value) => labelByKey[String(value)] ?? String(value)} />
                  )}
                  {spec.series.map((item, index) => (
                    <Bar
                      key={item.key}
                      dataKey={item.key}
                      name={item.label}
                      fill={CHART_COLORS[index % CHART_COLORS.length]!}
                      radius={[7, 7, 0, 0]}
                      maxBarSize={54}
                    />
                  ))}
                </BarChart>
              )}

              {spec.type === "line" && (
                <LineChart data={spec.data} margin={{ top: 8, right: 10, bottom: 8, left: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                  <XAxis
                    dataKey={spec.xKey}
                    tick={axisTick}
                    tickLine={false}
                    axisLine={axisLine}
                    minTickGap={18}
                  />
                  <YAxis
                    tick={axisTick}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value: number) => numberFormat.format(value)}
                    width={48}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  {spec.series.length > 1 && (
                    <Legend formatter={(value) => labelByKey[String(value)] ?? String(value)} />
                  )}
                  {spec.series.map((item, index) => (
                    <Line
                      key={item.key}
                      type="monotone"
                      dataKey={item.key}
                      name={item.label}
                      stroke={CHART_COLORS[index % CHART_COLORS.length]!}
                      strokeWidth={2.8}
                      dot={{ r: 3, strokeWidth: 2 }}
                      activeDot={{ r: 6, strokeWidth: 0 }}
                    />
                  ))}
                </LineChart>
              )}

              {spec.type === "area" && (
                <AreaChart data={spec.data} margin={{ top: 8, right: 10, bottom: 8, left: 0 }}>
                  <defs>
                    {spec.series.map((item, index) => (
                      <linearGradient
                        key={item.key}
                        id={"xova-area-" + chartId + "-" + item.key}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor={CHART_COLORS[index % CHART_COLORS.length]!}
                          stopOpacity={0.34}
                        />
                        <stop
                          offset="100%"
                          stopColor={CHART_COLORS[index % CHART_COLORS.length]!}
                          stopOpacity={0.02}
                        />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                  <XAxis
                    dataKey={spec.xKey}
                    tick={axisTick}
                    tickLine={false}
                    axisLine={axisLine}
                    minTickGap={18}
                  />
                  <YAxis
                    tick={axisTick}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value: number) => numberFormat.format(value)}
                    width={48}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  {spec.series.length > 1 && (
                    <Legend formatter={(value) => labelByKey[String(value)] ?? String(value)} />
                  )}
                  {spec.series.map((item, index) => (
                    <Area
                      key={item.key}
                      type="monotone"
                      dataKey={item.key}
                      name={item.label}
                      stroke={CHART_COLORS[index % CHART_COLORS.length]!}
                      fill={"url(#xova-area-" + chartId + "-" + item.key + ")"}
                      strokeWidth={2.5}
                      activeDot={{ r: 5 }}
                    />
                  ))}
                </AreaChart>
              )}
            </>
          )}
        </ResponsiveContainer>
      </div>

      <div className="flex items-center justify-between border-t border-border bg-subtle/70 px-4 py-2 text-[11px] text-muted-foreground">
        <span>
          {spec.data.length} {dir === "rtl" ? "نقطة بيانات" : "data points"}
        </span>
        <span>
          {spec.series.length} {dir === "rtl" ? "سلسلة بيانات" : "data series"}
        </span>
      </div>
    </figure>
  );
}
