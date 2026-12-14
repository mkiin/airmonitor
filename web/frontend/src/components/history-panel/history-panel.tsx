import { createMemo, createSignal, Show } from "solid-js";
import { getReadings } from "@/actions.ts";
import { RangeChart } from "@/components/range-chart/range-chart.tsx";
import { RangeSelector } from "@/components/range-selector/range-selector.tsx";
import { RequestError } from "@/components/request-error/request-error.tsx";
import { createRequest } from "@/create-request.ts";
import { labels, periods, timestamp, units, type Metric, type Range } from "@/metrics.ts";
import { chartPoints, historyWindow, statistics } from "./aggregate.ts";
import { ReadingStats } from "./reading-stats.tsx";

export function HistoryPanel(props: { measuredAt: number; metric: Metric }) {
  const [range, setRange] = createSignal<Range>("24h");
  const end = createMemo(() => props.measuredAt);
  const history = createRequest(
    () => ({ range: range(), end: end() }),
    async ({ range, end }, signal) => ({
      range,
      end,
      rows: await getReadings(historyWindow(end, range), signal),
    }),
  );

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
          <Show when={history.data()}>
            {(data) => {
              const period = () => periods[data().range];
              return (
                <div class="text-xs text-muted-foreground">
                  {timestamp(data().end - period().duration)} – {timestamp(data().end)}
                  {period().label && ` · ${period().label}`}
                </div>
              );
            }}
          </Show>
        </div>
        <RangeSelector
          selected={history.failed() ? (history.data()?.range ?? range()) : range()}
          onSelect={(next) => {
            if (history.failed() && next === range()) history.reload();
            else setRange(next);
          }}
        />
      </header>
      <Show when={history.failed()}>
        <RequestError message={`Unable to load ${range()} history.`} onRetry={history.reload} />
      </Show>
      <Show
        when={history.data()}
        fallback={
          <Show when={!history.failed()}>
            <p role="status" class="p-md">
              Loading history…
            </p>
          </Show>
        }
      >
        {(data) => {
          const points = createMemo(() => chartPoints(data().rows, data().range, props.metric));
          const stats = createMemo(() => statistics(data().rows, props.metric));
          return (
            <Show when={stats()} fallback={<p class="p-md">No readings in this range.</p>}>
              {(summary) => (
                <>
                  <RangeChart
                    points={points()}
                    end={data().end}
                    metric={props.metric}
                    range={data().range}
                  />
                  <ReadingStats stats={summary()} metric={props.metric} />
                </>
              )}
            </Show>
          );
        }}
      </Show>
    </section>
  );
}
