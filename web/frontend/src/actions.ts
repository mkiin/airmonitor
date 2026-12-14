import { client } from "@/client.ts";

export async function getLatestReading(signal: AbortSignal) {
  const response = await client.api.readings.latest.$get({}, { init: { signal } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Could not load the latest reading.");
  return response.json();
}

export async function getReadings({ from, to }: { from: number; to: number }, signal: AbortSignal) {
  if (from === to) return [];
  const response = await client.api.readings.$get(
    { query: { from: String(from), to: String(to) } },
    { init: { signal } },
  );
  if (!response.ok) throw new Error("Could not load reading history.");
  return response.json();
}
