import { createMemo, createSignal, Errored, latest, Loading } from "solid-js";
import { getLatestReading } from "#frontend/actions.ts";
import { CurrentReadings } from "#frontend/components/current-readings/current-readings.tsx";
import { HistoryPanel } from "#frontend/components/history-panel/history-panel.tsx";
import { MonitorHeader } from "#frontend/components/monitor-header/monitor-header.tsx";
import type { Metric } from "#frontend/metrics.ts";

export function App() {
  const [metric, setMetric] = createSignal<Metric>("co2");
  const latestReading = createMemo(getLatestReading);
  // Metric switches use local data even while a different range is loading.
  const selectedMetric = () => latest(metric);

  const dashboard = () => {
    const reading = latestReading();
    if (!reading) return <p role="status">No readings yet.</p>;

    return (
      <>
        <CurrentReadings latestReading={reading} metric={selectedMetric()} onSelect={setMetric} />
        <HistoryPanel measuredAt={reading.measuredAt} metric={selectedMetric()} />
      </>
    );
  };

  return (
    <main class="mx-auto grid gap-md p-md max-inline-dashboard sm:gap-lg sm:p-lg">
      <Errored fallback={<p role="alert">Unable to load readings.</p>}>
        <Loading fallback={<p role="status">Loading readings…</p>}>
          <MonitorHeader measuredAt={latestReading()?.measuredAt} />
          {dashboard()}
        </Loading>
      </Errored>
    </main>
  );
}
