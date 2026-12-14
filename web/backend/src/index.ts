import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { except } from "hono/combine";
import app, { type Bindings } from "./app.ts";
import { createDb } from "./db.ts";
import { createReadingsRepository } from "./repository.ts";
import { createReadingsService } from "./service.ts";

const staticDir = process.env.STATIC_DIR ?? fileURLToPath(new URL("./public", import.meta.url));
if (existsSync(staticDir)) {
  app.use(except("/api/*", serveStatic({ root: staticDir })));
}

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new RangeError(`Invalid PORT: ${process.env.PORT}`);
}
const hostname = process.env.HOST ?? "127.0.0.1";
const db = createDb(process.env.DB_PATH ?? "./airmonitor.sqlite");
const repository = createReadingsRepository(db);
const bindings: Bindings = { readings: createReadingsService(repository) };

serve(
  {
    fetch: (request, env) => app.fetch(request, { ...env, ...bindings }),
    port,
    hostname,
    serverOptions: {
      headersTimeout: 10_000,
      requestTimeout: 15_000,
      maxHeaderSize: 8192,
    },
  },
  (info) => {
    console.log(`Listening on http://${info.address}:${info.port}`);
  },
);
