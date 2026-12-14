import { describe, expect, it } from "vitest";
import { homeCouponFeedEmptyState, isConsumerHomeAdultContentVisible, selectHomeCouponFeed } from "./home-coupon-feed";

const rootCoupons = [{ id: "root-coupon" }];
const localPreviewCoupons = [{ id: "local-preview-coupon" }];
const remoteCoupons = [{ id: "remote-coupon" }];

function source(overrides: Partial<Parameters<typeof selectHomeCouponFeed<{ id: string }>>[0]> = {}) {
  return selectHomeCouponFeed({
    centralPreviewConfigured: false,
    centralCoupons: rootCoupons,
    previewDemoActive: false,
    previewCoupons: localPreviewCoupons,
    remoteCoupons,
    ...overrides,
  });
}

describe("Consumer Home coupon feed source", () => {
  it("uses Root Central coupons in Demo when Central Preview is configured", () => {
    expect(source({ centralPreviewConfigured: true, previewDemoActive: true })).toEqual(rootCoupons);
  });

  it("does not mask an empty configured Root feed with local demo samples", () => {
    expect(source({ centralPreviewConfigured: true, centralCoupons: [], previewDemoActive: true })).toEqual([]);
  });

  it("preserves the existing local Preview sample when no Central URL is configured", () => {
    expect(source({ previewDemoActive: true })).toEqual(localPreviewCoupons);
  });

  it("uses the region-filtered remote feed when the unconfigured Root list is empty", () => {
    expect(source()).toEqual(rootCoupons);
    expect(source({ centralCoupons: [] })).toEqual(remoteCoupons);
  });

  it("uses only the authenticated remote database feed on the staging host", () => {
    expect(source({
      preferRemoteCoupons: true,
      centralPreviewConfigured: true,
      previewDemoActive: true,
    })).toEqual(remoteCoupons);
  });

});

describe("Consumer Home staging adult visibility", () => {
  it("uses the selected adult mode only on staging and preserves server verification elsewhere", () => {
    expect(isConsumerHomeAdultContentVisible({ serverVerifiedAdult: false, isStagingHost: true, stagingMode: "consumer_adult" })).toBe(true);
    expect(isConsumerHomeAdultContentVisible({ serverVerifiedAdult: false, isStagingHost: true, stagingMode: "consumer_minor" })).toBe(false);
    expect(isConsumerHomeAdultContentVisible({ serverVerifiedAdult: false, isStagingHost: false, stagingMode: "consumer_adult" })).toBe(false);
    expect(isConsumerHomeAdultContentVisible({ serverVerifiedAdult: true, isStagingHost: false, stagingMode: null })).toBe(true);
  });
});

describe("Consumer Home coupon feed empty state", () => {
  it("shows a loading message while the staging database feed is pending", () => {
    expect(homeCouponFeedEmptyState({ centralPreviewConfigured: false, error: null, sortTab: "인기", isLoading: true })).toEqual({
      title: "기존 쿠폰을 불러오는 중입니다.",
      description: "잠시만 기다려 주세요.",
    });
  });

  it("distinguishes a failed Central Preview request from a genuinely empty feed", () => {
    expect(homeCouponFeedEmptyState({ centralPreviewConfigured: true, error: "network failure", sortTab: "인기" })).toEqual({
      title: "중앙 Preview 쿠폰 피드를 불러오지 못했습니다.",
      description: "연동 상태를 확인한 뒤 다시 시도해 주세요.",
    });
    expect(homeCouponFeedEmptyState({ centralPreviewConfigured: true, error: null, sortTab: "인기" })).toEqual({
      title: "아직 등록된 쿠폰이 없습니다",
      description: "다른 지역이나 업종을 둘러보세요.",
    });
  });

  it("shows a normal empty state for a successful empty feed and keeps a production 503 as an inline error", () => {
    expect(homeCouponFeedEmptyState({ centralPreviewConfigured: false, error: null, sortTab: "인기" })).toEqual({
      title: "아직 등록된 쿠폰이 없습니다",
      description: "다른 지역이나 업종을 둘러보세요.",
    });
    expect(homeCouponFeedEmptyState({ centralPreviewConfigured: false, error: "503 SERVICE_UNAVAILABLE", sortTab: "인기" })).toEqual({
      title: "쿠폰을 불러오지 못했습니다.",
      description: "연결 상태를 확인한 뒤 다시 시도해 주세요.",
    });
  });

  it("preserves the special five-day deadline empty state", () => {
    expect(homeCouponFeedEmptyState({ centralPreviewConfigured: false, error: null, sortTab: "마감" })).toEqual({
      title: "마감 5일 이내 쿠폰이 없습니다.",
      description: "발행 중이며 5일 안에 종료되는 쿠폰만 표시합니다.",
    });
  });
});
