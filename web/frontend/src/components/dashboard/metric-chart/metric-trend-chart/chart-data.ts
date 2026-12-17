import type { Reading } from "#frontend/client.ts";
import { rangeConfigs, type Metric, type Range } from "#frontend/metrics.ts";

// Anchor time windows to the latest reading, even when there are gaps.
export function buildChartData(readings: Reading[], range: Range, metric: Metric) {
  const end = readings.at(-1)?.measuredAt;
  if (end === undefined) return [];
  const { duration, bucket } = rangeConfigs[range];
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

export function buildTicks(range: Range, end: number) {
  const steps = range === "7d" ? 7 : 6;
  const step = rangeConfigs[range].duration / steps;
  return Array.from({ length: steps + 1 }, (_, i) => end - (steps - i) * step);
}
