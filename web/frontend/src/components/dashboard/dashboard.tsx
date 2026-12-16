import { createMemo, createSignal, Show } from "solid-js";
import { getLatestReading } from "#frontend/actions.ts";
import type { Metric } from "#frontend/metrics.ts";
import { DashboardHeader } from "./dashboard-header.tsx";
import { MetricChartPanel } from "./metric-chart/metric-chart-panel.tsx";
import { MetricContext } from "./metric-context.ts";
import { MetricGrid } from "./metric-grid/metric-grid.tsx";

export function Dashboard() {
  const metric = createSignal<Metric>("co2");
  const latestReading = createMemo(getLatestReading);

  return (
    <MetricContext value={metric}>
      <DashboardHeader measuredAt={latestReading()?.measuredAt} />
      <Show when={latestReading()} fallback={<p role="status">No readings yet.</p>}>
        {(reading) => (
          <>
            <MetricGrid latestReading={reading()} />
            <MetricChartPanel measuredAt={reading().measuredAt} />
          </>
        )}
      </Show>
    </MetricContext>
  );
}
