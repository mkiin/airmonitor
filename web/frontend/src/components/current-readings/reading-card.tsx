import { Area, AreaChart, ResponsiveContainer, YAxis } from "@solidports/recharts";
import { createMemo, Show } from "solid-js";
import { formatValue, labels, units, type Metric } from "#frontend/metrics.ts";
import type { recentTrend } from "./recent-trend.ts";

const activeClasses = { co2: "bg-co2", temperature: "bg-temperature", humidity: "bg-humidity" };

export function ReadingCard(props: {
  metric: Metric;
  value: number;
  selected: boolean;
  trend: ReturnType<typeof recentTrend>;
  onSelect: () => void;
}) {
  const change = createMemo(() => {
    const previousReading = props.trend.previousReading;
    if (!previousReading) return "—";
    const delta = props.value - previousReading[props.metric];
    const amount = formatValue(Math.abs(delta), props.metric);
    const sign = Number.parseFloat(amount) === 0 ? "" : delta > 0 ? "+" : "−";
    return `${sign}${amount} ${props.metric === "humidity" ? "pp" : units[props.metric]}`;
  });

  return (
    <button
      type="button"
      aria-pressed={props.selected ? "true" : "false"}
      onClick={props.onSelect}
      class={[
        "grid pressable gap-sm p-xs text-start min-inline-0 sm:gap-md sm:p-md",
        props.selected ? activeClasses[props.metric] : "bg-surface",
      ]}
    >
      <span class="flex items-center justify-between text-xs font-heading sm:text-base">
        {labels[props.metric]}
        <Show when={props.selected}>
          <span
            aria-hidden="true"
            class="
              hidden aspect-square place-items-center rounded-full bg-foreground text-xs
              text-surface inline-md
              sm:grid
            "
          >
            ✓
          </span>
        </Show>
      </span>
      <span class="flex flex-col gap-xs text-reading tabular-nums sm:flex-row sm:items-baseline">
        {formatValue(props.value, props.metric)}
        <span class="text-xs sm:text-base">{units[props.metric]}</span>
      </span>
      <span class="flex items-end justify-between gap-xs text-xs">
        <span class="grid gap-xs">
          vs 1h ago<strong class="tabular-nums">{change()}</strong>
        </span>
        <span aria-hidden="true" class="hidden block-sparkline inline-2/5 min-inline-0 sm:block">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={props.trend.recentReadings}
              accessibilityLayer={false}
              margin={{ top: 2, left: 2, bottom: 2, right: 2 }}
            >
              <YAxis hide domain={["dataMin", "dataMax"]} />
              <Area
                dataKey={props.metric}
                type="natural"
                isAnimationActive={false}
                stroke="var(--color-chart-line)"
                strokeWidth={2}
                fill={props.selected ? "var(--color-surface)" : `var(--color-${props.metric})`}
                fillOpacity={1}
              />
            </AreaChart>
          </ResponsiveContainer>
        </span>
      </span>
    </button>
  );
}
