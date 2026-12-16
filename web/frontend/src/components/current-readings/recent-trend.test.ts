import { expect, it } from "vitest";
import { recentTrend, trendWindow } from "./recent-trend.ts";

const createReading = (measuredAt: number) => ({
  measuredAt,
  co2: 600,
  temperature: 22.5,
  humidity: 50,
});

it("compares by measurement time and adds the latest reading once", () => {
  const earlierReading = createReading(400);
  const latestReading = createReading(4006);
  const recentReading = createReading(3706);
  expect(trendWindow(latestReading.measuredAt)).toEqual({ from: 256, to: 4006 });
  expect(recentTrend([earlierReading, recentReading], latestReading)).toEqual({
    previousReading: earlierReading,
    recentReadings: [recentReading, latestReading],
  });
  expect(
    recentTrend([createReading(255), recentReading], latestReading).previousReading,
  ).toBeUndefined();
  expect(recentTrend([], latestReading)).toEqual({
    previousReading: undefined,
    recentReadings: [latestReading],
  });
});
