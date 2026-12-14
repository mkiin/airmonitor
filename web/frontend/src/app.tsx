import { createDeferred, createSignal, onSettled, refresh } from "solid-js";
import { getLatestReading } from "@/actions.ts";
import { CurrentReadings } from "@/components/current-readings/current-readings.tsx";
import { HistoryPanel } from "@/components/history-panel/history-panel.tsx";
import { MonitorHeader } from "@/components/monitor-header/monitor-header.tsx";
import { ReadingBoundary } from "@/components/reading-boundary/reading-boundary.tsx";
import type { Metric } from "@/metrics.ts";
import { keepLastReading } from "@/reading-query.ts";

const refreshInterval = 5 * 60 * 1000;

export function App() {
  const [metric, setMetric] = createSignal<Metric>("co2");
  // Polling should leave the dashboard interactive until a new sample arrives.
  const latest = createDeferred(keepLastReading(getLatestReading));

  onSettled(() => {
    const timer = window.setInterval(() => refresh(latest), refreshInterval);
    return () => window.clearInterval(timer);
  });

  return (
    <main class="mx-auto grid gap-md p-md max-inline-dashboard sm:gap-lg sm:p-lg">
      <ReadingBoundary
        source={latest}
        header={(data) => <MonitorHeader measuredAt={data()?.value?.measuredAt} />}
        loading="Loading readings…"
        empty="No readings yet."
        error="Unable to load the latest reading."
      >
        {(reading) => (
          <>
            <CurrentReadings latest={reading()} metric={metric()} onSelect={setMetric} />
            <HistoryPanel measuredAt={reading().measuredAt} metric={metric()} />
          </>
        )}
      </ReadingBoundary>
    </main>
  );
}
