export type MeetingBulkVisitAuth = {
  meetingId: number;
  store: string;
  verifiedAt: string;
  memberCount: number;
  verifiedBy: string;
};

export type BulkVisitCouponRecord = {
  coupon: { store: string };
  status: string;
  usedAt?: string;
  bulkVisitVerified?: boolean;
};

export const meetingBulkVisitKey = (meetingId: number) =>
  `dangam_meeting_bulk_visit_${meetingId}`;

export function applyBulkVisitToCoupons<T extends BulkVisitCouponRecord>(
  records: readonly T[],
  auth: MeetingBulkVisitAuth,
  fallbackUsedAt = new Date().toLocaleString("ko-KR", {
    dateStyle: "medium",
    timeStyle: "short",
  }),
) {
  const matched = records.filter((record) => record.coupon.store === auth.store);
  const remaining = records.filter((record) => record.coupon.store !== auth.store);
  const usedAt = auth.verifiedAt || fallbackUsedAt;
  const used = matched.map((record) => ({
    ...record,
    status: "USED" as const,
    usedAt,
    bulkVisitVerified: true as const,
  }));

  return { matched, remaining, used };
}
