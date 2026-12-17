import { client } from "#frontend/client.ts";

export async function getLatestReading() {
  const response = await client.api.readings.latest.$get();
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Could not load the latest reading.");
  return response.json();
}

export async function getReadings(
  { from, to }: { from: number; to: number },
  signal?: AbortSignal,
) {
  if (from === to) return [];
  const response = await client.api.readings.$get(
    { query: { from: String(from), to: String(to) } },
    { init: { signal } },
  );
  if (!response.ok) throw new Error("Could not load reading history.");
  return response.json();
}

export async function getPreviousReading(measuredAt: number) {
  const hourAgo = measuredAt - 3600;
  const tolerance = 150;
  // The API excludes "to". Include both ends of the clock jitter window.
  const readings = await getReadings({
    from: Math.max(0, hourAgo - tolerance),
    to: Math.max(0, hourAgo + tolerance + 1),
  });
  return readings.at(-1) ?? null;
}
