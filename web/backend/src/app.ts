import { vValidator } from "@hono/valibot-validator";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import { timeout } from "hono/timeout";
import * as v from "valibot";
import {
  errorBody,
  fail,
  failureResponse,
  type FailureResponse,
  InvalidInput,
  onError,
  ReadingNotFound,
  UnsupportedMethod,
} from "./errors.ts";
import type { ReadingsRepository } from "./repository.ts";

export type Bindings = { readings: ReadingsRepository };

const allowedMethods = ["GET"];

const UnixSecondsSchema = v.pipe(v.string(), v.digits(), v.toNumber(), v.safeInteger());
const GetReadingsQuerySchema = v.pipe(
  v.object({ from: UnixSecondsSchema, to: UnixSecondsSchema }),
  v.check(({ from, to }) => from < to, "from must be less than to"),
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
    c.header("Allow", allowedMethods.join(", "));
    return failureResponse(c, UnsupportedMethod);
  }
  await next();
});
app.use(bodyLimit({ maxSize: 16 * 1024 }));
app.use(csrf());
app.use("/api/*", timeout(5000));

const routes = app
  .basePath("/api")
  .get("/health", (c) => c.json({ status: "ok" }, 200))
  .get("/readings/latest", (c) => {
    const reading = c.env.readings.findLatest();
    if (reading === undefined) {
      return failureResponse(c, ReadingNotFound);
    }
    return c.json(reading, 200);
  })
  .get(
    "/readings",
    vValidator(
      "query",
      GetReadingsQuerySchema,
      (result): void | FailureResponse<typeof InvalidInput> => {
        if (!result.success) {
          throw fail(InvalidInput, result.issues[0]?.message);
        }
      },
    ),
    (c) => {
      const { from, to } = c.req.valid("query");
      return c.json(c.env.readings.findByRange(from, to), 200);
    },
  );

app.notFound((c) => c.json(errorBody("ROUTE_NOT_FOUND", "ルートが見つかりません"), 404));

app.onError(onError);

export type AppType = typeof routes;
export default app;
