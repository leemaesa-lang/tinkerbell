import { afterEach, describe, expect, it, vi } from "vitest";
import { publicPlatformConfig, publicPlatformScript } from "./_core/publicConfig";
import { getSessionCookieOptions } from "./_core/cookies";
import { sdk } from "./_core/sdk";
import { listLLMModels } from "./_core/llm";
import { generateImage } from "./_core/imageGeneration";
import { COOKIE_NAME } from "../shared/const";
import * as db from "./db";

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe("current platform integration", () => {
  it("exposes only named public runtime configuration", () => {
    const env = { MANUS_PROJECT_ID: "project-test", MANUS_API_KEY: "server-only-test", MANUS_JWT_SECRET: "signing-only-test", DATABASE_URL: "db-only-test", MANUS_API_BROWSER_KEY: "public-browser-test", MANUS_ANALYTICS_ENDPOINT: "https://analytics.example", MANUS_ANALYTICS_WEBSITE_ID: "site-test" };
    expect(publicPlatformConfig(env)).toMatchObject({ projectId: "project-test", apiBrowserKey: "public-browser-test" });
    const script = publicPlatformScript(env);
    for (const value of [env.MANUS_API_KEY, env.MANUS_JWT_SECRET, env.DATABASE_URL]) expect(script).not.toContain(value);
    const appended: unknown[] = [];
    const fakeDocument = { createElement: () => ({ setAttribute() {} }), head: { appendChild: (node: unknown) => appended.push(node) } };
    new Function("window", "document", script)({}, fakeDocument);
    expect(appended).toHaveLength(0);
    new Function("window", "document", publicPlatformScript({}))({}, fakeDocument);
    expect(appended).toHaveLength(0);
  });
  it("does not guess a production API when the project environment is absent", async () => {
    vi.stubEnv("MANUS_API_URL", ""); vi.stubEnv("MANUS_API_KEY", "test-only");
    const request = vi.fn(); vi.stubGlobal("fetch", request);
    await expect(listLLMModels()).rejects.toThrow("MANUS_API_URL");
    expect(request).not.toHaveBeenCalled();
  });
  it("persists URL-only image results through current managed storage", async () => {
    vi.stubEnv("MANUS_API_URL", "https://api.example"); vi.stubEnv("MANUS_API_KEY", "test-only");
    const request = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ image: { url: "https://image.example/result.png", mimeType: "image/png" } })))
      .mockResolvedValueOnce(new Response(new Uint8Array([1, 2, 3])))
      .mockResolvedValueOnce(new Response(JSON.stringify({ url: "https://upload.example/object" })))
      .mockResolvedValueOnce(new Response(""));
    vi.stubGlobal("fetch", request);
    const image = await generateImage({ prompt: "test", originalImages: [] });
    expect(image.url).toMatch(/^\/manus-storage\/generated\//);
    expect(request).toHaveBeenCalledTimes(4);
    expect(JSON.parse(request.mock.calls[0][1].body)).toHaveProperty("originalImages");
  });
  it("uses a distinct secure app cookie behind the HTTPS Preview proxy", () => {
    expect(COOKIE_NAME).not.toBe("app_session_id");
    expect(getSessionCookieOptions({ protocol: "http", headers: {} } as never)).toMatchObject({ secure: true, httpOnly: true, sameSite: "none" });
  });
  it("binds signed app sessions to this project and accepts an empty display name", async () => {
    vi.stubEnv("MANUS_PROJECT_ID", "project-test");
    vi.stubEnv("MANUS_JWT_SECRET", "unit-test-signing-key-never-deployed");
    const token = await sdk.signSession({ openId: "user-test", appId: "project-test", name: "" });
    expect(await sdk.verifySession(token)).toMatchObject({ openId: "user-test" });
    vi.stubEnv("MANUS_PROJECT_ID", "different-project");
    expect(await sdk.verifySession(token)).toBeNull();
  });

  it("falls back to a valid bearer session when a stale cookie is also sent", async () => {
    vi.stubEnv("MANUS_PROJECT_ID", "project-test");
    vi.stubEnv("MANUS_JWT_SECRET", "unit-test-signing-key-never-deployed");
    const testUser = { id: 101, openId: "phone_test_subject", name: "Test" } as never;
    const getUser = vi.spyOn(db, "getUserByOpenId").mockResolvedValue(testUser);
    vi.spyOn(db, "upsertUser").mockResolvedValue();
    const bearer = await sdk.createSessionToken("phone_test_subject", { name: "Test" });
    const req = {
      path: "/api/trpc",
      originalUrl: "/api/trpc/business.dashboard",
      headers: {
        host: "biz.tkb.ai.kr",
        cookie: `${COOKIE_NAME}=stale-invalid-session`,
        authorization: `Bearer ${bearer}`,
      },
    } as never;

    await expect(sdk.authenticateRequest(req)).resolves.toMatchObject({ openId: "phone_test_subject" });
    expect(getUser).toHaveBeenCalledWith("phone_test_subject");
  });

  it("does not use Merchant bearer fallback on Consumer hosts or non-tRPC paths", async () => {
    vi.stubEnv("MANUS_PROJECT_ID", "project-test");
    vi.stubEnv("MANUS_JWT_SECRET", "unit-test-signing-key-never-deployed");
    const bearer = await sdk.createSessionToken("phone_test_subject", { name: "Test" });
    const requests = [
      { host: "tkb.ai.kr", originalUrl: "/api/trpc/auth.me" },
      { host: "biz.tkb.ai.kr", originalUrl: "/api/v1/profile" },
    ];
    for (const request of requests) {
      await expect(sdk.authenticateRequest({
        path: "/api/trpc",
        ...request,
        headers: {
          host: request.host,
          cookie: `${COOKIE_NAME}=stale-invalid-session`,
          authorization: `Bearer ${bearer}`,
        },
      } as never)).rejects.toThrow("Invalid session cookie");
    }
  });

  it("continues to reject invalid cookie and bearer sessions", async () => {
    vi.stubEnv("MANUS_PROJECT_ID", "project-test");
    vi.stubEnv("MANUS_JWT_SECRET", "unit-test-signing-key-never-deployed");
    const req = {
      path: "/api/trpc",
      originalUrl: "/api/trpc/business.dashboard",
      headers: {
        host: "biz.tkb.ai.kr",
        cookie: `${COOKIE_NAME}=stale-invalid-session`,
        authorization: "Bearer invalid-bearer-session",
      },
    } as never;

    await expect(sdk.authenticateRequest(req)).rejects.toThrow("Invalid session cookie");
  });
});
