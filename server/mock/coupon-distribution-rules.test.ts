import { afterEach, describe, expect, it, vi } from "vitest";
import type { CentralCouponDistributionRule } from "../../shared/bridge-contracts";
import {
  CentralMockStore,
  centralStore,
  DEMO_18_USER_ID,
  DEMO_MINOR_USER_ID,
  DEMO_STORE_ID,
  DEMO_UNKNOWN_AGE_USER_ID,
  DEMO_USER_ID,
} from "./central-store";
import { operationsRouter } from "./bridge-router";
import type { TrpcContext } from "../_core/context";
import {
  createDistrictCouponTarget,
  createDongCouponTarget,
  createNationwideCouponTarget,
  findCouponTargetAreaCode,
  getAdminRegions,
  type CouponRegionTarget,
} from "@tinkerbell/region-picker";

const todayKst = () => new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
}).format(new Date());

function toRuleTarget(target: CouponRegionTarget): CentralCouponDistributionRule["regionFilter"] {
  if (target.targetScope === "none") throw new Error("none is not a valid distribution rule target");
  return {
    targetScope: target.targetScope,
    targetAreaLevel: target.targetAreaLevel,
    targetDistrictCode: target.targetDistrictCode,
    targetDongCodes: [...target.targetDongCodes],
  };
}

function createActiveCoupon(store: CentralMockStore, id: string, quantity = 1) {
  const { coupon } = store.createCoupon({
    storePublicId: DEMO_STORE_ID,
    idempotencyKey: `distribution-rule-${id}`,
    title: `배포 규칙 검증 ${id}`,
    description: "Preview rule regression fixture",
    couponType: "discount",
    discountMode: "amount",
    discountValue: 1000,
    originalPrice: 5000,
    startsOn: todayKst(),
    endsOn: new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10),
    quantity,
    distributionMultiplier: 3,
    targetMode: "region",
    targetScope: "nationwide",
    targetAreaLevel: null,
    targetDistrictCode: null,
    targetDongCodes: [],
    targetRegions: [],
  });
  store.setCouponStatus(coupon.publicId, "active");
  return coupon.publicId;
}

function upsertRule(store: CentralMockStore, values: Partial<Omit<CentralCouponDistributionRule, "createdAt" | "updatedAt">> = {}) {
  return store.upsertCouponDistributionRule({
    storePublicId: null,
    regionFilter: toRuleTarget(createNationwideCouponTarget()),
    category: null,
    subcategory: null,
    extraActivationQuantity: 0,
    deliveryRegion: toRuleTarget(createNationwideCouponTarget()),
    demographicTarget: { gender: "all", ageBands: [] },
    ...values,
  });
}

const makeAdminCaller = (openId = "coupon-distribution-admin") => operationsRouter.createCaller({
  req: { get: (name: string) => name.toLowerCase() === "sec-fetch-site" ? "same-origin" : undefined } as unknown as TrpcContext["req"],
  res: { setHeader: () => undefined } as unknown as TrpcContext["res"],
  user: { openId, role: "admin" } as TrpcContext["user"],
});

afterEach(() => {
  vi.unstubAllEnvs();
  centralStore.resetDemoData();
});

describe("Admin coupon distribution rules (CentralMock Preview)", () => {
  it("selects one most-specific match and uses the most recently updated rule at equal specificity", () => {
    const store = new CentralMockStore();
    const couponPublicId = createActiveCoupon(store, "specificity");
    const storeView = store.listAdminBusinessStoreViews().find((item) => item.storePublicId === DEMO_STORE_ID);
    expect(storeView).toBeTruthy();
    const sidoCode = findCouponTargetAreaCode("sido", "서울특별시");
    expect(sidoCode).toBeTruthy();

    const regionRule = upsertRule(store, {
      regionFilter: toRuleTarget(createDistrictCouponTarget("sido", sidoCode!)),
      extraActivationQuantity: 7,
    });
    const categoryRule = upsertRule(store, {
      category: storeView!.category,
      extraActivationQuantity: 3,
    });
    const firstFeedRow = store.consumerFeed([], new Date(), "specificity-feed-user").find((row) => row.id === couponPublicId);
    expect(firstFeedRow?.remaining_quantity).toBe(6);

    upsertRule(store, {
      publicId: regionRule.publicId,
      storePublicId: regionRule.storePublicId,
      regionFilter: regionRule.regionFilter,
      category: regionRule.category,
      subcategory: regionRule.subcategory,
      extraActivationQuantity: 2,
      deliveryRegion: regionRule.deliveryRegion,
    });
    const afterRegionRuleUpdate = store.consumerFeed([], new Date(), "specificity-feed-user").find((row) => row.id === couponPublicId);
    expect(afterRegionRuleUpdate?.remaining_quantity).toBe(5);

    upsertRule(store, {
      regionFilter: regionRule.regionFilter,
      category: storeView!.category,
      extraActivationQuantity: 4,
    });
    const afterCombinedRule = store.consumerFeed([], new Date(), "specificity-feed-user").find((row) => row.id === couponPublicId);
    expect(afterCombinedRule?.remaining_quantity).toBe(7);

    upsertRule(store, {
      storePublicId: DEMO_STORE_ID,
      extraActivationQuantity: 1,
    });
    const afterStoreRule = store.consumerFeed([], new Date(), "specificity-feed-user").find((row) => row.id === couponPublicId);
    expect(afterStoreRule?.remaining_quantity).toBe(4);
    expect(store.listCouponDistributionRules()).toHaveLength(4);
    expect(regionRule.publicId).not.toBe(categoryRule.publicId);
  });

  it("lists the selected store's matching region and industry rules in applied priority order", () => {
    const store = new CentralMockStore();
    const storeView = store.listAdminBusinessStoreViews().find(item => item.storePublicId === DEMO_STORE_ID);
    expect(storeView?.dongCode).toBeTruthy();
    const dongCode = storeView!.dongCode!;
    const otherDongCode = getAdminRegions("서울특별시", "강남구").find(region => region.code !== dongCode)?.code;

    const globalRule = upsertRule(store);
    const categoryRule = upsertRule(store, { category: storeView!.category });
    const regionRule = upsertRule(store, {
      regionFilter: toRuleTarget(createDongCouponTarget([dongCode])),
    });
    const combinedRule = upsertRule(store, {
      regionFilter: toRuleTarget(createDongCouponTarget([dongCode])),
      category: storeView!.category,
    });
    const storeRule = upsertRule(store, { storePublicId: DEMO_STORE_ID });
    const unrelatedRule = otherDongCode
      ? upsertRule(store, {
          regionFilter: toRuleTarget(createDongCouponTarget([otherDongCode])),
        })
      : null;

    const matches = store.listApplicableCouponDistributionRulesForStore(DEMO_STORE_ID);
    expect(matches.map(rule => rule.publicId)).toEqual([
      storeRule.publicId,
      combinedRule.publicId,
      regionRule.publicId,
      categoryRule.publicId,
      globalRule.publicId,
    ]);
    if (unrelatedRule) {
      expect(matches.map(rule => rule.publicId)).not.toContain(unrelatedRule.publicId);
    }
  });

  it("uses only server-verified gender and age for Consumer feed, detail, and receiving", () => {
    const store = new CentralMockStore();
    const couponPublicId = createActiveCoupon(store, "demographic-target", 4);
    const rule = upsertRule(store, {
      storePublicId: DEMO_STORE_ID,
      extraActivationQuantity: 3,
      demographicTarget: { gender: "female", ageBands: ["30_39"] },
    });
    const visibleTo = (userId: string) =>
      store.consumerFeed([], new Date(), userId).some(row => row.id === couponPublicId);

    expect(visibleTo(DEMO_USER_ID)).toBe(true);
    expect(store.canConsumerViewCoupon(couponPublicId, DEMO_USER_ID)).toBe(true);
    expect(visibleTo(DEMO_MINOR_USER_ID)).toBe(false);
    expect(visibleTo(DEMO_18_USER_ID)).toBe(false);
    expect(visibleTo(DEMO_UNKNOWN_AGE_USER_ID)).toBe(false);
    expect(visibleTo("client-supplied-female-age-32")).toBe(false);
    expect(() => store.claimCoupon(couponPublicId, DEMO_MINOR_USER_ID, "wrong-gender-claim"))
      .toThrow("현재 인증 정보로는 이 쿠폰을 받을 수 없습니다.");
    expect(() => store.claimCoupon(couponPublicId, "client-supplied-female-age-32", "unverified-claim"))
      .toThrow("현재 인증 정보로는 이 쿠폰을 받을 수 없습니다.");

    const existingClaim = store.claimCoupon(couponPublicId, DEMO_USER_ID, "verified-target-claim").claim;
    upsertRule(store, {
      publicId: rule.publicId,
      storePublicId: rule.storePublicId,
      regionFilter: rule.regionFilter,
      category: rule.category,
      subcategory: rule.subcategory,
      extraActivationQuantity: rule.extraActivationQuantity,
      deliveryRegion: rule.deliveryRegion,
      demographicTarget: { gender: "all", ageBands: ["18_29"] },
    });

    expect(visibleTo(DEMO_18_USER_ID)).toBe(true);
    expect(visibleTo(DEMO_USER_ID)).toBe(false);
    expect(store.wallet(DEMO_USER_ID).some(claim => claim.id === existingClaim.publicId)).toBe(true);
  });

  it("overrides Consumer delivery region and download capacity without changing Merchant quantity or PIN capacity", () => {
    const store = new CentralMockStore();
    const couponPublicId = createActiveCoupon(store, "consumer-cap", 1);
    const storeDongCode = store.getStore(DEMO_STORE_ID).dongCode;
    expect(storeDongCode).toBeTruthy();
    const otherDongCode = getAdminRegions("서울특별시", "강남구").find((region) => region.code !== storeDongCode)?.code;
    expect(otherDongCode).toBeTruthy();

    upsertRule(store, {
      storePublicId: DEMO_STORE_ID,
      extraActivationQuantity: 2,
      deliveryRegion: toRuleTarget(createDongCouponTarget([otherDongCode!])),
    });

    const outsideFeed = store.consumerFeed([storeDongCode!], new Date(), "region-feed-user");
    const targetedFeed = store.consumerFeed([otherDongCode!], new Date(), "region-feed-user");
    expect(outsideFeed.some((row) => row.id === couponPublicId)).toBe(false);
    expect(targetedFeed.find((row) => row.id === couponPublicId)).toMatchObject({
      targetDongCodes: [otherDongCode],
      remaining_quantity: 5,
    });
    expect(() => store.claimCoupon(couponPublicId, "wrong-region-user", "wrong-region-key", new Date(), storeDongCode!))
      .toThrow("선택한 단일 행정동에서는 받을 수 없는 쿠폰입니다.");

    const claims = Array.from({ length: 5 }, (_, index) => store.claimCoupon(
      couponPublicId,
      `distribution-downloader-${index}`,
      `distribution-claim-${index}`,
      new Date(),
      otherDongCode!,
    ).claim);
    expect(() => store.claimCoupon(couponPublicId, "sixth-downloader", "distribution-claim-sixth", new Date(), otherDongCode!))
      .toThrow("현재 받을 수 없는 쿠폰입니다.");

    const merchantCouponRecord = store.listCoupons(DEMO_STORE_ID).find((coupon) => coupon.publicId === couponPublicId);
    expect(merchantCouponRecord).toMatchObject({ quantity: 1, distributionMultiplier: 3, issuedCount: 5, remaining: 0, usedCount: 0 });
    expect(merchantCouponRecord).not.toHaveProperty("extraActivationQuantity");
    expect(merchantCouponRecord).not.toHaveProperty("deliveryRegion");

    store.redeemCoupon(DEMO_STORE_ID, claims[0]!.publicId, "pin-use-base-limit", "1234");
    expect(store.listCoupons(DEMO_STORE_ID).find((coupon) => coupon.publicId === couponPublicId)).toMatchObject({
      quantity: 1,
      usedCount: 1,
      status: "closed",
      remaining: 0,
    });
    expect(store.consumerFeed([otherDongCode!], new Date(), "after-pin-limit-user").some((row) => row.id === couponPublicId)).toBe(false);
    expect(() => store.claimCoupon(couponPublicId, "after-pin-limit-user", "after-pin-limit-key", new Date(), otherDongCode!))
      .toThrow("현재 받을 수 없는 쿠폰입니다.");
    expect(() => store.redeemCoupon(DEMO_STORE_ID, claims[1]!.publicId, "pin-use-after-base-limit", "1234"))
      .toThrow("쿠폰이 활성 상태가 아닙니다.");
  });

  it("provides Admin CRUD in Preview and fails closed in production", async () => {
    const admin = makeAdminCaller();
    const created = await admin.upsertCouponDistributionRule({
      storePublicId: null,
      regionFilter: toRuleTarget(createNationwideCouponTarget()),
      category: null,
      subcategory: null,
      extraActivationQuantity: 4,
      deliveryRegion: toRuleTarget(createNationwideCouponTarget()),
      demographicTarget: { gender: "female", ageBands: ["30_39"] },
    });
    expect(created.extraActivationQuantity).toBe(4);
    expect(created.demographicTarget).toEqual({ gender: "female", ageBands: ["30_39"] });
    expect(await admin.couponDistributionRules()).toEqual([created]);
    expect(await admin.couponDistributionRulesForStore({ storePublicId: DEMO_STORE_ID })).toEqual([created]);
    expect(await admin.deleteCouponDistributionRule({ publicId: created.publicId })).toEqual({ publicId: created.publicId, deleted: true });
    expect(await admin.couponDistributionRules()).toEqual([]);

    vi.stubEnv("NODE_ENV", "production");
    await expect(admin.couponDistributionRules()).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(admin.couponDistributionRulesForStore({ storePublicId: DEMO_STORE_ID })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(admin.upsertCouponDistributionRule({
      storePublicId: null,
      regionFilter: toRuleTarget(createNationwideCouponTarget()),
      category: null,
      subcategory: null,
      extraActivationQuantity: 1,
      deliveryRegion: toRuleTarget(createNationwideCouponTarget()),
    })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
