import { createMemo, Show } from "solid-js";
import type { Reading } from "#frontend/client.ts";
import { RangeChart } from "#frontend/components/range-chart/range-chart.tsx";
import type { Metric, Range } from "#frontend/metrics.ts";
import { chartPoints, statistics } from "./aggregate.ts";
import { ReadingStats } from "./reading-stats.tsx";

export function HistoryView(props: { range: Range; end: number; rows: Reading[]; metric: Metric }) {
  const points = createMemo(() => chartPoints(props.rows, props.range, props.metric));
  const stats = createMemo(() => statistics(props.rows, props.metric));

  return (
    <>
      <RangeChart points={points()} end={props.end} metric={props.metric} range={props.range} />
      <Show when={stats()}>
        {(summary) => <ReadingStats stats={summary()} metric={props.metric} />}
      </Show>
    </>
  );
}
