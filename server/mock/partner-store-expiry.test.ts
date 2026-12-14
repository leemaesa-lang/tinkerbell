import { afterEach, describe, expect, it, vi } from "vitest";
import { findAdminRegionCode } from "../../packages/region-picker/src/regions";
import { centralStore, couponExpiryAt } from "./central-store";

const REGION_DONG_CODE = findAdminRegionCode("서울특별시", "강남구", "역삼1동")
  ?? (() => { throw new Error("공식 행정동 코드 fixture를 찾을 수 없습니다."); })();
const REGION_TARGET = {
  targetMode: "region" as const,
  targetScope: "dong" as const,
  targetAreaLevel: null,
  targetDistrictCode: null,
  targetDongCodes: [REGION_DONG_CODE],
};
const dayAfterKst = (dateKey: string) => {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1, -9));
};
function freezeNow(date: Date): void {
  vi.useFakeTimers();
  vi.setSystemTime(date);
}
afterEach(() => {
  vi.useRealTimers();
  centralStore.resetDemoData();
});

describe("Consumer partner-store KST expiry", () => {
  it("hides an otherwise active always-advertised meetup after its end date in Korea", () => {
    const beforeKoreaMidnight = new Date("2026-10-23T14:59:59.999Z");
    freezeNow(beforeKoreaMidnight);
    centralStore.resetDemoData();
    const afterKoreaMidnight = new Date("2026-10-23T15:00:00.001Z");
    const storePublicId = `partner-expiry-${crypto.randomUUID()}`;
    centralStore.recordPreviewSubscriptionPayment({ ownerApp: "merchant", ownerId: storePublicId, storePublicId, idempotencyKey: `paid:${crypto.randomUUID()}` }, beforeKoreaMidnight);
    const coupon = centralStore.createCoupon({
      storePublicId,
      idempotencyKey: `partner-expiry-${crypto.randomUUID()}`,
      title: "KST 만료 경계 모임 혜택",
      description: "한국 날짜 기준 만료 검증",
      couponType: "meetup",
      discountMode: "service",
      discountValue: 0,
      originalPrice: 5000,
      serviceGift: "테스트 혜택",
      startsOn: "2026-10-22",
      endsOn: "2026-10-23",
      quantity: 1,
      ...REGION_TARGET,
      alwaysActive: true,
    }).coupon;
    const activeCoupon = centralStore.setCouponStatus(coupon.publicId, "active", "business-rest", beforeKoreaMidnight);

    expect(activeCoupon.alwaysActive).toBe(true);
    expect(couponExpiryAt(activeCoupon).getTime()).toBeGreaterThan(afterKoreaMidnight.getTime());
    expect(centralStore.listConsumerPartnerStores([REGION_DONG_CODE], afterKoreaMidnight).some((store) => store.storePublicId === activeCoupon.storePublicId)).toBe(false);
  });

  it("shows a date-only partner coupon at KST midnight without waiting for UTC midnight", () => {
    const atKoreaMidnight = new Date("2026-10-24T15:00:00.000Z");
    freezeNow(atKoreaMidnight);
    centralStore.resetDemoData();
    const storePublicId = `partner-start-kst-${crypto.randomUUID()}`;
    centralStore.recordPreviewSubscriptionPayment({ ownerApp: "merchant", ownerId: storePublicId, storePublicId, idempotencyKey: "paid-for-kst-start" }, atKoreaMidnight);
    const coupon = centralStore.createCoupon({
      storePublicId,
      idempotencyKey: "coupon-starts-today-kst",
      title: "KST 자정 시작 검증",
      description: "오늘 시작하는 모임 혜택",
      couponType: "meetup",
      discountMode: "service",
      discountValue: 0,
      originalPrice: 5000,
      serviceGift: "테스트 혜택",
      startsOn: "2026-10-25",
      endsOn: "2026-10-25",
      quantity: 1,
      ...REGION_TARGET,
      alwaysActive: true,
    }).coupon;
    centralStore.setCouponStatus(coupon.publicId, "active", "business-rest", atKoreaMidnight);

    expect(atKoreaMidnight.getTime()).toBeLessThan(Date.parse("2026-10-25T00:00:00.000Z"));
    expect(centralStore.listConsumerPartnerStores([REGION_DONG_CODE], atKoreaMidnight).some(store => store.storePublicId === storePublicId)).toBe(true);
  });

  it("keeps always advertising active through a paid period and seven-day grace after a failed renewal", () => {
    const paidAt = new Date("2026-10-23T02:00:00.000Z");
    freezeNow(paidAt);
    centralStore.resetDemoData();
    const storePublicId = `partner-failure-${crypto.randomUUID()}`;
    const failedAt = new Date("2026-10-23T03:00:00.000Z");
    centralStore.recordPreviewSubscriptionPayment({ ownerApp: "merchant", ownerId: storePublicId, storePublicId, idempotencyKey: "paid-before-failure" }, paidAt);
    const coupon = centralStore.createCoupon({
      storePublicId,
      idempotencyKey: "always-ad-before-failure",
      title: "미납 해제 검증 모임 혜택",
      description: "구독 미납 시 노출 해제",
      couponType: "meetup",
      discountMode: "service",
      discountValue: 0,
      originalPrice: 5000,
      serviceGift: "테스트 혜택",
      startsOn: "2026-10-20",
      endsOn: "2026-12-30",
      quantity: 1,
      ...REGION_TARGET,
      alwaysActive: true,
    }).coupon;
    centralStore.setCouponStatus(coupon.publicId, "active", "business-rest", paidAt);
    expect(centralStore.listConsumerPartnerStores([REGION_DONG_CODE], paidAt).some(store => store.storePublicId === storePublicId)).toBe(true);

    const failed = centralStore.recordPreviewSubscriptionPaymentFailed({ ownerApp: "merchant", ownerId: storePublicId, storePublicId, idempotencyKey: "failed-renewal" }, failedAt);
    expect(failed.status).toBe("active");
    expect(centralStore.listCoupons(storePublicId).find(item => item.publicId === coupon.publicId)?.alwaysActive).toBe(true);
    expect(centralStore.listConsumerPartnerStores([REGION_DONG_CODE], failedAt).some(store => store.storePublicId === storePublicId)).toBe(true);
    expect(centralStore.listAppNotifications("merchant", storePublicId).some(item => item.type === "payment_failed" && item.mandatory)).toBe(true);

    const afterPaidPeriod = dayAfterKst(failed.currentPeriodEndsOn);
    expect(centralStore.processDueSubscriptionNotifications(afterPaidPeriod)).toEqual({ remindersSent: 0, expired: 0 });
    const pastDue = centralStore.getPreviewSubscription("merchant", storePublicId, afterPaidPeriod)!;
    expect(pastDue).toMatchObject({ status: "past_due", graceEndsOn: "2026-11-30" });
    expect(centralStore.listCoupons(storePublicId).find(item => item.publicId === coupon.publicId)?.alwaysActive).toBe(true);
    expect(centralStore.listConsumerPartnerStores([REGION_DONG_CODE], afterPaidPeriod).some(store => store.storePublicId === storePublicId)).toBe(true);

    const afterGrace = dayAfterKst(pastDue.graceEndsOn!);
    expect(centralStore.processDueSubscriptionNotifications(afterGrace)).toEqual({ remindersSent: 0, expired: 1 });
    expect(centralStore.processDueSubscriptionNotifications(afterGrace)).toEqual({ remindersSent: 0, expired: 0 });
    expect(centralStore.listCoupons(storePublicId).find(item => item.publicId === coupon.publicId)?.alwaysActive).toBe(false);
    expect(centralStore.listConsumerPartnerStores([REGION_DONG_CODE], afterGrace).some(store => store.storePublicId === storePublicId)).toBe(false);
  });

  it("sends one reminder five days before and on the end date, then expires and disables advertising", () => {
    const paidAt = new Date("2026-10-20T03:00:00.000Z");
    freezeNow(paidAt);
    centralStore.resetDemoData();
    const storePublicId = `partner-scheduler-${crypto.randomUUID()}`;
    centralStore.recordPreviewSubscriptionPayment({ ownerApp: "merchant", ownerId: storePublicId, storePublicId, idempotencyKey: "scheduler-paid" }, paidAt);
    const coupon = centralStore.createCoupon({
      storePublicId,
      idempotencyKey: "scheduler-always-ad",
      title: "정기 구독 만료 검증 모임 혜택",
      description: "종료 알림과 광고 중지 검증",
      couponType: "meetup",
      discountMode: "service",
      discountValue: 0,
      originalPrice: 5000,
      serviceGift: "테스트 혜택",
      startsOn: "2026-10-20",
      endsOn: "2026-12-20",
      quantity: 1,
      ...REGION_TARGET,
      alwaysActive: true,
    }).coupon;
    centralStore.setCouponStatus(coupon.publicId, "active", "business-rest", paidAt);

    const fiveDaysBefore = new Date("2026-11-15T03:00:00.000Z");
    expect(centralStore.processDueSubscriptionNotifications(fiveDaysBefore)).toEqual({ remindersSent: 1, expired: 0 });
    expect(centralStore.processDueSubscriptionNotifications(fiveDaysBefore)).toEqual({ remindersSent: 0, expired: 0 });
    for (const date of ["2026-11-16T03:00:00.000Z", "2026-11-17T03:00:00.000Z", "2026-11-18T03:00:00.000Z", "2026-11-19T03:00:00.000Z"]) {
      expect(centralStore.processDueSubscriptionNotifications(new Date(date))).toEqual({ remindersSent: 1, expired: 0 });
      expect(centralStore.processDueSubscriptionNotifications(new Date(date))).toEqual({ remindersSent: 0, expired: 0 });
    }
    const endDate = new Date("2026-11-20T03:00:00.000Z");
    expect(centralStore.processDueSubscriptionNotifications(endDate)).toEqual({ remindersSent: 1, expired: 0 });
    expect(centralStore.processDueSubscriptionNotifications(endDate)).toEqual({ remindersSent: 0, expired: 0 });
    const dayAfter = new Date("2026-11-20T15:00:00.000Z");
    expect(centralStore.processDueSubscriptionNotifications(dayAfter)).toEqual({ remindersSent: 0, expired: 0 });
    expect(centralStore.getPreviewSubscription("merchant", storePublicId)?.status).toBe("past_due");
    expect(centralStore.listCoupons(storePublicId).find(item => item.publicId === coupon.publicId)?.alwaysActive).toBe(true);
    const graceEndsOn = centralStore.getPreviewSubscription("merchant", storePublicId)?.graceEndsOn;
    expect(graceEndsOn).toBe("2026-11-27");
    const afterGrace = dayAfterKst(graceEndsOn!);
    expect(centralStore.processDueSubscriptionNotifications(afterGrace)).toEqual({ remindersSent: 0, expired: 1 });
    expect(centralStore.processDueSubscriptionNotifications(afterGrace)).toEqual({ remindersSent: 0, expired: 0 });
    expect(centralStore.getPreviewSubscription("merchant", storePublicId)?.status).toBe("expired");
    expect(centralStore.listCoupons(storePublicId).find(item => item.publicId === coupon.publicId)?.alwaysActive).toBe(false);
    const notices = centralStore.listAppNotifications("merchant", storePublicId);
    expect(notices.filter(item => item.type === "subscription_reminder" && item.mandatory)).toHaveLength(6);
    expect(notices.some(item => item.type === "subscription_expired" && item.mandatory)).toBe(true);
  });
});
