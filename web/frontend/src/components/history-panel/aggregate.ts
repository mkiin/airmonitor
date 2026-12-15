import type { Reading } from "#frontend/client.ts";
import { periods, type Metric, type Range } from "#frontend/metrics.ts";

export function historyWindow(measuredAt: number, range: Range) {
  // The API uses [from, to). Include the last measurement exactly once.
  const to = measuredAt + 1;
  return { from: Math.max(0, to - periods[range].duration), to };
}

export function statistics(rows: Reading[], metric: Metric) {
  if (!rows.length) return null;
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  for (const row of rows) {
    min = Math.min(min, row[metric]);
    max = Math.max(max, row[metric]);
    sum += row[metric];
  }
  return { min, avg: sum / rows.length, max };
}

// Use time windows ending at the latest reading, even when samples are missing.
export function chartPoints(rows: Reading[], range: Range, metric: Metric) {
  const end = rows.at(-1)?.measuredAt;
  if (end === undefined) return [];
  const { duration, bucket } = periods[range];
  if (!bucket) return rows.map((row) => ({ time: row.measuredAt, value: row[metric] }));

  const start = end - duration;
  let index = 0;
  let row = rows[index];
  return Array.from({ length: duration / bucket }, (_, i) => {
    const time = start + (i + 1) * bucket;
    let sum = 0;
    let count = 0;
    while (row && row.measuredAt <= time) {
      if (row.measuredAt > time - bucket) {
        sum += row[metric];
        count++;
      }
      row = rows[++index];
    }
    return { time, value: count ? sum / count : null };
  });
}
