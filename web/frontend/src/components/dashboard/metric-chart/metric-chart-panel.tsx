import { createMemo, createSignal, Errored, Loading, onCleanup, useContext } from "solid-js";
import { getReadings } from "#frontend/actions.ts";
import { MetricContext } from "#frontend/components/dashboard/metric-context.ts";
import { historyWindow, labels, rangeConfigs, timestamp, type Range } from "#frontend/metrics.ts";
import { MetricTrendChart } from "./metric-trend-chart/metric-trend-chart.tsx";
import { ReadingStatistics } from "./reading-statistics/reading-statistics.tsx";
import { TimeRangeSelector } from "./time-range-selector.tsx";

function formatRangeLabel(range: Range, end: number) {
  const { duration, label } = rangeConfigs[range];
  const interval = `${timestamp(end - duration)} – ${timestamp(end)}`;
  return label ? `${interval} · ${label}` : interval;
}

export function MetricChartPanel(props: { measuredAt: number }) {
  const [metric] = useContext(MetricContext);
  const [range, setRange] = createSignal<Range>("24h");
  const readings = createMemo(() => {
    const controller = new AbortController();
    onCleanup(() => controller.abort());
    return getReadings(historyWindow(props.measuredAt, range()), controller.signal);
  });

  return (
    <section
      aria-labelledby="metric-chart"
      class="rounded-base border-2 border-solid border-border bg-surface shadow-md min-inline-0"
    >
      <header
        class="
          flex flex-col gap-md border-be-2 border-solid border-border p-md
          sm:flex-row sm:items-center sm:justify-between
        "
      >
        <div aria-live="polite">
          <h2 id="metric-chart" class="m-0 text-lg">
            {labels[metric()]}
          </h2>
          <span class="text-xs text-muted-foreground">
            {formatRangeLabel(range(), props.measuredAt)}
          </span>
        </div>
        <TimeRangeSelector selected={range()} onSelect={setRange} />
      </header>
      <Errored
        fallback={
          <p role="alert" class="p-md">
            Unable to load history.
          </p>
        }
      >
        <Loading
          on={range()}
          fallback={
            <p
              role="status"
              class="m-0 grid place-items-center text-sm text-muted-foreground block-chart"
            >
              Loading history…
            </p>
          }
        >
          {readings().length ? (
            <>
              <MetricTrendChart readings={readings()} range={range()} end={props.measuredAt} />
              <ReadingStatistics readings={readings()} />
            </>
          ) : (
            <p role="status" class="p-md">
              No readings in this range.
            </p>
          )}
        </Loading>
      </Errored>
    </section>
  );
}
