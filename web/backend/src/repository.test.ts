import { describe, expect, it } from "vitest";
import { createDb, readings } from "./db.ts";
import { createReadingsRepository } from "./repository.ts";

describe("Readings repository", () => {
  it("reads only from the database passed to each repository", ({ onTestFinished }) => {
    const firstDb = createDb(":memory:");
    onTestFinished(() => firstDb.$client.close());
    const secondDb = createDb(":memory:");
    onTestFinished(() => secondDb.$client.close());
    const first = createReadingsRepository(firstDb);
    const second = createReadingsRepository(secondDb);

    const row = { measuredAt: 300, co2: 620, temperature: 23.45, humidity: 48.3 };
    firstDb.insert(readings).values(row).run();
    expect(first.findLatest()).toEqual(row);
    expect(second.findLatest()).toBeUndefined();
    expect(second.findByRange(0, 600)).toEqual([]);
  });

  it("reads the latest row and orders the half-open range by time", ({ onTestFinished }) => {
    const db = createDb(":memory:");
    onTestFinished(() => db.$client.close());
    const repository = createReadingsRepository(db);
    expect(repository.findLatest()).toBeUndefined();
    expect(repository.findByRange(0, 600)).toEqual([]);

    const first = { measuredAt: 0, co2: 620, temperature: 23.45, humidity: 48.3 };
    const second = { ...first, measuredAt: 300, co2: 640 };
    const third = { ...first, measuredAt: 600, co2: 660 };
    db.insert(readings).values([third, second, first]).run();

    expect(repository.findLatest()).toEqual(third);
    expect(repository.findByRange(0, 600)).toEqual([first, second]);
    expect(repository.findByRange(300, 600)).toEqual([second]);
  });
});
