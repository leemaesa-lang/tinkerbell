import { afterEach, describe, expect, it, vi } from "vitest";
import { DangamApi } from "./api";

describe("Consumer API session credentials", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses browser same-origin credentials for REST, preserving the existing Authorization header", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [{ id: "coupon-1" }] }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const api = new DangamApi({ apiBaseUrl: "/api", getAccessToken: () => "session-token" });
    await expect(api.request("/v1/coupons")).resolves.toEqual([{ id: "coupon-1" }]);

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/v1/coupons");
    expect(init.credentials).toBe("same-origin");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer session-token");
  });

  it("uses the same-origin-only credentials mode for an SSE subscription", async () => {
    const stream = new ReadableStream<Uint8Array>({ start(controller) { controller.close(); } });
    const fetchMock = vi.fn().mockResolvedValue(new Response(stream, {
      status: 200,
      headers: { "Content-Type": "text/event-stream" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const api = new DangamApi({ apiBaseUrl: "https://tkb.ai.kr/api", getAccessToken: () => "session-token" });
    await api.subscribe("/v1/events", vi.fn(), new AbortController().signal);

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://tkb.ai.kr/api/v1/events");
    expect(init.credentials).toBe("same-origin");
    expect(new Headers(init.headers).get("Accept")).toBe("text/event-stream");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer session-token");
  });

  it("does not emit a malformed Bearer header when the app relies on its session cookie", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [] }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const api = new DangamApi({ apiBaseUrl: "/api", getAccessToken: () => "" });
    await api.request("/v1/coupons");

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.credentials).toBe("same-origin");
    expect(new Headers(init.headers).has("Authorization")).toBe(false);
  });

  it("does not opt cross-origin Preview API requests into credential sharing", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [] }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }));
    vi.stubGlobal("fetch", fetchMock);

    const api = new DangamApi({ apiBaseUrl: "https://mock.example.test/api", getAccessToken: () => "" });
    await api.request("/v1/coupons");

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(init.credentials).toBe("same-origin");
    expect(init.credentials).not.toBe("include");
  });
});
