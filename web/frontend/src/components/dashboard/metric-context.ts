import { createContext, type Signal } from "solid-js";
import type { Metric } from "#frontend/metrics.ts";

export const MetricContext = createContext<Signal<Metric>>();
