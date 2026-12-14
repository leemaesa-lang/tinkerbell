import { afterEach, describe, expect, it, vi } from "vitest";
import { isSameOriginBrowserRequest } from "./trpc";

afterEach(() => vi.unstubAllEnvs());

function request(headers: Record<string, string>) {
  return {
    get: (name: string) => headers[name.toLowerCase()],
    protocol: "http",
  };
}

const previewOriginHeaders = {
  "x-forwarded-host": "preview.example.test",
  "x-forwarded-proto": "https",
};

describe("Admin Preview same-origin request validation", () => {
  it("accepts same-origin browser requests when Preview ingress omits both Origin and Referer", () => {
    expect(isSameOriginBrowserRequest(request({
      "sec-fetch-site": "same-origin",
    }))).toBe(true);
  });

  it("validates a single supplied Origin or Referer against the forwarded public origin", () => {
    expect(isSameOriginBrowserRequest(request({
      ...previewOriginHeaders,
      origin: "https://preview.example.test",
      "sec-fetch-site": "same-origin",
    }))).toBe(true);
    expect(isSameOriginBrowserRequest(request({
      ...previewOriginHeaders,
      referer: "https://preview.example.test/admin",
      "sec-fetch-site": "same-origin",
    }))).toBe(true);
  });

  it("rejects a partial Origin or Referer that does not match the forwarded public origin", () => {
    expect(isSameOriginBrowserRequest(request({
      ...previewOriginHeaders,
      origin: "https://attacker.example.test",
      "sec-fetch-site": "same-origin",
    }))).toBe(false);
    expect(isSameOriginBrowserRequest(request({
      ...previewOriginHeaders,
      referer: "https://attacker.example.test/admin",
      "sec-fetch-site": "same-origin",
    }))).toBe(false);
  });

  it("accepts matching Origin and Referer but rejects mismatched origins", () => {
    expect(isSameOriginBrowserRequest(request({
      ...previewOriginHeaders,
      origin: "https://preview.example.test",
      referer: "https://preview.example.test/admin",
      "sec-fetch-site": "same-origin",
    }))).toBe(true);
    expect(isSameOriginBrowserRequest(request({
      ...previewOriginHeaders,
      origin: "https://attacker.example.test",
      referer: "https://preview.example.test/admin",
      "sec-fetch-site": "same-origin",
    }))).toBe(false);
  });

  it("rejects cross-site, same-site, and missing Fetch Metadata requests", () => {
    expect(isSameOriginBrowserRequest(request({
      ...previewOriginHeaders,
      referer: "https://preview.example.test/admin",
      "sec-fetch-site": "cross-site",
    }))).toBe(false);
    expect(isSameOriginBrowserRequest(request({
      ...previewOriginHeaders,
      referer: "https://preview.example.test/admin",
      "sec-fetch-site": "same-site",
    }))).toBe(false);
    expect(isSameOriginBrowserRequest(request({
      ...previewOriginHeaders,
      referer: "https://preview.example.test/admin",
    }))).toBe(false);
  });

  it("accepts a loopback Origin rewritten by a trusted HTTPS Manus Preview proxy only in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(isSameOriginBrowserRequest(request({
      origin: "http://127.0.0.1:3000",
      host: "127.0.0.1:3000",
      "x-forwarded-host": "8328-test.manus.computer",
      "x-forwarded-proto": "https",
      "sec-fetch-site": "same-origin",
    }))).toBe(true);
  });

  it("rejects rewritten loopback origins from non-Preview hosts and in production", () => {
    const rewrittenOrigin = {
      origin: "http://127.0.0.1:3000",
      host: "127.0.0.1:3000",
      "x-forwarded-host": "attacker.example.test",
      "x-forwarded-proto": "https",
      "sec-fetch-site": "same-origin",
    };
    vi.stubEnv("NODE_ENV", "development");
    expect(isSameOriginBrowserRequest(request(rewrittenOrigin))).toBe(false);

    vi.stubEnv("NODE_ENV", "production");
    expect(isSameOriginBrowserRequest(request({
      ...rewrittenOrigin,
      "x-forwarded-host": "8328-test.manus.computer",
    }))).toBe(false);
  });
});
