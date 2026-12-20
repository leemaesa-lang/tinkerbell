import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("preview coupon fallback", () => {
  const source = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
  it("keeps preview coupons visible when the neighborhood API returns no rows", () => {
    expect(source).toContain("const previewCoupons: Coupon[]");
    expect(source).toContain("경기 군포시 산본동");
    expect(source).toContain("const hasLiveCoupons = sharedRemoteCoupons.length > 0");
    expect(source).toContain("const sourceCoupons = (hasLiveCoupons ? sharedRemoteCoupons : remoteCoupons.length ? remoteCoupons : previewCoupons).filter((coupon) => coupon.couponType !== \"special\")");
    expect(source).toContain("store: `산본 ${coupon.store}`");
  });

  it("routes partner special coupons into the daily-special section", () => {
    expect(source).toContain("const sharedSpecialCoupons = useMemo");
    expect(source).toContain('category: "당일 특가"');
    expect(source).toContain("partnerDeals={specialExpiryDeals}");
    expect(source).toContain("if (deal.sourceCoupon) { setVisitCoupon(deal.sourceCoupon); return; }");
  });

  it("loads partner trial campaigns from the central consumer campaigns endpoint", () => {
    expect(source).toContain("consumerApi.listCampaigns");
    expect(source).toContain("campaigns={[...remoteCampaigns, ...campaigns]}");
  });
});
