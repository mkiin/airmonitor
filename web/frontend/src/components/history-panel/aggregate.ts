import type { Reading } from "#frontend/client.ts";
import { periods, type Metric, type Range } from "#frontend/metrics.ts";

export function historyWindow(measuredAt: number, range: Range) {
  // The API uses [from, to). Include the last measurement exactly once.
  const to = measuredAt + 1;
  return { from: Math.max(0, to - periods[range].duration), to };
}

export function calculateStatistics(readings: Reading[], metric: Metric) {
  if (!readings.length) return null;
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  for (const reading of readings) {
    min = Math.min(min, reading[metric]);
    max = Math.max(max, reading[metric]);
    sum += reading[metric];
  }
  return { min, avg: sum / readings.length, max };
}

// Anchor time windows to the latest reading, even when there are gaps.
export function buildChartData(readings: Reading[], range: Range, metric: Metric) {
  const end = readings.at(-1)?.measuredAt;
  if (end === undefined) return [];
  const { duration, bucket } = periods[range];
  if (!bucket) {
    return readings.map((reading) => ({ time: reading.measuredAt, value: reading[metric] }));
  }

  const start = end - duration;
  let index = 0;
  let reading = readings[index];
  return Array.from({ length: duration / bucket }, (_, i) => {
    const time = start + (i + 1) * bucket;
    let sum = 0;
    let count = 0;
    while (reading && reading.measuredAt <= time) {
      if (reading.measuredAt > time - bucket) {
        sum += reading[metric];
        count++;
      }
      reading = readings[++index];
    }
    return { time, value: count ? sum / count : null };
  });
}
