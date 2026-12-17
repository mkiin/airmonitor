import { createMemo, For, Show, useContext } from "solid-js";
import type { Reading } from "#frontend/client.ts";
import { MetricContext } from "#frontend/components/dashboard/metric-context.ts";
import { formatValue, units } from "#frontend/metrics.ts";
import { calculateStatistics } from "./statistics.ts";

export function ReadingStatistics(props: { readings: Reading[] }) {
  const [metric] = useContext(MetricContext);
  const statistics = createMemo(() => calculateStatistics(props.readings, metric()));

  return (
    <Show when={statistics()}>
      {(values) => (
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
                  {formatValue(values()[key], metric())}{" "}
                  <span class="text-xs font-base">{units[metric()]}</span>
                </dd>
              </div>
            )}
          </For>
        </dl>
      )}
    </Show>
  );
}
