import { and, desc, gte, lt } from "drizzle-orm";
import { type Db, readings } from "../../shared/db.ts";

export type Reading = typeof readings.$inferSelect;

export type ReadingsRepository = {
  findLatest(): Reading | undefined;
  findByRange(from: number, to: number): Reading[];
};

export function createReadingsRepository(db: Db): ReadingsRepository {
  return {
    findLatest() {
      return db.select().from(readings).orderBy(desc(readings.measuredAt)).limit(1).get();
    },
    findByRange(from, to) {
      return db
        .select()
        .from(readings)
        .where(and(gte(readings.measuredAt, from), lt(readings.measuredAt, to)))
        .orderBy(readings.measuredAt)
        .all();
    },
  };
}
