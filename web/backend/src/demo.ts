import { createDb, readings } from "../../shared/db.ts";

const interval = 5 * 60;
const day = 24 * 60 * 60;

function demoReadings(end: number) {
  return Array.from({ length: (30 * day) / interval }, (_, i) => {
    const measuredAt = end - i * interval;
    const time = (2 * Math.PI * measuredAt) / day;
    const daily = Math.sin(time);
    const weekly = Math.sin(time / 7);
    const ventilation = Math.sin(time * 8) + 0.3 * Math.sin(time * 31);
    return {
      measuredAt,
      co2: Math.round(780 + 190 * daily + 80 * weekly + 90 * ventilation),
      temperature: 23 + 2 * daily + weekly + 0.2 * ventilation,
      humidity: 48 - 5 * daily + 3 * weekly + ventilation,
    };
  });
}

function seedDemo() {
  const db = createDb("./demo.sqlite");
  const rows = demoReadings(Math.floor(Date.now() / 1000));
  try {
    db.transaction((tx) => {
      tx.delete(readings).run();
      // Keep each insert below SQLite's parameter limit.
      for (let i = 0; i < rows.length; i += 500) {
        tx.insert(readings)
          .values(rows.slice(i, i + 500))
          .run();
      }
    });
  } finally {
    db.$client.close();
  }
}

seedDemo();
