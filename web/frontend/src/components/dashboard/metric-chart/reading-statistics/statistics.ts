import type { Reading } from "#frontend/client.ts";
import type { Metric } from "#frontend/metrics.ts";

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
