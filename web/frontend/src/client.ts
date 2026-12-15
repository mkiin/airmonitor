import { hc, type InferResponseType } from "hono/client";
import type { AppType } from "#backend/app.ts";

export const client = hc<AppType>("/");
export type Reading = InferResponseType<typeof client.api.readings.latest.$get, 200>;
