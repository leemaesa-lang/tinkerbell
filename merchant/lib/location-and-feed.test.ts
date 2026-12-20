import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("location picker and nationwide coupon feed", () => {
  const home = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
  const css = readFileSync(resolve(process.cwd(), "client/src/index.css"), "utf8");

  it("loads the shared consumer feed using selected administrative region codes", () => {
    expect(home).toContain("const sharedCoupons = useSharedConsumerFeed(sharedApi, couponBrowseRegionCodes);");
    expect(home).not.toContain("useSharedConsumerFeed(sharedApi, sharedFeedDongs)");
    expect(home).toContain("consumerApi.listCoupons({})");
    expect(home).not.toContain('const distanceLabel = "전체 지역";');
    expect(home).toContain("distanceM: 0");
    expect(home).not.toContain('feedTab === "가까운 순" && !hasLiveCoupons');
  });

  it("keeps the location confirmation button visible in a bounded scroll sheet", () => {
    expect(home).toContain('className="location-sheet nationwide-location-sheet"');
    expect(home).toContain('className="wide-dark location-apply-button"');
    expect(css).toContain(".nationwide-location-sheet {\n  display: flex !important;");
    expect(css).toContain("max-height: 85vh !important;");
    expect(css).toContain("overflow-y: auto !important;");
    expect(css).toContain(".nationwide-location-sheet .location-apply-button {");
    expect(css).toContain("position: sticky !important;");
    expect(css).toContain("font-size: 16px !important;");
  });

  it("uses the shared administrative picker with current and recent neighborhood summaries", () => {
    expect(home).toContain('className="overlay location-overlay"');
    expect(home).toContain('aria-labelledby="location-sheet-title"');
    expect(home).toContain("<RegionPicker");
    expect(home).toContain("onSearchQueryChange={setQuery}");
    expect(home).toContain('searchPlaceholder="동네명 또는 도로명으로 검색');
    expect(home).toContain("현재 내 동네");
    expect(home).toContain("최근 검색한 동네");
    expect(home).toContain("location-current-summary-chip");
    expect(css).toContain(".app-frame .location-overlay{z-index:50!important");
    expect(css).toContain(".app-frame .location-overlay .location-sheet{z-index:51!important");
    expect(css).toContain("height:min(90dvh,720px)!important");
    expect(css).toContain("border-radius:20px 20px 0 0!important");
    expect(css).toContain(".location-recent-chips");
  });

  it("uses one edge-to-edge full-screen contract for every modal overlay", () => {
    expect(css).toContain(".app-frame .overlay,");
    expect(css).toContain("inset:0!important;width:100vw!important;height:100dvh!important");
    expect(css).toContain(".app-frame .overlay>section,");
    expect(css).toContain("max-width:none!important;height:100dvh!important");
    expect(css).toContain(".overlay>section .sheet-handle{display:none!important}");
    expect(css).toContain("border-radius:0!important");
    expect(css).toContain("overflow-y:auto!important");
  });
});
