import { describe, expect, it } from "vitest";
import { createDb, readings } from "../../shared/db.ts";
import { readingsFixture } from "./fixtures.ts";
import { createReadingsRepository } from "./repository.ts";

describe("Readings repository", () => {
  it("reads only from the database passed to each repository", ({ onTestFinished }) => {
    const firstDb = createDb(":memory:");
    onTestFinished(() => firstDb.$client.close());
    const secondDb = createDb(":memory:");
    onTestFinished(() => secondDb.$client.close());
    const first = createReadingsRepository(firstDb);
    const second = createReadingsRepository(secondDb);

    firstDb.insert(readings).values(readingsFixture.rows.toReversed()).run();
    expect(first.findLatest()).toEqual(readingsFixture.latest);
    expect(second.findLatest()).toBeUndefined();
    for (const { from, to } of readingsFixture.ranges) {
      expect(second.findByRange(from, to)).toEqual([]);
    }
  });

  it.for(readingsFixture.ranges)(
    "returns readings in [$from, $to) in chronological order",
    ({ from, to, expected }, { onTestFinished }) => {
      const db = createDb(":memory:");
      onTestFinished(() => db.$client.close());
      const repository = createReadingsRepository(db);
      db.insert(readings).values(readingsFixture.rows.toReversed()).run();
      expect(repository.findByRange(from, to)).toEqual(expected);
    },
  );
});
