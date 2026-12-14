import { vValidator } from "@hono/valibot-validator";
import { type Context, Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { csrf } from "hono/csrf";
import { methodNotAllowed } from "hono/method-not-allowed";
import { secureHeaders } from "hono/secure-headers";
import { timeout } from "hono/timeout";
import * as v from "valibot";
import type { ReadingsRepository } from "./repository.ts";

export type Bindings = { readings: ReadingsRepository };

const unixSeconds = v.pipe(v.string(), v.digits(), v.toNumber(), v.safeInteger());
const rangeQuery = v.pipe(
  v.object({ from: unixSeconds, to: unixSeconds }),
  v.check(({ from, to }) => from < to),
);

const app = new Hono<{ Bindings: Bindings }>();

app.use(
  "*",
  secureHeaders({
    xFrameOptions: "DENY",
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", "data:"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
  }),
);
const requestGuards = [bodyLimit({ maxSize: 16 * 1024 }), csrf()] as const;
const getOnly = (c: Context) => c.body(null, 405, { Allow: "GET" });
app.use("/api/*", methodNotAllowed({ app, onMethodNotAllowed: getOnly }));
app.get(
  "/api/*",
  // Hono dispatches HEAD to GET handlers, so reject it before querying the repository.
  (c, next) => (c.req.method === "HEAD" ? getOnly(c) : next()),
  ...requestGuards,
  timeout(5000),
);

const routes = app
  .basePath("/api")
  .get("/health", (c) => c.json({ status: "ok" }))
  .get("/readings/latest", (c) => c.json(c.env.readings.findLatest() ?? null))
  .get(
    "/readings",
    vValidator("query", rangeQuery, (result, c) => {
      if (!result.success) {
        return c.json({ error: "Expected from and to in Unix seconds with from < to" }, 400);
      }
    }),
    (c) => {
      const { from, to } = c.req.valid("query");
      return c.json(c.env.readings.findByRange(from, to));
    },
  );

// Let methodNotAllowed handle unmatched methods before the static file middleware.
app.use("/api/*", async (c) => c.notFound());
app.use("*", ...requestGuards);

export type AppType = typeof routes;
export default app;
