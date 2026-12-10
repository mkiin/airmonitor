import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import { timeout } from "hono/timeout";

const app = new Hono();

app.use(
  "*",
  secureHeaders({
    xFrameOptions: "DENY",
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
  }),
);
app.use("*", bodyLimit({ maxSize: 16 * 1024 }));
app.use("*", csrf());
// shortcut: 5s timeout applies to all /api routes, exclude SSE stream routes if added later
app.use("/api/*", timeout(5000));

const routes = app.basePath("/api").get("/health", (c) => {
  return c.json({ status: "ok" });
});

export type AppType = typeof routes;
export default app;
