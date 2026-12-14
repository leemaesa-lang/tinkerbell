import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  CentralMockStore,
  DEMO_18_USER_ID,
  DEMO_MERCHANT_ACCOUNT_PUBLIC_ID,
  DEMO_STORE_ID,
  DEMO_UNKNOWN_AGE_USER_ID,
  DEMO_USER_ID,
} from "./central-store";

const currentKstDate = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

function registerStore(store: CentralMockStore, category = "카페·디저트", subcategory = "카페") {
  const registered = store.registerMerchantStore(DEMO_MERCHANT_ACCOUNT_PUBLIC_ID, {
    idempotencyKey: `ledger-store-${randomUUID()}`,
    name: category === "주류/유흥" ? "검수용 주점" : "정산 검수 매장",
    category,
    subcategory,
    district: "서울특별시 강남구",
    address: "서울특별시 강남구 테헤란로 1",
    phone: "02-1234-5678",
    dongCode: "1168064000",
  });
  if (!registered) throw new Error("Preview 테스트 매장을 등록하지 못했습니다.");
  return registered.storePublicId;
}

function createCoupon(store: CentralMockStore, storePublicId: string, overrides: Partial<Parameters<CentralMockStore["createCoupon"]>[0]> = {}) {
  return store.createCoupon({
    storePublicId,
    idempotencyKey: `ledger-coupon-${randomUUID()}`,
    title: "PIN 정산 검수 쿠폰",
    description: "Preview 정산 테스트",
    couponType: "discount",
    discountMode: "amount",
    discountValue: 1000,
    originalPrice: 5000,
    serviceGift: "",
    startsOn: currentKstDate(),
    endsOn: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
    quantity: 2,
    distributionMultiplier: 3,
    targetMode: "region",
    targetScope: "dong",
    targetAreaLevel: null,
    targetDistrictCode: null,
    targetDongCodes: ["1168064000"],
    targetRegions: ["1168064000"],
    ...overrides,
  }).coupon;
}

function topUp(store: CentralMockStore, storePublicId: string, amountKrw = 10_000) {
  return store.mockTopupMerchantCredit({ storePublicId, amountKrw, idempotencyKey: `ledger-topup-${randomUUID()}` });
}

describe("Preview coupon issuance collateral and post-live review", () => {
  it("reserves the basic PIN cap, settles exactly 1,000 KRW once per successful PIN, and releases unused collateral on closure", () => {
    const store = new CentralMockStore();
    const storePublicId = DEMO_STORE_ID;
    const before = store.getMerchantCreditWalletSummary(storePublicId);
    const coupon = createCoupon(store, storePublicId, { quantity: 2, distributionMultiplier: 5 });

    expect(store.getMerchantCreditWalletSummary(storePublicId)).toEqual(before);
    store.setCouponStatus(coupon.publicId, "active");
    expect(store.getMerchantCreditWalletSummary(storePublicId)).toMatchObject({
      totalBalanceKrw: before.totalBalanceKrw,
      availableBalanceKrw: before.availableBalanceKrw - 2_000,
      lockedCouponCollateralKrw: before.lockedCouponCollateralKrw + 2_000,
    });

    const claim = store.claimCoupon(coupon.publicId, DEMO_USER_ID, randomUUID(), new Date(), "1168064000").claim;
    const redemptionKey = `ledger-redemption-${randomUUID()}`;
    const redeemed = store.redeemCoupon(storePublicId, claim.publicId, redemptionKey, "1234");
    expect(redeemed).toMatchObject({
      replayed: false,
      redemption: { usageFeeStatus: "mock_wallet_settled", usageFeeAmountKrw: 1_000 },
    });
    expect(store.getMerchantCreditWalletSummary(storePublicId)).toMatchObject({
      totalBalanceKrw: before.totalBalanceKrw - 1_000,
      availableBalanceKrw: before.availableBalanceKrw - 2_000,
      lockedCouponCollateralKrw: before.lockedCouponCollateralKrw + 1_000,
    });

    expect(store.redeemCoupon(storePublicId, claim.publicId, redemptionKey, "1234").replayed).toBe(true);
    expect(store.getMerchantCreditWalletSummary(storePublicId).totalBalanceKrw).toBe(before.totalBalanceKrw - 1_000);

    store.setCouponStatus(coupon.publicId, "closed");
    expect(store.getMerchantCreditWalletSummary(storePublicId)).toMatchObject({
      totalBalanceKrw: before.totalBalanceKrw - 1_000,
      availableBalanceKrw: before.availableBalanceKrw - 1_000,
      lockedCouponCollateralKrw: before.lockedCouponCollateralKrw,
    });
  });

  it("resumes a paused coupon using only collateral for PIN uses not already settled", () => {
    const store = new CentralMockStore();
    const storePublicId = DEMO_STORE_ID;
    const coupon = createCoupon(store, storePublicId, { quantity: 2 });
    store.setCouponStatus(coupon.publicId, "active");
    const claim = store.claimCoupon(coupon.publicId, DEMO_USER_ID, randomUUID(), new Date(), "1168064000").claim;
    store.redeemCoupon(storePublicId, claim.publicId, randomUUID(), "1234");
    const afterOneUse = store.getMerchantCreditWalletSummary(storePublicId);

    store.setCouponStatus(coupon.publicId, "paused");
    expect(store.getMerchantCreditWalletSummary(storePublicId)).toEqual(afterOneUse);
    expect(store.setCouponStatus(coupon.publicId, "active").status).toBe("active");
    expect(store.getMerchantCreditWalletSummary(storePublicId)).toEqual(afterOneUse);
    expect(store.getCoupon(coupon.publicId)?.usedCount).toBe(1);
  });

  it("rejects activation when the wallet cannot reserve the base PIN limit, without changing the draft or wallet", () => {
    const store = new CentralMockStore();
    const storePublicId = registerStore(store);
    topUp(store, storePublicId, 10_000);
    const coupon = createCoupon(store, storePublicId, { quantity: 11 });

    expect(() => store.setCouponStatus(coupon.publicId, "active")).toThrow("충전금이 부족합니다.");
    expect(store.getCoupon(coupon.publicId)).toMatchObject({ status: "draft", issuedCount: 0, usedCount: 0 });
    expect(store.getMerchantCreditWalletSummary(storePublicId)).toMatchObject({
      totalBalanceKrw: 10_000,
      availableBalanceKrw: 10_000,
      lockedCouponCollateralKrw: 0,
    });

    const exactLimitCoupon = createCoupon(store, storePublicId, { quantity: 10, distributionMultiplier: 5 });
    store.setCouponStatus(exactLimitCoupon.publicId, "active");
    expect(store.getMerchantCreditWalletSummary(storePublicId)).toMatchObject({
      totalBalanceKrw: 10_000,
      availableBalanceKrw: 0,
      lockedCouponCollateralKrw: 10_000,
    });
  });

  it("forces free-service coupon benefit and issuance cost to zero", () => {
    const store = new CentralMockStore();
    const storePublicId = registerStore(store);
    const coupon = createCoupon(store, storePublicId, {
      discountMode: "service",
      discountValue: 9_999,
      originalPrice: 25_000,
      serviceGift: "사이드 메뉴 1개 무료",
    });

    expect(coupon).toMatchObject({ discountMode: "service", discountValue: 0, originalPrice: 0, serviceGift: "사이드 메뉴 1개 무료" });
    store.setCouponStatus(coupon.publicId, "active");
    expect(store.getMerchantCreditWalletSummary(storePublicId)).toMatchObject({
      totalBalanceKrw: 0,
      availableBalanceKrw: 0,
      lockedCouponCollateralKrw: 0,
    });
  });

  it("releases unused collateral at coupon expiry and lets the Preview expiry worker end trial coupons", () => {
    const store = new CentralMockStore();
    const storePublicId = registerStore(store, "주류/유흥", "호프/맥주펍");
    topUp(store, storePublicId);
    const paidCoupon = createCoupon(store, storePublicId, { quantity: 2 });
    const trialCoupon = createCoupon(store, storePublicId, {
      couponType: "trial",
      discountMode: "service",
      discountValue: 0,
      originalPrice: 0,
      serviceGift: "체험 메뉴",
      quantity: 1,
    });
    store.setCouponStatus(paidCoupon.publicId, "active");
    store.setCouponStatus(trialCoupon.publicId, "active");
    expect(store.getMerchantCreditWalletSummary(storePublicId).lockedCouponCollateralKrw).toBe(2_000);

    const expiryResult = store.processDueCouponIssueEndNotifications(new Date(Date.now() + 45 * 86_400_000));
    expect(expiryResult.couponsEnded).toBeGreaterThanOrEqual(2);
    expect(store.getCoupon(paidCoupon.publicId)?.status).toBe("ended");
    expect(store.getCoupon(trialCoupon.publicId)?.status).toBe("ended");
    expect(store.listAdminAdultCouponReviews().some(item => item.coupon.publicId === paidCoupon.publicId || item.coupon.publicId === trialCoupon.publicId)).toBe(false);
    expect(store.getMerchantCreditWalletSummary(storePublicId)).toMatchObject({
      totalBalanceKrw: 10_000,
      availableBalanceKrw: 10_000,
      lockedCouponCollateralKrw: 0,
    });
  });

  it("treats the Merchant minor-exclusion checkbox as an immediate 19+ access gate, not pre-approval or post-review", () => {
    const store = new CentralMockStore();
    const storePublicId = registerStore(store);
    topUp(store, storePublicId);
    const coupon = createCoupon(store, storePublicId, { quantity: 1, minorRestricted: true });

    expect(coupon).toMatchObject({ status: "draft", minorRestricted: true, isAdultOnly: false, adultApprovalStatus: "not_required" });
    store.setCouponStatus(coupon.publicId, "active");
    expect(store.listAdminAdultCouponReviews().some(item => item.coupon.publicId === coupon.publicId)).toBe(false);
    expect(store.canConsumerViewCoupon(coupon.publicId, DEMO_USER_ID)).toBe(true);
    expect(store.canConsumerViewCoupon(coupon.publicId, DEMO_18_USER_ID)).toBe(false);
    expect(store.canConsumerViewCoupon(coupon.publicId, DEMO_UNKNOWN_AGE_USER_ID)).toBe(false);
    expect(() => store.claimCoupon(coupon.publicId, DEMO_18_USER_ID, randomUUID(), new Date(), "1168064000")).toThrow();
  });

  it("publishes adult-category coupons immediately, marks the 48-hour task overdue without pausing, and honors the admin stop action", () => {
    const store = new CentralMockStore();
    const storePublicId = registerStore(store, "주류/유흥", "호프/맥주펍");
    topUp(store, storePublicId);
    const coupon = createCoupon(store, storePublicId, { quantity: 2 });
    expect(coupon).toMatchObject({ status: "draft", isAdultOnly: false, adultApprovalStatus: "pending_approval" });
    expect(store.listAdminAdultCouponReviews().some(item => item.coupon.publicId === coupon.publicId)).toBe(false);

    const live = store.setCouponStatus(coupon.publicId, "active");
    const review = store.listAdminAdultCouponReviews().find(item => item.coupon.publicId === coupon.publicId);
    expect(review?.postLiveReview).toMatchObject({ status: "pending", overdue: false });
    expect(live.status).toBe("active");
    expect(store.canConsumerViewCoupon(coupon.publicId, DEMO_USER_ID)).toBe(true);
    expect(store.canConsumerViewCoupon(coupon.publicId, DEMO_18_USER_ID)).toBe(false);
    expect(store.canConsumerViewCoupon(coupon.publicId, DEMO_UNKNOWN_AGE_USER_ID)).toBe(false);

    const overdueAt = new Date(Date.parse(review!.postLiveReview!.dueAt) + 60_000);
    const task = store.listAdminControlTower(overdueAt).items.find(item => item.publicId === coupon.publicId);
    expect(task).toMatchObject({ actionType: "adult_coupon_post_review", reviewOverdue: true });
    expect(store.getCoupon(coupon.publicId)?.status).toBe("active");
    expect(store.canConsumerViewCoupon(coupon.publicId, DEMO_USER_ID, overdueAt)).toBe(true);

    const adultClaim = store.claimCoupon(coupon.publicId, DEMO_USER_ID, randomUUID(), new Date(), "1168064000").claim;
    const stopped = store.resolveAdultCouponPostReview(coupon.publicId, "stopped", "부적절한 표현을 확인해 노출을 중지합니다.");
    expect(stopped.coupon.status).toBe("paused");
    expect(store.canConsumerViewCoupon(coupon.publicId, DEMO_USER_ID)).toBe(false);
    expect(() => store.redeemCoupon(storePublicId, adultClaim.publicId, randomUUID(), "1234")).toThrow("쿠폰이 활성 상태가 아닙니다.");
    expect(store.listAppNotifications("consumer", DEMO_USER_ID).some(item => item.type === "coupon_paused_by_admin" && item.referenceId === coupon.publicId)).toBe(true);
    expect(store.getMerchantCreditWalletSummary(storePublicId).lockedCouponCollateralKrw).toBe(2_000);

    store.setCouponStatus(coupon.publicId, "closed");
    expect(store.getMerchantCreditWalletSummary(storePublicId)).toMatchObject({ availableBalanceKrw: 10_000, lockedCouponCollateralKrw: 0 });
  });

  it("notifies existing coupon holders when the generic Admin dashboard pause action stops a coupon", () => {
    const store = new CentralMockStore();
    const coupon = createCoupon(store, DEMO_STORE_ID, { quantity: 2 });
    store.setCouponStatus(coupon.publicId, "active");
    const claim = store.claimCoupon(coupon.publicId, DEMO_USER_ID, randomUUID(), new Date(), "1168064000").claim;

    store.setCouponStatus(coupon.publicId, "paused", "dashboard");

    const pauseNotifications = store.listAppNotifications("consumer", DEMO_USER_ID)
      .filter(item => item.type === "coupon_paused_by_admin" && item.referenceId === coupon.publicId);
    expect(pauseNotifications).toHaveLength(1);
    expect(pauseNotifications[0]?.body).toContain("일시 중지");
    expect(store.getCoupon(coupon.publicId)?.status).toBe("paused");
    expect(() => store.redeemCoupon(DEMO_STORE_ID, claim.publicId, randomUUID(), "1234"))
      .toThrow("쿠폰이 활성 상태가 아닙니다.");
  });
});
