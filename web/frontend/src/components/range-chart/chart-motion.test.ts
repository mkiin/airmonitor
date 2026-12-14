import type { AnimationItem, AreaPointItem } from "@solidports/recharts";
import { expect, it } from "vitest";
import { interpolateArea } from "./chart-motion.ts";

it("keeps every peak at the start of a transition to a shorter series", () => {
  const start = [
    { x: 0, y: 0 },
    { x: 1, y: 10 },
    { x: 2, y: 0 },
  ] as const;
  const end = [
    { x: 0, y: 2 },
    { x: 2, y: 4 },
  ] as const;
  const items: AnimationItem<AreaPointItem>[] = [
    { status: "removed", prev: start[2] },
    { status: "matched", prev: start[0], next: end[0] },
    { status: "matched", prev: start[1], next: end[1] },
  ];
  expect(interpolateArea(items, 0, "horizontal")).toEqual(start);
  const frame = interpolateArea(items, 0.5, "horizontal");
  expect(frame[(frame.length - 1) / 4]?.y).toBeCloseTo(4.6875);
  expect([frame[0], frame[(frame.length - 1) / 2], frame.at(-1)]).toEqual([
    { x: 0, y: 1 },
    { x: 1, y: 6.5 },
    { x: 2, y: 2 },
  ]);
  expect(interpolateArea(items, 1, "horizontal")).toEqual(end);
});

it("does not interpolate missing readings as zero", () => {
  const items: AnimationItem<AreaPointItem>[] = [
    { status: "matched", prev: { x: 0, y: null }, next: { x: 0, y: 1 } },
    { status: "matched", prev: { x: 2, y: 1 }, next: { x: 1, y: 2 } },
    { status: "added", next: { x: 2, y: 3 } },
  ];
  const frame = interpolateArea(items, 0.5, "horizontal");
  expect(frame[0]?.y).toBeNull();
  expect(frame[(frame.length - 1) / 2]?.y).toBeNull();
  expect(frame.at(-1)?.y).toBe(2);
});
