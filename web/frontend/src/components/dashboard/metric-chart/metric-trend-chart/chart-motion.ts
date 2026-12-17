import type { AnimationInterpolateFn, AreaPointItem, AreaProps } from "@solidports/recharts";

const morphSegments = 512;

function checkedAt<T>(values: ArrayLike<T>, index: number): T {
  const value = values[index];
  if (value === undefined) throw new RangeError(`Missing chart value at index ${index}`);
  return value;
}

function mix(a: number | null, b: number | null, t: number) {
  return a === null || b === null ? null : a + (b - a) * t;
}

// Match the chart's natural cubic curve. Linear resampling flattens peaks and
// makes them jump back into place when the final frame switches to real data.
function resample(points: AreaPointItem[], count: number) {
  if (points.length === count) return points;

  // Solve for the cubic coefficients of each continuous run, with zero
  // curvature at its ends. A missing value starts a new run.
  const weight = new Float64Array(points.length);
  const curve = new Float64Array(points.length);
  for (let i = 1; i < points.length - 1; i++) {
    const left = checkedAt(points, i - 1).y;
    const center = checkedAt(points, i).y;
    const right = checkedAt(points, i + 1).y;
    if (left === null || center === null || right === null) continue;
    const w = 1 / (4 - checkedAt(weight, i - 1));
    weight[i] = w;
    curve[i] = (left - 2 * center + right - checkedAt(curve, i - 1)) * w;
  }
  for (let i = points.length - 2; i > 0; i--) {
    curve[i] = checkedAt(curve, i) - checkedAt(weight, i) * checkedAt(curve, i + 1);
  }

  return Array.from({ length: count }, (_, index) => {
    const position = (index * (points.length - 1)) / (count - 1);
    const i = Math.floor(position);
    const left = checkedAt(points, i);
    if (position === i) return left;
    const right = checkedAt(points, i + 1);
    const t = position - i;
    const y = mix(left.y, right.y, t);
    const offset =
      t * (t - 1) * ((2 - t) * checkedAt(curve, i) + (1 + t) * checkedAt(curve, i + 1));
    return { x: mix(left.x, right.x, t), y: y === null ? null : y + offset };
  });
}

export const interpolateArea: AnimationInterpolateFn<AreaPointItem> = (items, t) => {
  if (!items) return [];
  const next = items.flatMap((item) => (item.status === "removed" ? [] : [item.next]));
  if (t === 1 || !next.length) return next;

  // Key matching puts removed points first. Restore their position along the time axis.
  const previous = items
    .flatMap((item) => (item.status === "added" ? [] : [item.prev]))
    .sort((a, b) => (a.x ?? 0) - (b.x ?? 0));
  if (!previous.length) return next;
  if (t === 0) return previous;
  // Only intermediate frames use a denser grid. Its size stays bounded
  // even if a new range is selected before this transition finishes.
  const count = previous.length === next.length ? next.length : morphSegments + 1;
  const start = resample(previous, count);
  const end = resample(next, count);
  return start.map((from, i) => {
    const to = checkedAt(end, i);
    return { x: mix(from.x, to.x, t), y: mix(from.y, to.y, t) };
  });
};

export function chartMorph() {
  const theme = getComputedStyle(document.documentElement);
  const duration = theme.getPropertyValue("--duration-chart-morph").trim();
  const easing = theme.getPropertyValue("--ease-chart-morph").trim();
  return {
    // The default "index" matcher discards old points as soon as the new series is shorter.
    animationMatchBy: (_point: AreaPointItem, index: number) => index,
    animationInterpolateFn: interpolateArea,
    animationDuration: Number.parseFloat(duration) * (duration.endsWith("ms") ? 1 : 1000),
    animationEasing: easing as AreaProps["animationEasing"],
    isAnimationActive: "auto" as const,
  };
}
