import type { Reading } from "./repository.ts";

const rows = [
  { measuredAt: 0, co2: 620, temperature: 23.45, humidity: 48.3 },
  { measuredAt: 300, co2: 640, temperature: 23.6, humidity: 48.1 },
  { measuredAt: 600, co2: 660, temperature: 23.7, humidity: 47.9 },
] as const satisfies readonly Reading[];

const [first, second, latest] = rows;

export const readingsFixture = {
  rows,
  latest,
  ranges: [
    { from: 0, to: 600, expected: [first, second] },
    { from: 300, to: 600, expected: [second] },
    { from: 600, to: 900, expected: [latest] },
    { from: 900, to: 1200, expected: [] },
  ],
  invalidQueries: [
    { query: "", message: 'Invalid key: Expected "from" but received undefined' },
    { query: "from=1", message: 'Invalid key: Expected "to" but received undefined' },
    { query: "from=&to=1", message: 'Invalid digits: Received ""' },
    { query: "from=-1&to=2", message: 'Invalid digits: Received "-1"' },
    { query: "from=1e2&to=200", message: 'Invalid digits: Received "1e2"' },
    { query: "from=0&from=1&to=2", message: "Invalid type: Expected string but received Array" },
    { query: "from=0.5&to=2", message: 'Invalid digits: Received "0.5"' },
    { query: "from=1&to=1", message: "from must be less than to" },
    { query: "from=2&to=1", message: "from must be less than to" },
    {
      query: "from=1&to=9007199254740992",
      message: "Invalid safe integer: Received 9007199254740992",
    },
  ],
} as const;

export const httpFixture = {
  apiPaths: ["/api", "/api/health", "/api/readings", "/api/readings/latest", "/api/unknown"],
  disallowedMethods: ["HEAD", "OPTIONS", "POST", "PUT", "PATCH", "DELETE", "QUERY"],
  origins: [
    { origin: "http://localhost:5173", site: "same-site" },
    { origin: "https://evil.example.com", site: "cross-site" },
    { origin: "null", site: "cross-site" },
  ],
  oversizedBody: "x".repeat(16 * 1024 + 1),
} as const;
