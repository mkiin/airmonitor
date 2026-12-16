import { afterEach, expect, it, vi } from "vitest";
import { getLatestReading, getPreviousReading, getReadings } from "./actions.ts";

afterEach(() => vi.unstubAllGlobals());

it("passes time bounds and the abort signal to the RPC client", async () => {
  const latestReading = { measuredAt: 123456, co2: 600, temperature: 22.5, humidity: 50 };
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json(latestReading))
    .mockResolvedValueOnce(Response.json([latestReading]));
  vi.stubGlobal("fetch", fetch);
  const signal = new AbortController().signal;
  expect(await getLatestReading()).toEqual(latestReading);
  expect(await getReadings({ from: 101857, to: 123457 }, signal)).toEqual([latestReading]);
  expect(fetch).toHaveBeenNthCalledWith(
    2,
    "/api/readings?from=101857&to=123457",
    expect.objectContaining({ signal }),
  );
});

it("handles an empty database without requesting history", async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json({}, { status: 404 }));
  vi.stubGlobal("fetch", fetch);
  expect(await getLatestReading()).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("does not request an empty time interval before the first measurement", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  expect(await getReadings({ from: 0, to: 0 })).toEqual([]);
  expect(fetch).not.toHaveBeenCalled();
});

it("keeps unavailable readings distinct from an empty database", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({}, { status: 500 })));
  const { signal } = new AbortController();
  await expect(getLatestReading()).rejects.toThrow();
  await expect(getReadings({ from: 1, to: 2 }, signal)).rejects.toThrow();
});

it("requests only the hour-ago tolerance window and takes the later reading on a tie", async () => {
  const first = { measuredAt: 256, co2: 600, temperature: 22.5, humidity: 50 };
  const last = { ...first, measuredAt: 556, co2: 650 };
  const fetch = vi.fn().mockResolvedValue(Response.json([first, last]));
  vi.stubGlobal("fetch", fetch);

  expect(await getPreviousReading(4006)).toEqual(last);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledWith("/api/readings?from=256&to=557", expect.anything());
});

it("returns no comparison when the hour-ago window is empty", async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json([]));
  vi.stubGlobal("fetch", fetch);
  expect(await getPreviousReading(3600)).toBeNull();
  expect(fetch).toHaveBeenCalledWith("/api/readings?from=0&to=151", expect.anything());
});

it("skips the comparison request when its entire window predates Unix time", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  expect(await getPreviousReading(0)).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
});
