import { describe, expect, it } from "vitest";
import app from "./app.ts";

describe("API security controls", () => {
  it("allows configured dev origin and sets strict CSP & framing headers", async () => {
    const res = await app.request("/api/health", {
      headers: { Origin: "http://localhost:5173" },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("http://localhost:5173");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("cross-origin-opener-policy")).toBe("same-origin");
    expect(res.headers.get("cross-origin-resource-policy")).toBe("same-origin");

    const csp = res.headers.get("content-security-policy") ?? "";
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain("unsafe-inline");
    expect(await res.json()).toEqual({ status: "ok" });
  });

  it("applies secureHeaders to non-API root paths as well", async () => {
    const res = await app.request("/");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
  });

  it("blocks external and sandboxed-iframe (Origin: null) cross-origin reads", async () => {
    for (const origin of ["https://evil.example.com", "null"]) {
      const res = await app.request("/api/health", {
        headers: { Origin: origin },
      });
      expect(res.headers.get("access-control-allow-origin")).toBeNull();
    }
  });

  it("blocks cross-site CSRF state-changing requests with 403", async () => {
    const res = await app.request("/api/health", {
      method: "POST",
      headers: {
        Origin: "https://evil.example.com",
        "Sec-Fetch-Site": "cross-site",
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "a=1",
    });
    expect(res.status).toBe(403);
  });

  it("rejects oversized request bodies with 413", async () => {
    const res = await app.request("/api/health", {
      method: "POST",
      headers: { Origin: "http://localhost:5173" },
      body: "x".repeat(16 * 1024 + 1),
    });
    expect(res.status).toBe(413);
  });
});
