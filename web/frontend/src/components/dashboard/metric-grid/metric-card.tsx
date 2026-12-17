import { Show, useContext } from "solid-js";
import { MetricContext } from "#frontend/components/dashboard/metric-context.ts";
import { formatChange, formatValue, labels, units, type Metric } from "#frontend/metrics.ts";

const activeClasses = { co2: "bg-co2", temperature: "bg-temperature", humidity: "bg-humidity" };

export function MetricCard(props: { metric: Metric; value: number; previousValue?: number }) {
  const [selectedMetric, setMetric] = useContext(MetricContext);
  const selected = () => selectedMetric() === props.metric;

  return (
    <button
      type="button"
      aria-pressed={selected() ? "true" : "false"}
      onClick={() => setMetric(props.metric)}
      class={[
        "grid pressable gap-sm p-xs text-start min-inline-0 sm:gap-md sm:p-md",
        selected() ? activeClasses[props.metric] : "bg-surface",
      ]}
    >
      <span class="flex items-center justify-between text-xs font-heading sm:text-base">
        {labels[props.metric]}
        <Show when={selected()}>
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
      <span class="flex flex-col gap-xs text-xs sm:flex-row sm:items-baseline sm:gap-sm">
        vs 1h ago
        <strong class="tabular-nums">
          {props.previousValue === undefined
            ? "—"
            : formatChange(props.value - props.previousValue, props.metric)}
        </strong>
      </span>
    </button>
  );
}
