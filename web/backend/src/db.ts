import { drizzle } from "drizzle-orm/node-sqlite";
import { integer, real, sqliteTable } from "drizzle-orm/sqlite-core";

export const readings = sqliteTable("readings", {
  measuredAt: integer("measured_at").primaryKey(),
  co2: integer("co2").notNull(),
  temperature: real("temperature").notNull(),
  humidity: real("humidity").notNull(),
});

export const db = drizzle(process.env.DB_PATH ?? "./airmonitor.sqlite");

db.$client.exec(`
  CREATE TABLE IF NOT EXISTS readings (
    measured_at INTEGER PRIMARY KEY,
    co2 INTEGER NOT NULL,
    temperature REAL NOT NULL,
    humidity REAL NOT NULL
  ) STRICT
`);
