import { describe, expect, it } from "vitest";
import {
  applyBulkVisitToCoupons,
  meetingBulkVisitKey,
  type MeetingBulkVisitAuth,
} from "./meeting-bulk-visit";

const auth: MeetingBulkVisitAuth = {
  meetingId: 42,
  store: "그레이스 커피",
  verifiedAt: "2026.10.08 18:20",
  memberCount: 3,
  verifiedBy: "모임장",
};

const coupon = (store: string, status = "ACTIVE") => ({
  userCouponId: `${store}-${status}`,
  coupon: { store },
  status,
});

describe("meeting bulk visit", () => {
  it("creates a stable localStorage key per meeting", () => {
    expect(meetingBulkVisitKey(42)).toBe("dangam_meeting_bulk_visit_42");
  });

  it("moves every coupon for the verified store to USED", () => {
    const result = applyBulkVisitToCoupons(
      [coupon("그레이스 커피"), coupon("그레이스 커피"), coupon("오후의 식탁")],
      auth,
    );

    expect(result.matched).toHaveLength(2);
    expect(result.remaining).toHaveLength(1);
    expect(result.used).toEqual([
      expect.objectContaining({
        status: "USED",
        usedAt: auth.verifiedAt,
        bulkVisitVerified: true,
      }),
      expect.objectContaining({
        status: "USED",
        usedAt: auth.verifiedAt,
        bulkVisitVerified: true,
      }),
    ]);
  });

  it("does not change coupons from another store", () => {
    const source = [coupon("오후의 식탁")];
    const result = applyBulkVisitToCoupons(source, auth);

    expect(result.matched).toHaveLength(0);
    expect(result.remaining).toEqual(source);
    expect(result.used).toEqual([]);
  });
});
