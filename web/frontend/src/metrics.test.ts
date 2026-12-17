import { expect, it } from "vitest";
import { formatChange, historyWindow } from "./metrics.ts";

it("includes the last reading and excludes the preceding range boundary", () => {
  expect(historyWindow(123456, "6h")).toEqual({ from: 101857, to: 123457 });
  expect(historyWindow(0, "30d")).toEqual({ from: 0, to: 1 });
});

it("formats hourly changes in the metric's units and humidity in percentage points", () => {
  expect(formatChange(20, "co2")).toBe("+20 ppm");
  expect(formatChange(-0.5, "temperature")).toBe("−0.5 °C");
  expect(formatChange(2.3, "humidity")).toBe("+2.3 pp");
  expect(formatChange(-0.01, "temperature")).toBe("0.0 °C");
});
