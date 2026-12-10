import { describe, expect, it } from "vitest";
import app from "./app.ts";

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

  it.each([
    ["http://localhost:5173", "same-site"],
    ["https://evil.example.com", "cross-site"],
  ])("rejects cross-origin form posts from %s", async (origin, site) => {
    const res = await app.request("/api/health", {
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
    const res = await app.request("/api/health", {
      method: "POST",
      body: "x".repeat(16 * 1024 + 1),
    });
    expect(res.status).toBe(413);
  });
});
