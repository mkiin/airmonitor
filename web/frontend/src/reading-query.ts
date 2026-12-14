import { NotReadyError, onCleanup } from "solid-js";

export type Snapshot<T> = { value: T; stale: boolean };

export class ReadingLoadError extends Error {}

// Solid handles pending reads and superseded results. Only a failed refresh
// needs a policy of our own: keep the last successful measurements visible.
export function keepLastReading<T>(load: (signal: AbortSignal) => Promise<T>) {
  return async (previous?: Snapshot<T>): Promise<Snapshot<T>> => {
    const controller = new AbortController();
    onCleanup(() => controller.abort());
    try {
      return { value: await load(controller.signal), stale: false };
    } catch (error) {
      if (controller.signal.aborted || error instanceof NotReadyError) throw error;
      if (previous?.value == null) {
        throw new ReadingLoadError("Unable to load readings.", { cause: error });
      }
      return { value: previous.value, stale: true };
    }
  };
}
