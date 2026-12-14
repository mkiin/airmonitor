import { afterEach, expect, it, vi } from "vitest";
import { getLatestReading, getReadings } from "./actions.ts";

afterEach(() => vi.unstubAllGlobals());

it("passes time bounds and the abort signal to the RPC client", async () => {
  const latest = { measuredAt: 123456, co2: 600, temperature: 22.5, humidity: 50 };
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json(latest))
    .mockResolvedValueOnce(Response.json([latest]));
  vi.stubGlobal("fetch", fetch);
  const signal = new AbortController().signal;
  expect(await getLatestReading(signal)).toEqual(latest);
  expect(await getReadings({ from: 101857, to: 123457 }, signal)).toEqual([latest]);
  expect(fetch).toHaveBeenNthCalledWith(
    2,
    "/api/readings?from=101857&to=123457",
    expect.objectContaining({ signal }),
  );
});

it("handles an empty database without requesting history", async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({}, { status: 404 }));
  vi.stubGlobal("fetch", fetch);
  expect(await getLatestReading(new AbortController().signal)).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("does not request an empty time interval before the first measurement", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  expect(await getReadings({ from: 0, to: 0 }, new AbortController().signal)).toEqual([]);
  expect(fetch).not.toHaveBeenCalled();
});

it("keeps unavailable readings distinct from an empty database", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({}, { status: 500 })));
  const { signal } = new AbortController();
  await expect(getLatestReading(signal)).rejects.toThrow();
  await expect(getReadings({ from: 1, to: 2 }, signal)).rejects.toThrow();
});
