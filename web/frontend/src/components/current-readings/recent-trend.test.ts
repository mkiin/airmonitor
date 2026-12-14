import { expect, it } from "vitest";
import { recentTrend, trendWindow } from "./recent-trend.ts";

const reading = (measuredAt: number) => ({ measuredAt, co2: 600, temperature: 22.5, humidity: 50 });

it("compares by measurement time and adds the latest reading once", () => {
  const earlier = reading(400);
  const current = reading(4006);
  const recent = reading(3706);
  expect(trendWindow(current.measuredAt)).toEqual({ from: 256, to: 4006 });
  expect(recentTrend([earlier, recent], current)).toEqual({
    previous: earlier,
    recent: [recent, current],
  });
  expect(recentTrend([reading(255), recent], current).previous).toBeUndefined();
  expect(recentTrend([], current)).toEqual({ previous: undefined, recent: [current] });
});
