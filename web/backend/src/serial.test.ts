import { Readable } from "node:stream";
import { expect, it, vi } from "vitest";
import { createDb } from "./db.ts";
import { createReadingsRepository } from "./repository.ts";
import { collect, parseReading } from "./serial.ts";

it.each([
  "",
  "I (123) sensor_task: started",
  "SCD41,620,23.45,48.30",
  "620,,48.30",
  "620,23.45,48.30,",
  "620,NaN,48.30",
  "620,23.45,48.30 ppm",
  "65536,23.45,48.30",
  "620,-45.01,48.30",
  "620,130.01,48.30",
  "620,23.45,100.01",
])("rejects %j as invalid", (line) => {
  expect(parseReading(line)).toBe("invalid");
});

it("skips invalid lines, keeps the first reading per second and waits for LF", async ({
  onTestFinished,
}) => {
  const db = createDb(":memory:");
  onTestFinished(() => db.$client.close());
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  onTestFinished(() => warn.mockRestore());
  const now = vi.spyOn(Date, "now").mockReturnValue(100_999);
  onTestFinished(() => now.mockRestore());

  await collect(db, Readable.from(["boot\n620,23.", "45,48.30\r", "\n700,24.00,49.00\n"]));
  now.mockReturnValue(400_000);
  await collect(
    db,
    Readable.from(["x".repeat(256) + "900,21.00,45.00\n", "630,-2.10,100.00\n", "640,21.30,50.00"]),
  );

  expect(warn.mock.calls).toEqual([["invalid"], ["duplicate", 100], ["invalid"]]);
  expect(createReadingsRepository(db).findByRange(0, 401)).toEqual([
    { measuredAt: 100, co2: 620, temperature: 23.45, humidity: 48.3 },
    { measuredAt: 400, co2: 630, temperature: -2.1, humidity: 100 },
  ]);
});
