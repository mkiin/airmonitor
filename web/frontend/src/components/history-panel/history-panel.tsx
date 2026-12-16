import { createMemo, createSignal, Errored, isPending, latest, Loading, onCleanup } from "solid-js";
import { getReadings } from "#frontend/actions.ts";
import { RangeSelector } from "#frontend/components/range-selector/range-selector.tsx";
import { labels, periods, timestamp, units, type Metric, type Range } from "#frontend/metrics.ts";
import { historyWindow } from "./aggregate.ts";
import { HistoryView } from "./history-view.tsx";

function periodLabel(range: Range, end: number) {
  const { duration, label } = periods[range];
  const interval = `${timestamp(end - duration)} – ${timestamp(end)}`;
  return label ? `${interval} · ${label}` : interval;
}

export function HistoryPanel(props: { measuredAt: number; metric: Metric }) {
  const [range, setRange] = createSignal<Range>("24h");
  const readings = createMemo(() => {
    const controller = new AbortController();
    onCleanup(() => controller.abort());
    return getReadings(historyWindow(props.measuredAt, range()), controller.signal);
  });

  return (
    <section
      aria-labelledby="history"
      class="rounded-base border-2 border-solid border-border bg-surface shadow-md min-inline-0"
    >
      <header
        class="
          flex flex-col gap-md border-be-2 border-solid border-border p-md
          sm:flex-row sm:items-center sm:justify-between
        "
      >
        <div aria-live="polite">
          <h2 id="history" class="m-0 text-lg">
            {labels[props.metric]} history ({units[props.metric]})
          </h2>
          <div class="text-xs text-muted-foreground">
            {periodLabel(range(), props.measuredAt)}
            {isPending(range) && " · Updating…"}
          </div>
        </div>
        <RangeSelector selected={latest(range)} onSelect={setRange} />
      </header>
      <Errored
        fallback={
          <p role="alert" class="p-md">
            Unable to load history.
          </p>
        }
      >
        <Loading
          fallback={
            <p role="status" class="p-md">
              Loading history…
            </p>
          }
        >
          {readings().length ? (
            <HistoryView
              readings={readings()}
              range={range()}
              end={props.measuredAt}
              metric={props.metric}
            />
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
