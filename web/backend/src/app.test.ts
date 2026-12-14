import type { hc, InferResponseType } from "hono/client";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import app, { type AppType, type Bindings } from "./app.ts";
import { httpFixture, readingsFixture } from "./fixtures.ts";
import type { Reading, ReadingsRepository } from "./repository.ts";

function setup() {
  const repository = {
    findLatest: vi.fn<ReadingsRepository["findLatest"]>(() => undefined),
    findByRange: vi.fn<ReadingsRepository["findByRange"]>(() => []),
  };
  const bindings: Bindings = { readings: repository };
  return { repository, bindings };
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

  it.each(httpFixture.origins)(
    "omits CORS permission for reads from $origin",
    async ({ origin }) => {
      const res = await app.request("/api/health", {
        headers: { Origin: origin },
      });
      expect(res.headers.get("access-control-allow-origin")).toBeNull();
    },
  );

  it.each(httpFixture.disallowedMethods)("rejects %s under /api", async (method) => {
    const { bindings, repository } = setup();
    for (const path of httpFixture.apiPaths) {
      const res = await app.request(path, { method }, bindings);
      expect(res.status).toBe(405);
      expect(res.headers.get("allow")).toBe("GET");
    }
    expect(repository.findLatest).not.toHaveBeenCalled();
    expect(repository.findByRange).not.toHaveBeenCalled();
  });

  it("returns 404 for unknown GET routes under /api", async () => {
    const res = await app.request("/api/unknown");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: "ROUTE_NOT_FOUND", message: "Route not found" },
    });
  });

  it("rejects form posts to the API before reading the body", async () => {
    const res = await app.request("/api/readings", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: httpFixture.oversizedBody,
    });
    expect(res.status).toBe(405);
    expect(res.headers.get("allow")).toBe("GET");
    expect(await res.json()).toEqual({
      error: { code: "METHOD_NOT_ALLOWED", message: "Method not allowed" },
    });
  });

  it.each(httpFixture.origins)(
    "rejects cross-origin form posts from $origin",
    async ({ origin, site }) => {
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
      expect(await res.json()).toEqual({ error: { code: "HTTP_ERROR", message: "Forbidden" } });
    },
  );

  it("rejects oversized request bodies with 413", async () => {
    const res = await app.request("/", {
      method: "POST",
      body: httpFixture.oversizedBody,
    });
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({
      error: { code: "HTTP_ERROR", message: "Payload Too Large" },
    });
  });
});

describe("Readings API", () => {
  it("returns 404 when there is no latest reading", async () => {
    const latest = await app.request("/api/readings/latest", {}, setup().bindings);
    expect(latest.status).toBe(404);
    expect(await latest.json()).toEqual({
      error: { code: "READING_NOT_FOUND", message: "No readings found" },
    });
  });

  it("returns the latest reading from the injected repository", async () => {
    const { bindings, repository } = setup();
    repository.findLatest.mockReturnValue(readingsFixture.latest);

    const latest = await app.request("/api/readings/latest", {}, bindings);
    expect(latest.status).toBe(200);
    expect(await latest.json()).toEqual(readingsFixture.latest);
  });

  it.each(readingsFixture.ranges)(
    "returns readings in [$from, $to)",
    async ({ from, to, expected }) => {
      const { bindings, repository } = setup();
      repository.findByRange.mockReturnValue([...expected]);

      const history = await app.request(`/api/readings?from=${from}&to=${to}`, {}, bindings);
      expect(history.status).toBe(200);
      expect(await history.json()).toEqual(expected);
      expect(repository.findByRange).toHaveBeenCalledWith(from, to);
    },
  );

  it.each(readingsFixture.invalidQueries)("rejects an invalid time range (%s)", async (query) => {
    const { bindings, repository } = setup();
    const res = await app.request(`/api/readings?${query}`, {}, bindings);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Expected from and to in Unix seconds with from < to",
      },
    });
    expect(repository.findByRange).not.toHaveBeenCalled();
  });

  it("logs unexpected errors without returning database details", async ({ onTestFinished }) => {
    const { bindings, repository } = setup();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    onTestFinished(() => log.mockRestore());
    const error = new Error("SQLite failed at /private/airmonitor.sqlite");
    repository.findLatest.mockImplementation(() => {
      throw error;
    });

    const res = await app.request("/api/readings/latest", {}, bindings);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({
      error: { code: "INTERNAL_ERROR", message: "Internal server error" },
    });
    expect(log).toHaveBeenCalledWith(error);
  });

  it("preserves success and failure types in the RPC client", () => {
    type Readings = ReturnType<typeof hc<AppType>>["api"]["readings"];
    type Latest = Readings["latest"]["$get"];
    type History = Readings["$get"];
    expectTypeOf<Awaited<ReturnType<Latest>>["status"]>().toEqualTypeOf<200 | 404>();
    expectTypeOf<Awaited<ReturnType<History>>["status"]>().toEqualTypeOf<200 | 400>();
    expectTypeOf<InferResponseType<Latest, 200>>().toEqualTypeOf<Reading>();
    expectTypeOf<InferResponseType<Latest, 404>>().toEqualTypeOf<{
      error: { code: "READING_NOT_FOUND"; message: string };
    }>();
    expectTypeOf<InferResponseType<History, 200>>().toEqualTypeOf<Reading[]>();
    expectTypeOf<InferResponseType<History, 400>>().toEqualTypeOf<{
      error: { code: "VALIDATION_ERROR"; message: string };
    }>();
  });
});
