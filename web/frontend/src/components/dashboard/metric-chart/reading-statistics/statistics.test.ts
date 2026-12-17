import { expect, it } from "vitest";
import { calculateStatistics } from "./statistics.ts";

it("omits statistics for an empty range", () => {
  expect(calculateStatistics([], "co2")).toBeNull();
});

it("preserves peaks and weights each reading equally regardless of the chart interval", () => {
  const readings = [
    { measuredAt: 3600, co2: 450, temperature: 21, humidity: 42 },
    { measuredAt: 8000, co2: 600, temperature: 22, humidity: 45 },
    { measuredAt: 10800, co2: 1200, temperature: 23, humidity: 48 },
  ];
  expect(calculateStatistics(readings, "co2")).toEqual({ min: 450, avg: 750, max: 1200 });
  expect(calculateStatistics(readings, "humidity")).toEqual({ min: 42, avg: 45, max: 48 });
});
