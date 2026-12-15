import type { Reading } from "#frontend/client.ts";

const hour = 3600;
const tolerance = 150;

export function trendWindow(measuredAt: number) {
  // The current reading is already available from /latest.
  return { from: Math.max(0, measuredAt - hour - tolerance), to: measuredAt };
}

export function recentTrend(rows: Reading[], latest: Reading) {
  const start = latest.measuredAt - hour;
  // Allow for clock jitter, but do not treat a short recording as a full hour.
  const previous = rows.findLast((row) => row.measuredAt <= start + tolerance);
  return {
    recent: [...rows.filter((row) => row.measuredAt >= start), latest],
    previous: previous && previous.measuredAt >= start - tolerance ? previous : undefined,
  };
}
