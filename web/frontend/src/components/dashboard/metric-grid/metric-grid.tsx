import { createMemo, For } from "solid-js";
import { getPreviousReading } from "#frontend/actions.ts";
import type { Reading } from "#frontend/client.ts";
import { metrics } from "#frontend/metrics.ts";
import { MetricCard } from "./metric-card.tsx";

export function MetricGrid(props: { latestReading: Reading }) {
  // Keep the current values visible even if the hourly comparison is unavailable.
  const previousReading = createMemo(
    () => getPreviousReading(props.latestReading.measuredAt).catch(() => null),
    { loadingValue: null },
  );

  return (
    <section aria-label="Latest readings" class="grid grid-cols-3 gap-sm sm:gap-md">
      <For each={metrics}>
        {(metric) => (
          <MetricCard
            metric={metric}
            value={props.latestReading[metric]}
            previousValue={previousReading()?.[metric]}
          />
        )}
      </For>
    </section>
  );
}
