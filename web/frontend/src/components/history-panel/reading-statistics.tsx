import { For } from "solid-js";
import { formatValue, units, type Metric } from "#frontend/metrics.ts";
import type { calculateStatistics } from "./aggregate.ts";

export function ReadingStatistics(props: {
  statistics: NonNullable<ReturnType<typeof calculateStatistics>>;
  metric: Metric;
}) {
  return (
    <dl
      aria-label="All measurements in this range"
      class="m-0 grid grid-cols-3 border-bs-2 border-solid border-border"
    >
      <For each={["min", "avg", "max"] as const}>
        {(key) => (
          <div
            class="
              flex flex-col items-center justify-center gap-xs border-solid border-border py-md
              not-first:border-s-2
              sm:flex-row sm:gap-sm
            "
          >
            <dt class="text-xs capitalize sm:text-sm">{key}</dt>
            <dd class="m-0 text-base font-heading tabular-nums sm:text-xl">
              {formatValue(props.statistics[key], props.metric)}{" "}
              <span class="text-xs font-base">{units[props.metric]}</span>
            </dd>
          </div>
        )}
      </For>
    </dl>
  );
}
