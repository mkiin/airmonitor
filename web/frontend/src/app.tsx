import { createSignal, onSettled, Show } from "solid-js";
import { getLatestReading } from "@/actions.ts";
import { CurrentReadings } from "@/components/current-readings/current-readings.tsx";
import { HistoryPanel } from "@/components/history-panel/history-panel.tsx";
import { MonitorHeader } from "@/components/monitor-header/monitor-header.tsx";
import { RequestError } from "@/components/request-error/request-error.tsx";
import { createRequest } from "@/create-request.ts";
import type { Metric } from "@/metrics.ts";

const refreshInterval = 5 * 60 * 1000;

export function App() {
  const [metric, setMetric] = createSignal<Metric>("co2");
  const latest = createRequest(
    () => undefined,
    (_, signal) => getLatestReading(signal),
  );

  onSettled(() => {
    const timer = window.setInterval(latest.reload, refreshInterval);
    return () => window.clearInterval(timer);
  });

  return (
    <main class="mx-auto grid gap-md p-md max-inline-dashboard sm:gap-lg sm:p-lg">
      <MonitorHeader measuredAt={latest.data()?.measuredAt} />
      <Show when={latest.failed()}>
        <RequestError message="Unable to load the latest reading." onRetry={latest.reload} />
      </Show>
      <Show
        when={latest.data()}
        fallback={
          <Show when={!latest.failed()}>
            <p role="status">{latest.data() === null ? "No readings yet." : "Loading readings…"}</p>
          </Show>
        }
      >
        {(reading) => (
          <>
            <CurrentReadings latest={reading()} metric={metric()} onSelect={setMetric} />
            <HistoryPanel measuredAt={reading().measuredAt} metric={metric()} />
          </>
        )}
      </Show>
    </main>
  );
}
