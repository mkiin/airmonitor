export const metrics = ["co2", "temperature", "humidity"] as const;
export type Metric = (typeof metrics)[number];
export const labels = { co2: "CO₂", temperature: "Temperature", humidity: "Humidity" };
export const units = { co2: "ppm", temperature: "°C", humidity: "%" };

export const ranges = ["6h", "24h", "7d", "30d"] as const;
export type Range = (typeof ranges)[number];
const minute = 60;
const hour = 60 * minute;
const day = 24 * hour;

export const rangeConfigs = {
  "6h": { duration: 6 * hour, bucket: 0, label: "" },
  "24h": { duration: day, bucket: 10 * minute, label: "10 min average" },
  "7d": { duration: 7 * day, bucket: hour, label: "Hourly average" },
  "30d": { duration: 30 * day, bucket: 6 * hour, label: "6h average" },
};

export function historyWindow(measuredAt: number, range: Range) {
  // The API uses [from, to). Include the last measurement exactly once.
  const to = measuredAt + 1;
  return { from: Math.max(0, to - rangeConfigs[range].duration), to };
}

export function formatValue(value: number, metric: Metric) {
  const digits = metric === "co2" ? 0 : 1;
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

export function formatDate(seconds: number) {
  return date.format(seconds * 1000);
}

export function formatTime(seconds: number) {
  return time.format(seconds * 1000);
}

export function timestamp(seconds: number) {
  return `${formatDate(seconds)}, ${formatTime(seconds)}`;
}

export function formatChange(delta: number, metric: Metric) {
  const amount = formatValue(Math.abs(delta), metric);
  const sign = Number.parseFloat(amount) === 0 ? "" : delta > 0 ? "+" : "−";
  return `${sign}${amount} ${metric === "humidity" ? "pp" : units[metric]}`;
}
