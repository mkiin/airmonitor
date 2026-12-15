import { expect, it } from "vitest";
import type { Reading } from "#frontend/client.ts";
import { chartPoints, historyWindow, statistics } from "./aggregate.ts";
const reading = (measuredAt: number, co2 = 600): Reading => ({
  measuredAt,
  co2,
  temperature: 22.5,
  humidity: 50,
});

it.each([
  ["6h", 72, 72],
  ["24h", 288, 144],
  ["7d", 2016, 168],
  ["30d", 8640, 120],
] as const)("prepares %s from five-minute readings", (range, samples, count) => {
  const rows = Array.from({ length: samples }, (_, i) => reading((i + 1) * 300, 500 + i));
  const points = chartPoints(rows, range, "co2");
  const size = samples / count;
  expect(points).toHaveLength(count);
  expect(points[0]).toEqual({ time: size * 300, value: 500 + (size - 1) / 2 });
  expect(points.at(-1)).toEqual({ time: samples * 300, value: 500 + samples - (size + 1) / 2 });
});

it("omits both the graph and the summary for an empty range", () => {
  expect(chartPoints([], "24h", "co2")).toEqual([]);
  expect(statistics([], "co2")).toBeNull();
});

it("leaves gaps empty and keeps raw peaks and the sample-weighted mean in the summary", () => {
  const rows = [reading(3600, 450), reading(8000, 600), reading(10800, 1200)];
  expect(chartPoints(rows, "7d", "co2").slice(-3)).toEqual([
    { time: 3600, value: 450 },
    { time: 7200, value: null },
    { time: 10800, value: 900 },
  ]);
  expect(statistics(rows, "co2")).toEqual({ min: 450, avg: 750, max: 1200 });
});

it("includes the last reading and excludes the preceding range boundary", () => {
  expect(historyWindow(123456, "6h")).toEqual({ from: 101857, to: 123457 });
  expect(historyWindow(0, "30d")).toEqual({ from: 0, to: 1 });
});
