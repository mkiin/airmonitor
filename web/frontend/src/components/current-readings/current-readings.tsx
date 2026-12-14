import { createMemo, For } from "solid-js";
import { getReadings } from "@/actions.ts";
import type { Reading } from "@/client.ts";
import { ReadingBoundary } from "@/components/reading-boundary/reading-boundary.tsx";
import { metrics, type Metric } from "@/metrics.ts";
import { keepLastReading } from "@/reading-query.ts";
import { ReadingCard } from "./reading-card.tsx";
import { recentTrend, trendWindow } from "./recent-trend.ts";

export function CurrentReadings(props: {
  latest: Reading;
  metric: Metric;
  onSelect: (metric: Metric) => void;
}) {
  const measuredAt = createMemo(() => props.latest.measuredAt);
  // The first measurement can render alone. Later measurements and their
  // hourly comparison should commit together.
  const previous = createMemo(
    keepLastReading((signal) => getReadings(trendWindow(measuredAt()), signal)),
    { loadingValue: { value: [], stale: false } },
  );

  return (
    <section aria-label="Latest readings">
      <ReadingBoundary source={previous} error="Unable to load the last hour.">
        {(rows) => {
          const trend = createMemo(() => recentTrend(previous().stale ? [] : rows(), props.latest));
          return (
            <div class="grid grid-cols-3 gap-sm sm:gap-md">
              <For each={metrics}>
                {(key) => (
                  <ReadingCard
                    metric={key}
                    value={props.latest[key]}
                    selected={props.metric === key}
                    trend={trend()}
                    onSelect={() => props.onSelect(key)}
                  />
                )}
              </For>
            </div>
          );
        }}
      </ReadingBoundary>
    </section>
  );
}
