import { drizzle } from "drizzle-orm/node-sqlite";
import { integer, real, sqliteTable } from "drizzle-orm/sqlite-core";

export const readings = sqliteTable("readings", {
  measuredAt: integer("measured_at").primaryKey(),
  co2: integer("co2").notNull(),
  temperature: real("temperature").notNull(),
  humidity: real("humidity").notNull(),
});

export type Db = ReturnType<typeof createDb>;

export function createDb(path: string) {
  const db = drizzle(path);
  db.$client.exec(`
    CREATE TABLE IF NOT EXISTS readings (
      measured_at INTEGER PRIMARY KEY,
      co2 INTEGER NOT NULL,
      temperature REAL NOT NULL,
      humidity REAL NOT NULL
    ) STRICT
  `);
  return db;
}
