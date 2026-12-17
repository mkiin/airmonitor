import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "@solidports/recharts";
import { createMemo, Show, useContext } from "solid-js";
import type { Reading } from "#frontend/client.ts";
import { MetricContext } from "#frontend/components/dashboard/metric-context.ts";
import {
  formatDate,
  formatTime,
  formatValue,
  labels,
  rangeConfigs,
  timestamp,
  units,
  type Range,
} from "#frontend/metrics.ts";
import { buildChartData, buildTicks } from "./chart-data.ts";
import { chartMorph } from "./chart-motion.ts";

export function MetricTrendChart(props: { readings: Reading[]; end: number; range: Range }) {
  const [metric] = useContext(MetricContext);
  const chartData = createMemo(() => buildChartData(props.readings, props.range, metric()));
  const rangeConfig = () => rangeConfigs[props.range];
  const ticks = createMemo(() => buildTicks(props.range, props.end));
  const hasTrend = createMemo(() =>
    chartData().some((point, i, series) => point.value !== null && series[i + 1]?.value != null),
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
          <AreaChart data={chartData()}>
            <CartesianGrid vertical={false} stroke="var(--color-chart-grid)" />
            <XAxis
              type="number"
              dataKey="time"
              domain={[props.end - rangeConfig().duration, props.end]}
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
                `${formatValue(Number(value), metric())} ${units[metric()]}`,
                rangeConfig().label || labels[metric()],
              ]}
            />
            <Area
              {...motion}
              type="natural"
              dataKey="value"
              stroke="var(--color-chart-line)"
              strokeWidth={2}
              activeDot={{ fill: "var(--color-chart-active-dot)" }}
              fill={`var(--color-${metric()})`}
              fillOpacity={1}
            />
          </AreaChart>
        </ResponsiveContainer>
      </Show>
    </div>
  );
}
