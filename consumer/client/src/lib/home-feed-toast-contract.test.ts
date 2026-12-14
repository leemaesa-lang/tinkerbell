import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const homeSource = readFileSync(new URL("../pages/Home.tsx", import.meta.url), "utf8");

describe("Consumer Home region coupon feedback", () => {
  it("keeps automatic region-feed request failures out of the header toast", () => {
    const requestStart = homeSource.indexOf("consumerApi.listCoupons({ regionCodes })");
    expect(requestStart).toBeGreaterThanOrEqual(0);

    const effectStart = homeSource.lastIndexOf("const remoteCouponRegionKey", requestStart);
    const effectEnd = homeSource.indexOf("const saveCampaignApplication", requestStart);
    expect(effectStart).toBeGreaterThanOrEqual(0);
    expect(effectEnd).toBeGreaterThan(effectStart);

    const effect = homeSource.slice(effectStart, effectEnd);
    expect(effect).toContain('[팅커벨 지역 쿠폰 피드 조회 실패]');
    expect(effect).not.toContain("setHeaderToast(");
    expect(homeSource).toContain("error: sharedCoupons.error");
  });
});
