import { createRoot } from "solid-js";
import { expect, it } from "vitest";
import { keepLastReading, ReadingLoadError } from "./reading-query.ts";

it("sends a first failure to Errored and keeps a successful reading on refresh failure", async () => {
  const error = new Error("offline");
  const fail = keepLastReading<number | null>(() => Promise.reject(error));
  const success = keepLastReading(() => Promise.resolve(710));
  const { first, empty, update, recovery, dispose } = createRoot((dispose) => ({
    first: fail(),
    empty: fail({ value: null, stale: false }),
    update: fail({ value: 620, stale: false }),
    recovery: success({ value: 620, stale: true }),
    dispose,
  }));
  try {
    await expect(first).rejects.toBeInstanceOf(ReadingLoadError);
    await expect(empty).rejects.toMatchObject({ cause: error });
    const stale = await update;
    expect(stale).toEqual({ value: 620, stale: true });
    await expect(recovery).resolves.toEqual({ value: 710, stale: false });
  } finally {
    dispose();
  }
});

it("aborts the request on disposal without treating the cancellation as stale data", async () => {
  const load = keepLastReading<number>(
    (signal) =>
      new Promise((_, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      }),
  );
  const { pending, dispose } = createRoot((dispose) => ({
    pending: load({ value: 620, stale: false }),
    dispose,
  }));
  dispose();
  await expect(pending).rejects.toMatchObject({ name: "AbortError" });
});
