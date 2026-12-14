import { describe, expect, it, vi } from "vitest";
import app from "./app.ts";
import type { ReadingsRepository } from "./repository.ts";

function createBindings() {
  return {
    readings: {
      findLatest: vi.fn<ReadingsRepository["findLatest"]>(() => undefined),
      findByRange: vi.fn<ReadingsRepository["findByRange"]>(() => []),
    },
  };
}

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

  it.each(["HEAD", "OPTIONS", "POST", "PUT", "PATCH", "DELETE", "QUERY"])(
    "rejects %s under /api",
    async (method) => {
      const bindings = createBindings();
      for (const path of [
        "/api",
        "/api/health",
        "/api/readings",
        "/api/readings/latest",
        "/api/unknown",
      ]) {
        const res = await app.request(path, { method }, bindings);
        expect(res.status).toBe(405);
        expect(res.headers.get("allow")).toBe("GET");
      }
      expect(bindings.readings.findLatest).not.toHaveBeenCalled();
      expect(bindings.readings.findByRange).not.toHaveBeenCalled();
    },
  );

  it("returns 404 for unknown GET routes under /api", async () => {
    const res = await app.request("/api/unknown");
    expect(res.status).toBe(404);
  });

  it("rejects form posts to the API before reading the body", async () => {
    const res = await app.request("/api/readings", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "x".repeat(16 * 1024 + 1),
    });
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("GET");
  });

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
  it("returns null and an empty history before the first measurement", async () => {
    const bindings = createBindings();
    const latest = await app.request("/api/readings/latest", {}, bindings);
    const history = await app.request("/api/readings?from=0&to=600", {}, bindings);
    expect(await latest.json()).toBeNull();
    expect(await history.json()).toEqual([]);
  });

  it("uses the injected repository and passes the range in Unix seconds", async () => {
    const bindings = createBindings();
    const row = { measuredAt: 300, co2: 620, temperature: 23.45, humidity: 48.3 };
    bindings.readings.findLatest.mockReturnValue(row);
    bindings.readings.findByRange.mockReturnValue([row]);

    const latest = await app.request("/api/readings/latest", {}, bindings);
    const history = await app.request("/api/readings?from=300&to=600", {}, bindings);
    expect(await latest.json()).toEqual(row);
    expect(await history.json()).toEqual([row]);
    expect(bindings.readings.findByRange).toHaveBeenCalledWith(300, 600);
  });

  it.each([
    "",
    "from=1",
    "from=&to=1",
    "from=-1&to=2",
    "from=1e2&to=200",
    "from=0&from=1&to=2",
    "from=0.5&to=2",
    "from=1&to=1",
    "from=2&to=1",
    "from=1&to=9007199254740992",
  ])("rejects an invalid time range (%s)", async (query) => {
    const bindings = createBindings();
    const res = await app.request(`/api/readings?${query}`, {}, bindings);
    expect(res.status).toBe(400);
    expect(bindings.readings.findByRange).not.toHaveBeenCalled();
  });
});
