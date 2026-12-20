import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("business demo preview central coupon bridge", () => {
  const source = readFileSync(resolve(process.cwd(), "client/src/Home.tsx"), "utf8");

  it("forwards new demo coupons through business tRPC and keeps the central ID", () => {
    expect(source).toContain('const previewBridgeEnabled = demoMode && Boolean((import.meta.env.VITE_CENTRAL_MOCK_URL as string | undefined)?.trim())');
    expect(source).toContain("const centralCouponPayload = {");
    expect(source).toContain("couponCreateMutation.mutateAsync(centralCouponPayload)");
    expect(source).toContain('couponType: next.couponType ?? "discount"');
    expect(source).toContain("targetRegions: (next.targetRegions ?? []).map((region) => region.code)");
    expect(source).toContain("storeName: couponStore.name");
    expect(source).toContain("storeRegionLabel: consumerRegionLabel");
    expect(source).toContain("specialCutoffTime: next.specialCutoffTime");
    expect(source).toContain("mediaItems: bridgeMediaItems");
    expect(source).toContain("posterDataUrl: item.posterDataUrl");
    expect(source).toContain("centralPublicId: created.publicId");
    expect(source).toContain("중앙 Mock 브리지에도 동기화했습니다.");
  });

  it("limits special expiration to a Today/Tomorrow duration and time, with no calendar date input", () => {
    expect(source).not.toContain('id="coupon-special-end-date"');
    expect(source).not.toContain("또는 종료일 직접 선택");
    expect(source).toContain("resolveSpecialCouponDuration(couponDraft.specialValidityDays)");
    expect(source).toContain("endsOn: next.endDate");
    expect(source).toContain("specialValidityDays: next.specialValidityDays");
  });

  it("sends status changes for bridged coupons to the same central store", () => {
    expect(source).toContain("if (previewBridgeEnabled && coupon.centralPublicId)");
    expect(source).toContain("couponPublicId: coupon.centralPublicId");
    expect(source).toContain('status: status === "active" ? "active" : "paused"');
  });

  it("does not silently pretend existing central coupon edits have been synchronized", () => {
    expect(source).toContain("if (previewBridgeEnabled && existing?.centralPublicId)");
    expect(source).toContain("중앙에 발행된 쿠폰의 내용 수정은 아직 지원하지 않습니다.");
  });
});
