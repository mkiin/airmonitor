import { createMemo, Show } from "solid-js";
import type { Reading } from "#frontend/client.ts";
import { RangeChart } from "#frontend/components/range-chart/range-chart.tsx";
import type { Metric, Range } from "#frontend/metrics.ts";
import { buildChartData, calculateStatistics } from "./aggregate.ts";
import { ReadingStatistics } from "./reading-statistics.tsx";

export function HistoryView(props: {
  range: Range;
  end: number;
  readings: Reading[];
  metric: Metric;
}) {
  const chartData = createMemo(() => buildChartData(props.readings, props.range, props.metric));
  const statistics = createMemo(() => calculateStatistics(props.readings, props.metric));

  return (
    <>
      <RangeChart
        chartData={chartData()}
        end={props.end}
        metric={props.metric}
        range={props.range}
      />
      <Show when={statistics()}>
        {(readingStatistics) => (
          <ReadingStatistics statistics={readingStatistics()} metric={props.metric} />
        )}
      </Show>
    </>
  );
}
