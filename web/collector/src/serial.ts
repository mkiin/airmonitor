import { type Db, readings } from "../../shared/db.ts";

// sensor_task.c prints CO₂, temperature and humidity, in that order.
export function parseReading(line: string) {
  const match = /^(\d{1,5}),(-?\d{1,3}\.\d{2}),(\d{1,3}\.\d{2})\r?$/.exec(line);
  if (!match) return "invalid";

  const co2 = Number(match[1]);
  const temperature = Number(match[2]);
  const humidity = Number(match[3]);
  if (co2 > 65535 || temperature < -45 || temperature > 130 || humidity > 100) return "invalid";
  return { co2, temperature, humidity };
}

export async function collect(db: Db, input: AsyncIterable<string>) {
  let line = "";
  for await (const chunk of input) {
    for (const char of chunk) {
      if (char !== "\n") {
        // Bound unterminated logs. A 64-byte prefix cannot match the CSV format.
        if (line.length < 64) line += char;
        continue;
      }

      const reading = parseReading(line);
      line = "";
      if (reading === "invalid") {
        console.warn("invalid");
        continue;
      }

      const measuredAt = Math.floor(Date.now() / 1000);
      const result = db
        .insert(readings)
        .values({ measuredAt, ...reading })
        .onConflictDoNothing({ target: readings.measuredAt })
        .run();
      if (result.changes === 0) console.warn("duplicate", measuredAt);
    }
  }
}
