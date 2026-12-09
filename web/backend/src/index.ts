import { serve } from "@hono/node-server";
import app from "./app.ts";

const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new RangeError(`Invalid PORT: ${String(process.env.PORT)}`);
}
const hostname = process.env.HOST ?? "127.0.0.1";

serve(
  {
    fetch: app.fetch,
    port,
    hostname,
    serverOptions: {
      headersTimeout: 10_000,
      requestTimeout: 15_000,
      keepAliveTimeout: 5_000,
      maxHeaderSize: 8192,
    },
  },
  (info) => {
    console.log(`Listening on http://${info.address}:${info.port}`);
  },
);
