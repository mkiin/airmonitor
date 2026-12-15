import { isAbsolute } from "node:path";
import { createDb } from "../../shared/db.ts";
import { collect } from "./serial.ts";

const path = process.env.DB_PATH;
if (!path || !isAbsolute(path)) throw new Error("DB_PATH must be an absolute path");

const db = createDb(path);
try {
  db.$client.exec("PRAGMA busy_timeout = 1000");
  await collect(db, process.stdin.setEncoding("latin1"));
  if (process.env.SERIAL_DEVICE) throw new Error("Serial device disconnected");
} finally {
  db.$client.close();
}
