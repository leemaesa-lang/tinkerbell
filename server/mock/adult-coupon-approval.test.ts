import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import {
  CentralMockStore,
  centralStore,
  DEMO_18_USER_ID,
  DEMO_MINOR_USER_ID,
  DEMO_STORE_ID,
  DEMO_UNKNOWN_AGE_USER_ID,
  DEMO_USER_ID,
} from "./central-store";

const DONG_CODE = "1168064000";
const AS_OF = new Date("2026-10-27T13:00:00+09:00");
const dateKey = (date: Date) => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
}).format(date);

function createAgeRestrictedCoupon(store = centralStore, overrides: Record<string, unknown> = {}) {
  return store.createCoupon({
    storePublicId: DEMO_STORE_ID,
    idempotencyKey: `adult-age-gate-${randomUUID()}`,
    title: "검증용 19세 제한 쿠폰",
    description: "연령 제한 회귀 테스트용 Mock 쿠폰",
    couponType: "discount",
    discountMode: "amount",
    discountValue: 1000,
    originalPrice: 5000,
    serviceGift: "음료 1잔",
    startsOn: dateKey(new Date()),
    endsOn: dateKey(new Date(Date.now() + 7 * 86_400_000)),
    quantity: 10,
    distributionMultiplier: 3,
    targetMode: "region",
    targetScope: "dong",
    targetAreaLevel: null,
    targetDistrictCode: null,
    targetDongCodes: [DONG_CODE],
    targetRegions: [DONG_CODE],
    targetAges: ["all"],
    isAdultOnly: true,
    ...overrides,
  } as Parameters<typeof store.createCoupon>[0]).coupon;
}

function fundAndActivate(store: CentralMockStore, coupon: ReturnType<typeof createAgeRestrictedCoupon>) {
  store.mockTopupMerchantCredit({
    storePublicId: coupon.storePublicId,
    amountKrw: coupon.quantity * 1_000,
    idempotencyKey: `adult-age-fund-${coupon.publicId}`,
  });
  return store.setCouponStatus(coupon.publicId, "active");
}

describe("adult-category post-live moderation and server-side age eligibility", () => {
  beforeEach(() => centralStore.resetDemoData());

  it("does not require preapproval for an age-only coupon and serves it only to verified adults", () => {
    const restricted = createAgeRestrictedCoupon();
    expect(restricted).toMatchObject({ status: "draft", adultApprovalStatus: "not_required", isAdultOnly: true });
    expect(centralStore.listAdminAdultCouponReviews().some(row => row.coupon.publicId === restricted.publicId)).toBe(false);
    expect(centralStore.listAdminAgeRestrictedCoupons().some(row => row.coupon.publicId === restricted.publicId)).toBe(true);

    const activated = fundAndActivate(centralStore, restricted);
    expect(activated).toMatchObject({ status: "active", adultApprovalStatus: "not_required" });
    expect(centralStore.consumerFeed([DONG_CODE], new Date(), DEMO_USER_ID).some(row => row.id === restricted.publicId)).toBe(true);
    for (const ineligibleUser of [DEMO_18_USER_ID, DEMO_MINOR_USER_ID, DEMO_UNKNOWN_AGE_USER_ID]) {
      expect(centralStore.consumerFeed([DONG_CODE], new Date(), ineligibleUser).some(row => row.id === restricted.publicId)).toBe(false);
      expect(() => centralStore.claimCoupon(restricted.publicId, ineligibleUser, randomUUID(), new Date(), DONG_CODE)).toThrow();
    }
    expect(centralStore.claimCoupon(restricted.publicId, DEMO_USER_ID, randomUUID(), new Date(), DONG_CODE).claim.couponPublicId).toBe(restricted.publicId);
  });

  it("treats the 48-hour deadline as an overdue marker only and leaves a live adult-category coupon visible", () => {
    const store = new CentralMockStore();
    store.seedAdminControlTowerPreviewData(AS_OF);
    const review = store.listAdminControlTower(AS_OF).items.find(item => item.actionType === "adult_coupon_post_review");
    expect(review).toBeDefined();
    const coupon = store.listCoupons().find(row => row.publicId === review!.publicId)!;
    expect(coupon.status).toBe("active");
    const dueAt = new Date(review!.reviewDueAt!);
    const afterDeadline = new Date(dueAt.getTime() + 60_000);
    const overdue = store.listAdminAdultCouponReviews(afterDeadline).find(row => row.coupon.publicId === coupon.publicId);

    expect(overdue?.postLiveReview).toMatchObject({ status: "pending", overdue: true });
    expect(store.listCoupons().find(row => row.publicId === coupon.publicId)?.status).toBe("active");
    expect(store.consumerFeed([DONG_CODE], afterDeadline, DEMO_USER_ID).some(row => row.id === coupon.publicId)).toBe(true);

    store.resolveAdultCouponPostReview(coupon.publicId, "cleared");
    expect(store.listCoupons().find(row => row.publicId === coupon.publicId)).toMatchObject({ status: "active", adultApprovalStatus: "approved" });
    expect(store.listAdminAdultCouponReviews(afterDeadline).some(row => row.coupon.publicId === coupon.publicId)).toBe(false);
  });
});
