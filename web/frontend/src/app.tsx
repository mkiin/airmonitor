import { createMemo, createSignal, Errored, latest, Loading } from "solid-js";
import { getLatestReading } from "#frontend/actions.ts";
import { CurrentReadings } from "#frontend/components/current-readings/current-readings.tsx";
import { HistoryPanel } from "#frontend/components/history-panel/history-panel.tsx";
import { MonitorHeader } from "#frontend/components/monitor-header/monitor-header.tsx";
import type { Metric } from "#frontend/metrics.ts";

export function App() {
  const [metric, setMetric] = createSignal<Metric>("co2");
  const reading = createMemo(getLatestReading);
  // Metric switches use local data even while a different range is loading.
  const selectedMetric = () => latest(metric);

  const dashboard = () => {
    const sample = reading();
    if (!sample) return <p role="status">No readings yet.</p>;

    return (
      <>
        <CurrentReadings latest={sample} metric={selectedMetric()} onSelect={setMetric} />
        <HistoryPanel measuredAt={sample.measuredAt} metric={selectedMetric()} />
      </>
    );
  };

  return (
    <main class="mx-auto grid gap-md p-md max-inline-dashboard sm:gap-lg sm:p-lg">
      <Errored fallback={<p role="alert">Unable to load readings.</p>}>
        <Loading fallback={<p role="status">Loading readings…</p>}>
          <MonitorHeader measuredAt={reading()?.measuredAt} />
          {dashboard()}
        </Loading>
      </Errored>
    </main>
  );
}
