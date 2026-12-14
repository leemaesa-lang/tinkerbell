import type { Request } from "express";
import { describe, expect, it } from "vitest";
import { findAdminRegionCode } from "@tinkerbell/region-picker";
import { createDongCouponTarget } from "../../packages/region-picker/src/coupon-target";
import { parseClaimRegionCodes, parseFeedRegionCodes, parsePartnerStoreRegionCodes, sharedCouponFeed } from "./consumer-api";
import { parseBusinessCouponTarget, readConsumerCouponTarget } from "./coupon-region-target";
import { claimSharedCoupon, createSharedDraft, listSharedActive, publishSharedCoupon } from "./shared-coupons";

const storeDongCode = findAdminRegionCode("서울특별시", "강남구", "역삼1동")!;
const TEST_BUSINESS_REGISTRATION_HASH = "a".repeat(64);
const selectedDongCode = findAdminRegionCode("경기도", "군포시", "산본1동")!;
const secondSelectedDongCode = findAdminRegionCode("경기도", "군포시", "산본2동")!;
const outsideDongCode = findAdminRegionCode("서울특별시", "강남구", "역삼2동")!;
const request = (query: Record<string, unknown>, body: unknown = {}) => ({ query, body }) as unknown as Pick<Request, "query" | "body">;

describe("Consumer partner-store region query", () => {
  it("accepts only official canonical ten-digit codes and never expands an empty selection", () => {
    expect(parsePartnerStoreRegionCodes(selectedDongCode)).toEqual({ codes: [selectedDongCode], invalid: false });
    expect(parsePartnerStoreRegionCodes(`${selectedDongCode}, ${secondSelectedDongCode}`)).toEqual({ codes: [selectedDongCode, secondSelectedDongCode], invalid: false });
    expect(parsePartnerStoreRegionCodes("")).toEqual({ codes: [], invalid: false });
    expect(parsePartnerStoreRegionCodes(undefined)).toEqual({ codes: [], invalid: false });
    expect(parsePartnerStoreRegionCodes("11680")).toEqual({ codes: [], invalid: true });
    expect(parsePartnerStoreRegionCodes("__district__:서울특별시:강남구")).toEqual({ codes: [], invalid: true });
    expect(parsePartnerStoreRegionCodes(`${selectedDongCode},bad`)).toEqual({ codes: [], invalid: true });
    expect(parsePartnerStoreRegionCodes([selectedDongCode, secondSelectedDongCode])).toEqual({ codes: [], invalid: true });
  });
});

describe("Consumer special-coupon exact store-dong target", () => {
  it("reads legacy radius records as the exact store dong but rejects them for new writes", () => {
    const legacyRadiusRecord = { targetMode: "store_radius", targetScope: null, targetAreaLevel: null, targetDistrictCode: null, targetDongCodes: [], radiusKm: 5 };
    expect(readConsumerCouponTarget(legacyRadiusRecord, undefined, "special", storeDongCode)).toMatchObject({ targetMode: "region", targetScope: "dong", targetDongCodes: [storeDongCode] });
    expect(readConsumerCouponTarget(legacyRadiusRecord, undefined, "special")).toBeUndefined();
    expect(() => parseBusinessCouponTarget(legacyRadiusRecord, [], "special", storeDongCode)).toThrow();
    expect(() => parseBusinessCouponTarget({ targetMode: "region", targetScope: "dong", targetAreaLevel: null, targetDistrictCode: null, targetDongCodes: [storeDongCode], latitude: 37.5 }, [storeDongCode], "special", storeDongCode)).toThrow();
  });

  it("matches feeds and claims only for the registered store's 10-digit dong", () => {
    const coupon = createSharedDraft("consumer-api-store-dong", {
      serverBusinessRegistrationHash: TEST_BUSINESS_REGISTRATION_HASH,
      title: "매장 행정동 특가",
      couponType: "special",
      discountType: "fixed",
      discountValue: 1_000,
      originalPrice: 5_000,
      quantity: 2,
      startsAt: new Date().toISOString(),
      endsAt: new Date(Date.now() + 86_400_000).toISOString(),
      metadata: {
        couponType: "special",
        storeDongCode,
        couponRegionTarget: createDongCouponTarget([storeDongCode]),
      },
    });
    publishSharedCoupon(coupon.id);

    expect(listSharedActive([storeDongCode]).some(row => row.id === coupon.id)).toBe(true);
    expect(listSharedActive([selectedDongCode]).some(row => row.id === coupon.id)).toBe(false);
    expect(listSharedActive([secondSelectedDongCode]).some(row => row.id === coupon.id)).toBe(false);
    expect(listSharedActive([storeDongCode, selectedDongCode]).some(row => row.id === coupon.id)).toBe(false);
    expect(listSharedActive([]).some(row => row.id === coupon.id)).toBe(false);

    const claimSelection = parseClaimRegionCodes(request({}, { selectedDongCode: storeDongCode }));
    expect(claimSelection).toEqual({ codes: [storeDongCode], invalid: false });
    expect(() => claimSharedCoupon("consumer-api-other-dong-user", coupon.id, { regionCodes: [selectedDongCode] })).toThrowError(expect.objectContaining({ code: "NOT_FOUND" }));
    expect(() => claimSharedCoupon("consumer-api-multi-dong-user", coupon.id, { regionCodes: [storeDongCode, selectedDongCode] })).toThrowError(expect.objectContaining({ code: "NOT_FOUND" }));
    expect(claimSharedCoupon("consumer-api-store-dong-user", coupon.id, { regionCodes: claimSelection.codes }).status).toBe("issued");
    const outsideClaimSelection = parseClaimRegionCodes(request({}, { selectedDongCode: outsideDongCode }));
    expect(() => claimSharedCoupon("consumer-api-outside-user", coupon.id, { regionCodes: outsideClaimSelection.codes })).toThrowError(expect.objectContaining({ code: "NOT_FOUND" }));
    const missingClaimSelection = parseClaimRegionCodes(request({}, {}));
    expect(() => claimSharedCoupon("consumer-api-missing-user", coupon.id, { regionCodes: missingClaimSelection.codes })).toThrowError(expect.objectContaining({ code: "NOT_FOUND" }));
  });

  it("keeps legacy regionCodes query/body fields compatible while preferring selectedDongCode", () => {
    expect(parseFeedRegionCodes({ regionCodes: selectedDongCode })).toEqual({ codes: [selectedDongCode], invalid: false });
    expect(parseClaimRegionCodes(request({}, { regionCodes: selectedDongCode }))).toEqual({ codes: [selectedDongCode], invalid: false });
    expect(parseClaimRegionCodes(request({}, { regionCode: selectedDongCode, selectedDongCode: outsideDongCode }))).toEqual({ codes: [outsideDongCode], invalid: false });
  });
});

describe("Consumer shared feed sorting fields", () => {
  it("projects the explicit issue end and cumulative downloads for the Home sort chips", () => {
    const endsAt = new Date(Date.now() + 3 * 86_400_000).toISOString();
    const coupon = createSharedDraft(`consumer-sort-${crypto.randomUUID()}`, {
      serverBusinessRegistrationHash: TEST_BUSINESS_REGISTRATION_HASH,
      title: "인기·마감 정렬 계약 검증",
      discountType: "fixed",
      discountValue: 2_000,
      originalPrice: 10_000,
      discountedPrice: 8_000,
      quantity: 4,
      startsAt: new Date().toISOString(),
      endsAt,
      metadata: { targetRegionCodes: [selectedDongCode] },
    });
    publishSharedCoupon(coupon.id);
    claimSharedCoupon(`consumer-sort-user-${crypto.randomUUID()}`, coupon.id, { regionCodes: [selectedDongCode] });

    const listed = listSharedActive([selectedDongCode]).find(row => row.id === coupon.id);
    const projected = sharedCouponFeed(listed);

    expect(projected?.issue_ends_at).toBe(endsAt);
    expect(projected?.download_count).toBe(1);
  });
});
