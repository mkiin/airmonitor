import { beforeEach, describe, expect, it } from "vitest";
import app from "./app.ts";
import { db, readings } from "./db.ts";

describe("API security controls", () => {
  it("serves the health endpoint with strict CSP and framing headers", async () => {
    const res = await app.request("/api/health");
    expect(res.status).toBe(200);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("cross-origin-opener-policy")).toBe("same-origin");
    expect(res.headers.get("cross-origin-resource-policy")).toBe("same-origin");

    const csp = res.headers.get("content-security-policy") ?? "";
    expect(csp.split(/;\s*/)).toContain("default-src 'self'");
    expect(csp).not.toContain("script-src");
    expect(csp).not.toContain("style-src");
    expect(csp).not.toContain("connect-src");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain("unsafe-inline");
    expect(await res.json()).toEqual({ status: "ok" });
  });

  it("applies secureHeaders to non-API root paths as well", async () => {
    const res = await app.request("/");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
  });

  it("omits CORS permission for cross-origin reads", async () => {
    for (const origin of ["http://localhost:5173", "https://evil.example.com", "null"]) {
      const res = await app.request("/api/health", {
        headers: { Origin: origin },
      });
      expect(res.headers.get("access-control-allow-origin")).toBeNull();
    }
  });

  it.each(["HEAD", "OPTIONS", "POST", "PUT", "PATCH", "DELETE"])(
    "rejects %s under /api",
    async (method) => {
      for (const path of ["/api", "/api/health", "/api/readings", "/api/readings/latest"]) {
        const res = await app.request(path, { method });
        expect(res.status).toBe(405);
        expect(res.headers.get("allow")).toBe("GET");
      }
    },
  );

  it.each([
    ["http://localhost:5173", "same-site"],
    ["https://evil.example.com", "cross-site"],
  ])("rejects cross-origin form posts from %s", async (origin, site) => {
    const res = await app.request("/", {
      method: "POST",
      headers: {
        Origin: origin,
        "Sec-Fetch-Site": site,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "a=1",
    });
    expect(res.status).toBe(403);
  });

  it("rejects oversized request bodies with 413", async () => {
    const res = await app.request("/", {
      method: "POST",
      body: "x".repeat(16 * 1024 + 1),
    });
    expect(res.status).toBe(413);
  });
});

describe("Readings API", () => {
  beforeEach(() => {
    expect(db.$client.location()).toBeNull();
    db.delete(readings).run();
  });

  it("returns null and an empty history before the first measurement", async () => {
    const latest = await app.request("/api/readings/latest");
    const history = await app.request("/api/readings?from=0&to=600");
    expect(await latest.json()).toBeNull();
    expect(await history.json()).toEqual([]);
  });

  it("returns the latest reading and a chronological history in [from, to)", async () => {
    const first = { measuredAt: 0, co2: 620, temperature: 23.45, humidity: 48.3 };
    const second = { ...first, measuredAt: 300, co2: 640 };
    const third = { ...first, measuredAt: 600, co2: 660 };
    db.insert(readings).values([third, second, first]).run();

    const latest = await app.request("/api/readings/latest");
    const history = await app.request("/api/readings?from=0&to=600");
    const middle = await app.request("/api/readings?from=300&to=600");
    expect(await latest.json()).toEqual(third);
    expect(await history.json()).toEqual([first, second]);
    expect(await middle.json()).toEqual([second]);
  });

  it.each([
    "",
    "from=&to=1",
    "from=0.5&to=2",
    "from=1&to=1",
    "from=2&to=1",
    "from=1&to=9007199254740992",
  ])("rejects an invalid time range (%s)", async (query) => {
    const res = await app.request(`/api/readings?${query}`);
    expect(res.status).toBe(400);
  });
});
