import { createMemo, For, Show } from "solid-js";
import { getReadings } from "@/actions.ts";
import type { Reading } from "@/client.ts";
import { RequestError } from "@/components/request-error/request-error.tsx";
import { createRequest } from "@/create-request.ts";
import { metrics, type Metric } from "@/metrics.ts";
import { ReadingCard } from "./reading-card.tsx";
import { recentTrend, trendWindow } from "./recent-trend.ts";

export function CurrentReadings(props: {
  latest: Reading;
  metric: Metric;
  onSelect: (metric: Metric) => void;
}) {
  const measuredAt = createMemo(() => props.latest.measuredAt);
  const previous = createRequest(measuredAt, async (end, signal) =>
    end === 0 ? [] : getReadings(trendWindow(end), signal),
  );
  const trend = createMemo(() => recentTrend(previous.data() ?? [], props.latest));

  return (
    <section aria-label="Latest readings" class="grid grid-cols-3 gap-sm sm:gap-md">
      <For each={metrics}>
        {(key) => (
          <ReadingCard
            metric={key}
            selected={props.metric === key}
            trend={trend()}
            onSelect={() => props.onSelect(key)}
          />
        )}
      </For>
      <Show when={previous.failed()}>
        <div class="col-span-full">
          <RequestError message="Unable to load the last hour." onRetry={previous.reload} />
        </div>
      </Show>
    </section>
  );
}
