import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isApiHealthResponseOk } from "./admin-preview-health";
function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}
describe("isApiHealthResponseOk", () => {
  it("accepts a successful JSON health response", async () => {
    expect(await isApiHealthResponseOk(jsonResponse({ status: "ok" }))).toBe(true);
  });
  it("rejects an HTML SPA fallback without attempting to parse it as JSON", async () => {
    const response = new Response("<!doctype html><html></html>", {
      status: 200,
      headers: { "content-type": "text/html" },
    });
    await expect(isApiHealthResponseOk(response)).resolves.toBe(false);
  });
  it("rejects a failed HTTP status even when its body is JSON", async () => {
    expect(await isApiHealthResponseOk(jsonResponse({ status: "ok" }, 503))).toBe(false);
  });
  it("rejects JSON that does not report a healthy API", async () => {
    expect(await isApiHealthResponseOk(jsonResponse({ status: "starting" }))).toBe(false);
  });
});
describe("PreviewWorkspacePage local browser tabs", () => {
  const page = readFileSync(new URL("../pages/PreviewWorkspacePage.tsx", import.meta.url), "utf8");
  const overview = readFileSync(new URL("../pages/OverviewPage.tsx", import.meta.url), "utf8");
  const serverTrpc = readFileSync(new URL("../../../server/_core/trpc.ts", import.meta.url), "utf8");
  it("provides three accessible local preview tabs", () => {
    expect(page).toContain('role="tablist"');
    expect(page).toContain('role="tab"');
    expect(page).toContain("aria-selected={selected}");
    expect(page).toContain('id: "consumer", label: "소비자 웹"');
    expect(page).toContain('id: "business", label: "사업자 웹"');
    expect(page).toContain('id: "admin", label: "대시보드"');
    expect(page).toContain("onClick={() => activateTab(tab.id)}");
  });
  it("uses independent local Consumer and Merchant origins rather than live domains", () => {
    expect(page).toContain('previewOrigin(tabId === "consumer" ? 3001 : 3002)');
    expect(page).toContain("function previewOrigin(port: number): string | null");
    expect(page).toContain("/?demo=1");
    expect(page).toContain('source: "consumer/client · :3001"');
    expect(page).toContain('source: "merchant/client · :3002"');
    expect(page).not.toContain("tkb.ai.kr");
    expect(page).not.toContain("biz.tkb.ai.kr");
    expect(page).not.toContain("km.tkb.ai.kr");
    expect(page).toContain('loading="eager"');
    expect(page).toContain("hidden={!visible}");
  });
  it("loads Admin in preview-only mode that disables operating-data queries", () => {
    expect(page).toContain("/overview?preview=1");
    expect(overview).toContain('new URLSearchParams(window.location.search).get("preview") === "1"');
    expect(overview).toContain("enabled: !previewOnly");
    expect(serverTrpc).toContain("export const adminProcedure");
  });
  it("switches tabs and device presets using the current frame dimensions", () => {
    expect(page).toContain('type DevicePresetId = "android" | "iphone"');
    expect(page).toContain('{ id: "android", label: "Android", width: 412, height: 915 }');
    expect(page).toContain('{ id: "iphone", label: "iPhone", width: 390, height: 844 }');
    expect(page).toContain('aria-label="휴대폰 화면 크기 선택"');
    expect(page).toContain("aria-pressed={selected}");
    expect(page).toContain("onClick={() => selectDevice(device.id)}");
    expect(page).toContain("const frameWidth = activeDevice.width + 20;");
    expect(page).toContain("const frameHeight = activeDevice.height + 20;");
    expect(page).toContain("style={{ width: activeDevice.width, height: activeDevice.height }}");
    expect(page).toContain("style={{ width: frameWidth, height: frameHeight }}");
  });
});
