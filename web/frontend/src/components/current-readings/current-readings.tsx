import { createMemo, For } from "solid-js";
import { getReadings } from "#frontend/actions.ts";
import type { Reading } from "#frontend/client.ts";
import { metrics, type Metric } from "#frontend/metrics.ts";
import { ReadingCard } from "./reading-card.tsx";
import { recentTrend, trendWindow } from "./recent-trend.ts";

export function CurrentReadings(props: {
  latestReading: Reading;
  metric: Metric;
  onSelect: (metric: Metric) => void;
}) {
  // The cards can still show the current values without the hourly comparison.
  const readings = createMemo(
    () => getReadings(trendWindow(props.latestReading.measuredAt)).catch(() => []),
    { loadingValue: [] },
  );
  const trend = createMemo(() => recentTrend(readings(), props.latestReading));

  return (
    <section aria-label="Latest readings" class="grid grid-cols-3 gap-sm sm:gap-md">
      <For each={metrics}>
        {(key) => (
          <ReadingCard
            metric={key}
            value={props.latestReading[key]}
            selected={props.metric === key}
            trend={trend()}
            onSelect={() => props.onSelect(key)}
          />
        )}
      </For>
    </section>
  );
}
