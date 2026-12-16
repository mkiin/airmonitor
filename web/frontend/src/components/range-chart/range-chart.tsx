import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "@solidports/recharts";
import { createMemo, Show } from "solid-js";
import {
  formatDate,
  formatTime,
  formatValue,
  labels,
  periods,
  timestamp,
  units,
  type Metric,
  type Range,
} from "#frontend/metrics.ts";
import { chartMorph } from "./chart-motion.ts";

export function RangeChart(props: {
  chartData: { time: number; value: number | null }[];
  end: number;
  metric: Metric;
  range: Range;
}) {
  const period = () => periods[props.range];
  const ticks = createMemo(() => {
    const steps = props.range === "7d" ? 7 : 6;
    const step = period().duration / steps;
    return Array.from({ length: steps + 1 }, (_, i) => props.end - (steps - i) * step);
  });
  const hasTrend = createMemo(() =>
    props.chartData.some(
      (point, i, series) => point.value !== null && series[i + 1]?.value != null,
    ),
  );
  const motion = chartMorph();
  return (
    <div class="overflow-clip p-sm text-xs block-chart inline-full sm:p-md">
      <Show
        when={hasTrend()}
        fallback={
          <div class="grid place-items-center text-sm text-muted-foreground block-full">
            Not enough readings to show a trend yet.
          </div>
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={props.chartData}>
            <CartesianGrid vertical={false} stroke="var(--color-chart-grid)" />
            <XAxis
              type="number"
              dataKey="time"
              domain={[props.end - period().duration, props.end]}
              ticks={ticks()}
              interval="preserveStartEnd"
              tickFormatter={
                props.range === "6h" || props.range === "24h" ? formatTime : formatDate
              }
              axisLine={false}
              tickLine={false}
              minTickGap={16}
            />
            <YAxis domain={["auto", "auto"]} tickLine={false} axisLine={false} width={48} />
            <Tooltip
              cursor={{
                stroke: "var(--color-chart-cursor)",
                strokeDasharray: "var(--chart-cursor-dash)",
              }}
              contentStyle={{
                background: "var(--color-surface)",
                border: "2px solid var(--color-border)",
                "border-radius": "var(--radius-base)",
                "box-shadow": "var(--shadow-sm)",
                padding: "var(--spacing-sm)",
              }}
              labelStyle={{ "font-weight": "var(--font-weight-heading)" }}
              itemStyle={{ color: "var(--color-foreground)" }}
              labelFormatter={(value) => timestamp(Number(value))}
              formatter={(value) => [
                `${formatValue(Number(value), props.metric)} ${units[props.metric]}`,
                period().label || labels[props.metric],
              ]}
            />
            <Area
              {...motion}
              type="natural"
              dataKey="value"
              stroke="var(--color-chart-line)"
              strokeWidth={2}
              activeDot={{ fill: "var(--color-chart-active-dot)" }}
              fill={`var(--color-${props.metric})`}
              fillOpacity={1}
            />
          </AreaChart>
        </ResponsiveContainer>
      </Show>
    </div>
  );
}
