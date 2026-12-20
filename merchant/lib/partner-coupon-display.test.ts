import { describe, expect, it } from "vitest";
import { formatCouponEndDate, formatPartnerRegionLabel, formatSpecialCouponCutoff } from "./partner-coupon-display";

describe("partner coupon consumer display", () => {
  const now = new Date("2026-10-17T02:00:00.000Z"); // 11:00 in Asia/Seoul

  it("shows only the partner-provided coupon end date", () => {
    expect(formatCouponEndDate("2026-10-25T00:00:00.000Z")).toBe("2026.10.25까지");
    expect(formatCouponEndDate(undefined)).toBe("종료일 확인 중");
  });

  it("reduces consumer addresses to a short region label", () => {
    expect(formatPartnerRegionLabel("경기도 군포시 산본동 123-4", "산본점")).toBe("산본");
    expect(formatPartnerRegionLabel("서울특별시 강남구", "역삼")).toBe("역삼");
    expect(formatPartnerRegionLabel("역삼", "서울특별시 강남구")).toBe("역삼");
    expect(formatPartnerRegionLabel("서울특별시 강남구 역삼로 123")).toBe("강남");
    expect(formatPartnerRegionLabel("지역 정보 없음")).toBe("");
  });

  it("uses the partner special cutoff date and time in Korea time", () => {
    expect(formatSpecialCouponCutoff("2026-10-17", "18:30", now)).toBe("오늘 18:30까지");
    expect(formatSpecialCouponCutoff("2026-10-18", "20:00", now)).toBe("내일 20:00까지");
    expect(formatSpecialCouponCutoff("2026-10-19", "09:15", now)).toBe("10월 19일 09:15까지");
  });

  it("does not invent a time when the partner cutoff is absent or malformed", () => {
    expect(formatSpecialCouponCutoff("2026-10-18", undefined, now)).toBe("2026.10.18까지");
    expect(formatSpecialCouponCutoff("2026-10-18", "25:90", now)).toBe("2026.10.18까지");
  });
});
