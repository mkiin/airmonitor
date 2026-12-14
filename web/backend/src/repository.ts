import { and, desc, gte, lt } from "drizzle-orm";
import { db, readings } from "./db.ts";

export function findLatest() {
  return db.select().from(readings).orderBy(desc(readings.measuredAt)).limit(1).get();
}

export function findByRange(from: number, to: number) {
  return db
    .select()
    .from(readings)
    .where(and(gte(readings.measuredAt, from), lt(readings.measuredAt, to)))
    .orderBy(readings.measuredAt)
    .all();
}
