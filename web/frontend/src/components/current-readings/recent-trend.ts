import type { Reading } from "#frontend/client.ts";

const hour = 3600;
const tolerance = 150;

export function trendWindow(measuredAt: number) {
  // The current reading is already available from /latest.
  return { from: Math.max(0, measuredAt - hour - tolerance), to: measuredAt };
}

export function recentTrend(readings: Reading[], latestReading: Reading) {
  const start = latestReading.measuredAt - hour;
  // Allow for clock jitter, but do not treat a short recording as a full hour.
  const previousReading = readings.findLast((reading) => reading.measuredAt <= start + tolerance);
  return {
    recentReadings: [...readings.filter((reading) => reading.measuredAt >= start), latestReading],
    previousReading:
      previousReading && previousReading.measuredAt >= start - tolerance
        ? previousReading
        : undefined,
  };
}
