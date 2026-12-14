import { createDeferred, createMemo, createSignal, isPending, refresh } from "solid-js";
import { getReadings } from "@/actions.ts";
import { RangeSelector } from "@/components/range-selector/range-selector.tsx";
import { ReadingBoundary } from "@/components/reading-boundary/reading-boundary.tsx";
import { labels, periods, timestamp, units, type Metric, type Range } from "@/metrics.ts";
import { keepLastReading } from "@/reading-query.ts";
import { historyWindow } from "./aggregate.ts";
import { HistoryView } from "./history-view.tsx";

function HistoryHeader(props: {
  metric: Metric;
  requested: Range;
  displayed?: { range: Range; end: number } | null;
  stale?: boolean;
  pending: boolean;
  onSelect: (range: Range) => void;
}) {
  return (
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
          {props.displayed && periodLabel(props.displayed.range, props.displayed.end)}
          {props.pending && " · Updating…"}
        </div>
      </div>
      <RangeSelector
        selected={props.stale && props.displayed ? props.displayed.range : props.requested}
        onSelect={props.onSelect}
      />
    </header>
  );
}

function periodLabel(range: Range, end: number) {
  const { duration, label } = periods[range];
  const interval = `${timestamp(end - duration)} – ${timestamp(end)}`;
  return label ? `${interval} · ${label}` : interval;
}

export function HistoryPanel(props: { measuredAt: number; metric: Metric }) {
  const [range, setRange] = createSignal<Range>("24h");
  const measuredAt = createMemo(() => props.measuredAt);
  // Let the selector and metric update immediately, while the chart and its
  // period label keep using the same completed response.
  const history = createDeferred(
    keepLastReading(async (signal) => {
      const selected = range();
      const end = measuredAt();
      const rows = await getReadings(historyWindow(end, selected), signal);
      return rows.length ? { range: selected, end, rows } : null;
    }),
  );

  return (
    <section
      aria-labelledby="history"
      class="rounded-base border-2 border-solid border-border bg-surface shadow-md min-inline-0"
    >
      <ReadingBoundary
        source={history}
        loading="Loading history…"
        empty="No readings in this range."
        error={`Unable to load ${range()} history.`}
        header={(data) => (
          <HistoryHeader
            metric={props.metric}
            requested={range()}
            displayed={data()?.value}
            stale={data()?.stale}
            pending={isPending(data)}
            onSelect={(next) => {
              if (data()?.stale && next === range()) void refresh(history);
              else setRange(next);
            }}
          />
        )}
      >
        {(data) => <HistoryView data={data()} metric={props.metric} />}
      </ReadingBoundary>
    </section>
  );
}
