import { vValidator } from "@hono/valibot-validator";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { csrf } from "hono/csrf";
import { methodNotAllowed } from "hono/method-not-allowed";
import { secureHeaders } from "hono/secure-headers";
import { timeout } from "hono/timeout";
import * as v from "valibot";
import type { ReadingsRepository } from "./repository.ts";

export type Bindings = { readings: ReadingsRepository };

const allowedMethods = ["GET"];

const UnixSecondsSchema = v.pipe(v.string(), v.digits(), v.toNumber(), v.safeInteger());
const GetReadingsQuerySchema = v.pipe(
  v.object({ from: UnixSecondsSchema, to: UnixSecondsSchema }),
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

app.use("/api/*", async (c, next) => {
  if (!allowedMethods.includes(c.req.method)) {
    return c.body(null, 405, { Allow: allowedMethods.join(", ") });
  }
  await next();
});
app.use(bodyLimit({ maxSize: 16 * 1024 }));
app.use(csrf());
app.use("/api/*", methodNotAllowed({ app }));
app.use("/api/*", timeout(5000));

const routes = app
  .basePath("/api")
  .get("/health", (c) => c.json({ status: "ok" }))
  .get("/readings/latest", (c) => c.json(c.env.readings.findLatest() ?? null))
  .get(
    "/readings",
    vValidator("query", GetReadingsQuerySchema, (result, c) => {
      if (!result.success) {
        return c.json({ error: "Expected from and to in Unix seconds with from < to" }, 400);
      }
    }),
    (c) => {
      const { from, to } = c.req.valid("query");
      return c.json(c.env.readings.findByRange(from, to));
    },
  );

export type AppType = typeof routes;
export default app;
