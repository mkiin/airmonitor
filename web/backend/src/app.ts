import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import { timeout } from "hono/timeout";
import { findByRange, findLatest } from "./repository.ts";

function parseTimestamp(value: string | undefined) {
  if (!value || !/^\d+$/.test(value)) return undefined;
  const seconds = Number(value);
  return Number.isSafeInteger(seconds) ? seconds : undefined;
}

const app = new Hono();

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
  if (c.req.method !== "GET") {
    return c.body(null, 405, { Allow: "GET" });
  }
  await next();
});
app.use("*", bodyLimit({ maxSize: 16 * 1024 }));
app.use("*", csrf());
// shortcut: 5s timeout applies to all /api routes, exclude SSE stream routes if added later
app.use("/api/*", timeout(5000));

const routes = app
  .basePath("/api")
  .get("/health", (c) => c.json({ status: "ok" }))
  .get("/readings/latest", (c) => c.json(findLatest() ?? null))
  .get("/readings", (c) => {
    const from = parseTimestamp(c.req.query("from"));
    const to = parseTimestamp(c.req.query("to"));
    if (from === undefined || to === undefined || from >= to) {
      return c.json({ error: "Expected from and to in Unix seconds with from < to" }, 400);
    }
    return c.json(findByRange(from, to));
  });

export type AppType = typeof routes;
export default app;
