import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { centralStore, DEMO_STORE_ID, DEMO_USER_ID } from "./central-store";
import { findAdminRegionCode } from "../../packages/region-picker/src/regions";

const otherDongCode = findAdminRegionCode("경기도", "군포시", "산본1동")!;

const todayInKorea = (date: Date) => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
}).format(date);

function createSpecialCoupon(idempotencyKey: string, today: string, storeDongCode: string) {
  return centralStore.createCoupon({
    storePublicId: DEMO_STORE_ID,
    idempotencyKey,
    title: "등록 매장 행정동 당일 특가",
    couponType: "special",
    specialValidityDays: 2,
    specialCutoffTime: "23:59",
    discountMode: "amount",
    discountValue: 1_000,
    originalPrice: 5_000,
    startsOn: today,
    endsOn: today,
    quantity: 10,
    targetMode: "region",
    targetScope: "dong",
    targetAreaLevel: null,
    targetDistrictCode: null,
    targetDongCodes: [storeDongCode],
  }).coupon;
}

describe("CentralStore consumer feed region targeting", () => {
  beforeEach(() => centralStore.resetDemoData());
  afterEach(() => centralStore.resetDemoData());

  it("exposes a special coupon only in the registered store's exact ten-digit dong", () => {
    const store = centralStore.getStore(DEMO_STORE_ID);
    expect(store.dongCode).toBe("1168064000");
    const now = new Date();
    const coupon = createSpecialCoupon("store-dong-feed-test-01", todayInKorea(now), store.dongCode);
    centralStore.setCouponStatus(coupon.publicId, "active", "business-rest", now);

    const feed = centralStore.consumerFeed([store.dongCode], now, DEMO_USER_ID);
    const feedCoupon = feed.find(row => row.id === coupon.publicId);
    expect(feedCoupon).toBeDefined();
    expect(feedCoupon).not.toHaveProperty("latitude");
    expect(feedCoupon).not.toHaveProperty("longitude");
    expect(feedCoupon).not.toHaveProperty("targetRadiusKm");
    expect(feedCoupon?.metadata).not.toHaveProperty("radiusKm");
    expect(feedCoupon?.targetMode).toBe("region");
    expect(feedCoupon?.targetDongCodes).toEqual([store.dongCode]);
    expect(centralStore.consumerFeed([otherDongCode], now, DEMO_USER_ID).some(row => row.id === coupon.publicId)).toBe(false);
    expect(centralStore.consumerFeed([], now, DEMO_USER_ID).some(row => row.id === coupon.publicId)).toBe(false);
  });

  it("requires the single registered store dong for claims and rejects other or missing selections", () => {
    const now = new Date();
    const store = centralStore.getStore(DEMO_STORE_ID);
    const coupon = createSpecialCoupon("store-dong-claim-test-01", todayInKorea(now), store.dongCode);
    centralStore.setCouponStatus(coupon.publicId, "active", "business-rest", now);

    expect(() => centralStore.claimCoupon(coupon.publicId, "store-dong-missing-user", "store-dong-missing", now)).toThrow("선택한 단일 행정동에서는 받을 수 없는 쿠폰입니다.");
    expect(centralStore.claimCoupon(coupon.publicId, DEMO_USER_ID, "store-dong-valid", now, store.dongCode).claim.couponPublicId).toBe(coupon.publicId);
    expect(() => centralStore.claimCoupon(coupon.publicId, "store-dong-other-user", "store-dong-other", now, otherDongCode)).toThrow("선택한 단일 행정동에서는 받을 수 없는 쿠폰입니다.");
  });

  it("projects explicitly region-targeted coupons without mutating stored records", () => {
    const rawBefore = centralStore.listCoupons().map(({ publicId }) => centralStore.getCoupon(publicId));
    const projectedCoupons = centralStore.listCoupons();
    const projected = projectedCoupons.find(coupon => coupon.targetMode === "region");
    expect(projected).toBeDefined();
    expect(projected?.targetMode).toBe("region");
    expect(centralStore.getCoupon(projected!.publicId)?.targetMode).toBe("region");
    expect(projectedCoupons).toHaveLength(rawBefore.length);
    expect(projectedCoupons.map(({ publicId }) => publicId)).toEqual(rawBefore.map(coupon => coupon!.publicId));
    for (const coupon of rawBefore) expect(centralStore.getCoupon(coupon!.publicId)).toEqual(coupon);
  });

  it("does not clear a registered store dong code with a null update", () => {
    const store = centralStore.getStore(DEMO_STORE_ID)!;
    const originalDongCode = store.dongCode;
    expect(() => centralStore.updateMerchantStore(store.merchantAccountPublicId, DEMO_STORE_ID, {
      name: store.name,
      category: store.category,
      district: store.district,
      address: store.address,
      phone: store.phone,
      dongCode: null as unknown as string,
    })).toThrow("매장 행정동은 정본 10자리 코드로 선택해 주세요.");
    expect(centralStore.getStore(DEMO_STORE_ID)?.dongCode).toBe(originalDongCode);
  });
});
