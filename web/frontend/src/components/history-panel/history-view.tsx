import { createMemo } from "solid-js";
import type { Reading } from "@/client.ts";
import { RangeChart } from "@/components/range-chart/range-chart.tsx";
import type { Metric, Range } from "@/metrics.ts";
import { chartPoints, statistics } from "./aggregate.ts";
import { ReadingStats } from "./reading-stats.tsx";

export function HistoryView(props: {
  data: { range: Range; end: number; rows: Reading[] };
  metric: Metric;
}) {
  const points = createMemo(() => chartPoints(props.data.rows, props.data.range, props.metric));
  const stats = createMemo(() => statistics(props.data.rows, props.metric));

  return (
    <>
      <RangeChart
        points={points()}
        end={props.data.end}
        metric={props.metric}
        range={props.data.range}
      />
      <ReadingStats stats={stats()!} metric={props.metric} />
    </>
  );
}
