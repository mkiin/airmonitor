import { expect, it } from "vitest";
import type { Reading } from "#frontend/client.ts";
import { buildChartData, calculateStatistics, historyWindow } from "./aggregate.ts";

const createReading = (measuredAt: number, co2 = 600): Reading => ({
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
] as const)("prepares %s from five-minute readings", (range, readingCount, pointCount) => {
  const readings = Array.from({ length: readingCount }, (_, i) =>
    createReading((i + 1) * 300, 500 + i),
  );
  const chartData = buildChartData(readings, range, "co2");
  const readingsPerPoint = readingCount / pointCount;
  expect(chartData).toHaveLength(pointCount);
  expect(chartData[0]).toEqual({
    time: readingsPerPoint * 300,
    value: 500 + (readingsPerPoint - 1) / 2,
  });
  expect(chartData.at(-1)).toEqual({
    time: readingCount * 300,
    value: 500 + readingCount - (readingsPerPoint + 1) / 2,
  });
});

it("omits both chart data and statistics for an empty range", () => {
  expect(buildChartData([], "24h", "co2")).toEqual([]);
  expect(calculateStatistics([], "co2")).toBeNull();
});

it("leaves gaps in the chart and calculates statistics from the original readings", () => {
  const readings = [createReading(3600, 450), createReading(8000, 600), createReading(10800, 1200)];
  expect(buildChartData(readings, "7d", "co2").slice(-3)).toEqual([
    { time: 3600, value: 450 },
    { time: 7200, value: null },
    { time: 10800, value: 900 },
  ]);
  expect(calculateStatistics(readings, "co2")).toEqual({ min: 450, avg: 750, max: 1200 });
});

it("includes the last reading and excludes the preceding range boundary", () => {
  expect(historyWindow(123456, "6h")).toEqual({ from: 101857, to: 123457 });
  expect(historyWindow(0, "30d")).toEqual({ from: 0, to: 1 });
});
