import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "../_core/context";
import { operationsRouter } from "./bridge-router";
import { centralStore, DEMO_18_USER_ID, DEMO_STORE_ID, DEMO_USER_ID } from "./central-store";

const makeAdminCaller = () => operationsRouter.createCaller({
  req: { get: (name: string) => name.toLowerCase() === "sec-fetch-site" ? "same-origin" : undefined } as unknown as TrpcContext["req"],
  res: {} as TrpcContext["res"],
  user: { openId: "coupon-classification-admin", role: "admin" } as TrpcContext["user"],
});

const dateKey = (date: Date) => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(date);

function createCouponInput(
  storePublicId: string,
  title: string,
  couponType: "discount" | "trial" = "discount",
  overrides: Partial<Parameters<typeof centralStore.createCoupon>[0]> = {},
) {
  return {
    storePublicId,
    idempotencyKey: `coupon-classification-${randomUUID()}`,
    title,
    description: "쿠폰 분류 Preview Mock",
    couponType,
    discountMode: couponType === "trial" ? "service" as const : "amount" as const,
    discountValue: couponType === "trial" ? 0 : 1000,
    originalPrice: couponType === "trial" ? 0 : 5000,
    serviceGift: couponType === "trial" ? "신메뉴 서비스" : "",
    startsOn: dateKey(new Date()),
    endsOn: dateKey(new Date(Date.now() + 14 * 86_400_000)),
    quantity: 10,
    distributionMultiplier: 3 as const,
    targetMode: "region" as const,
    targetScope: "dong" as const,
    targetAreaLevel: null,
    targetDistrictCode: null,
    targetDongCodes: ["1168064000"],
    targetRegions: ["1168064000"],
    targetAges: ["all"],
    minorRestricted: false,
    ...overrides,
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
  centralStore.resetDemoData();
});

beforeEach(() => centralStore.resetDemoData());

describe("Admin Preview coupon classification", () => {
  it("separates general, Trial, and all age-restricted coupons with explicit derived reasons", async () => {
    const general = centralStore.createCoupon(createCouponInput(DEMO_STORE_ID, "일반 쿠폰")).coupon;
    const merchantRestricted = centralStore.createCoupon(createCouponInput(DEMO_STORE_ID, "사업자 미성년 제한", "discount", { minorRestricted: true })).coupon;
    const adultApprovalPending = centralStore.createCoupon(createCouponInput(DEMO_STORE_ID, "일반 성인 승인 대기", "discount", { isAdultOnly: true })).coupon;

    const adultStore = centralStore.registerMerchantStore("adult-category-owner", {
      idempotencyKey: `adult-category-store-${randomUUID()}`,
      name: "Preview 주류 업종 매장",
      category: "주류/유흥",
      subcategory: "주점",
      district: "서울 강남구 역삼동",
      address: "서울 강남구 Preview 테스트 주소",
      phone: "02-555-9919",
      dongCode: "1168064000",
    });
    if (!adultStore) throw new Error("성인 업종 테스트 매장을 생성하지 못했습니다.");
    const adultCategoryTrial = centralStore.createCoupon(createCouponInput(adultStore.storePublicId, "성인 업종 체험단", "trial")).coupon;
    centralStore.setCouponStatus(adultCategoryTrial.publicId, "active");
    const verifiedAdultCampaign = centralStore.listConsumerCampaigns(["1168064000"], DEMO_USER_ID)
      .find(campaign => campaign.title === adultCategoryTrial.title);
    expect(verifiedAdultCampaign).toBeDefined();
    expect(centralStore.listConsumerCampaigns(["1168064000"], DEMO_18_USER_ID).some(campaign => campaign.title === adultCategoryTrial.title)).toBe(false);
    expect(() => centralStore.createTrialApplication({
      campaignPublicId: verifiedAdultCampaign!.id,
      consumerUserId: DEMO_18_USER_ID,
      nickname: "18세 Preview",
      channels: ["Instagram"],
      preferredDate: dateKey(new Date()),
      preferredTime: "18:00",
      motivation: "체험단 지원",
    })).toThrow("AGE_RESTRICTED");

    const trialCoupon = centralStore.createCoupon(createCouponInput(DEMO_STORE_ID, "체험단 모집 미성년 제한", "trial")).coupon;
    centralStore.createTrialCampaign({
      storePublicId: DEMO_STORE_ID,
      idempotencyKey: `linked-trial-campaign-${randomUUID()}`,
      couponPublicId: trialCoupon.publicId,
      title: "연결 모집의 미성년 제한",
      recruitmentGoal: 3,
      requiredGender: "all",
      requiredAgeBands: ["all"],
      targetRegionCodes: ["1168064000"],
      reviewChannels: ["Instagram"],
      minorRestricted: true,
    });
    centralStore.createTrialCampaign({
      storePublicId: DEMO_STORE_ID,
      idempotencyKey: `linked-trial-campaign-unrestricted-${randomUUID()}`,
      couponPublicId: trialCoupon.publicId,
      title: "이후 등록된 제한 없는 모집",
      recruitmentGoal: 3,
      requiredGender: "all",
      requiredAgeBands: ["all"],
      targetRegionCodes: ["1168064000"],
      reviewChannels: ["Instagram"],
      minorRestricted: false,
    });

    const admin = makeAdminCaller();
    const genericList = await admin.coupons();
    const ordinaryList = await admin.generalCoupons();
    const trialList = await admin.trialCoupons();
    const restrictedList = await admin.ageRestrictedCoupons();
    const restrictedById = new Map(restrictedList.map(item => [item.coupon.publicId, item] as const));

    expect(ordinaryList.map(item => item.publicId)).toContain(general.publicId);
    expect(ordinaryList.map(item => item.publicId)).not.toContain(merchantRestricted.publicId);
    expect(ordinaryList.map(item => item.publicId)).not.toContain(adultApprovalPending.publicId);
    expect(ordinaryList.some(item => item.couponType === "trial")).toBe(false);
    expect(genericList.map(item => item.publicId)).toContain(merchantRestricted.publicId);
    expect(genericList.some(item => item.couponType === "trial")).toBe(false);

    expect(trialList.map(item => item.publicId)).toContain(adultCategoryTrial.publicId);
    expect(trialList.map(item => item.publicId)).toContain(trialCoupon.publicId);
    expect(restrictedById.get(merchantRestricted.publicId)?.restrictionReasons).toContain("coupon_minor_restricted");
    expect(restrictedById.get(adultApprovalPending.publicId)?.restrictionReasons).toContain("coupon_adult_only");
    expect(restrictedById.get(adultCategoryTrial.publicId)?.restrictionReasons).toContain("adult_store_category");
    expect(restrictedById.get(trialCoupon.publicId)?.restrictionReasons).toContain("trial_campaign_minor_restricted");
    expect(restrictedById.has(general.publicId)).toBe(false);
    const adultReviews = await admin.adultCouponReviews();
    expect(adultReviews.map(item => item.coupon.publicId)).toContain(adultCategoryTrial.publicId);
    expect(adultReviews.map(item => item.coupon.publicId)).not.toContain(adultApprovalPending.publicId);
    await expect(admin.resolveAdultCouponPostReview({ couponPublicId: adultCategoryTrial.publicId, decision: "cleared" }))
      .resolves.toMatchObject({ coupon: { publicId: adultCategoryTrial.publicId, status: "active", adultApprovalStatus: "approved" } });

    await expect(admin.setCouponStatus({ couponPublicId: trialCoupon.publicId, status: "paused" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(admin.approveAdultOnlyCoupon({ couponPublicId: adultCategoryTrial.publicId })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("keeps the new Trial and restricted-coupon projections unavailable in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const admin = makeAdminCaller();
    await expect(admin.generalCoupons()).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(admin.trialCoupons()).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(admin.ageRestrictedCoupons()).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
