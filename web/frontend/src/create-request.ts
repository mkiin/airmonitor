import { createEffect, createSignal } from "solid-js";

// Keep the last successful result visible while a new request is pending.
export function createRequest<K, T>(
  key: () => K,
  load: (key: K, signal: AbortSignal) => Promise<T>,
) {
  const [data, setData] = createSignal<T>();
  const [failed, setFailed] = createSignal(false);
  const [revision, setRevision] = createSignal(0);
  const reload = () => setRevision((value) => value + 1);

  createEffect(
    () => ({ key: key(), revision: revision() }),
    ({ key }) => {
      const controller = new AbortController();
      const { signal } = controller;
      setFailed(false);
      load(key, signal).then(
        (result) => {
          if (!signal.aborted) setData(() => result);
        },
        () => {
          if (!signal.aborted) setFailed(true);
        },
      );
      return () => controller.abort();
    },
  );

  return { data, failed, reload };
}
