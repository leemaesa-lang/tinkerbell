import { and, asc, desc, eq, gte, inArray, like, or, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { adminProcedure, router } from "./_core/trpc";
import { businessAccounts, businessCouponWalletLedger, businessWalletBalances, consumerAppNotifications, couponClaims, coupons, stores, users } from "../drizzle/schema";
import { requireDatabase } from "./business/access";
import { writeAuditEvent } from "./business/audit";
import { isAdultCouponReviewCategory, requiresAdultOnlyCouponReview, requiresHeadquartersCouponReview } from "../../shared/coupon-moderation-policy";
import { couponUnredeemedHoldKrw, isAdultReviewOverdue } from "../../shared/coupon-lifecycle";
import { newPublicId } from "./business/security";

const publicId = z.string().uuid();
const reviewInput = z.object({
  couponPublicId: publicId,
  reviewType: z.literal("headquarters_free"),
  decision: z.enum(["approve", "reject"]),
  reason: z.string().trim().max(300).optional(),
});
const couponAdminStatusInput = z.object({ couponPublicId: publicId, action: z.enum(["pause", "resume", "cancel"]) });

const safeCouponColumns = {
  publicId: coupons.publicId,
  storePublicId: stores.publicId,
  storeName: stores.name,
  storeCategory: stores.category,
  businessName: businessAccounts.businessName,
  title: coupons.title,
  description: coupons.description,
  couponType: coupons.couponType,
  discountMode: coupons.discountMode,
  discountValue: coupons.discountValue,
  originalPrice: coupons.originalPrice,
  serviceGift: coupons.serviceGift,
  startsOn: coupons.startsOn,
  endsOn: coupons.endsOn,
  quantity: coupons.quantity,
  distributionMultiplier: coupons.distributionMultiplier,
  issuedCount: coupons.issuedCount,
  redeemedCount: coupons.redeemedCount,
  remaining: coupons.remaining,
  status: coupons.status,
  isAdultOnly: coupons.isAdultOnly,
  adultApprovalStatus: coupons.adultApprovalStatus,
  adultApprovalRejectionReason: coupons.adultApprovalRejectionReason,
  adultApprovalReviewedAt: coupons.adultApprovalReviewedAt,
  freeDistributionMode: coupons.freeDistributionMode,
  freeDistributionStatus: coupons.freeDistributionStatus,
  freeDistributionRejectionReason: coupons.freeDistributionRejectionReason,
  freeDistributionReviewedAt: coupons.freeDistributionReviewedAt,
  createdAt: coupons.createdAt,
  adultReviewDueAt: coupons.adultReviewDueAt,
  adminPausedAt: coupons.adminPausedAt,
  minorRestricted: coupons.minorRestricted,
};

function joinedQuery(db: Awaited<ReturnType<typeof requireDatabase>>) {
  return db.select(safeCouponColumns)
    .from(coupons)
    .innerJoin(stores, and(eq(coupons.storeId, stores.id), eq(coupons.accountId, stores.accountId)))
    .innerJoin(businessAccounts, eq(stores.accountId, businessAccounts.id));
}

function seoulDateKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const year = parts.find(part => part.type === "year")?.value;
  const month = parts.find(part => part.type === "month")?.value;
  const day = parts.find(part => part.type === "day")?.value;
  return year && month && day ? `${year}-${month}-${day}` : "";
}

export const adminCouponsRouter = router({
  storeOptions: adminProcedure.input(z.object({
    search: z.string().trim().max(120).optional(),
    limit: z.number().int().min(1).max(500).default(200),
  })).query(async ({ input }) => {
    const db = await requireDatabase();
    const query = input.search
      ? `%${input.search.replace(/[\\%_]/g, "\\$&")}%`
      : null;
    return db.select({
      storePublicId: stores.publicId,
      storeName: stores.name,
      businessName: businessAccounts.businessName,
      dongCode: stores.dongCode,
      category: stores.category,
      verificationStatus: businessAccounts.verificationStatus,
    }).from(stores).innerJoin(businessAccounts, eq(stores.accountId, businessAccounts.id))
      .where(query ? or(like(stores.name, query), like(businessAccounts.businessName, query)) : undefined)
      .orderBy(asc(businessAccounts.businessName), asc(stores.name))
      .limit(input.limit);
  }),

  list: adminProcedure.query(async () => {
    const db = await requireDatabase();
    return joinedQuery(db).orderBy(desc(coupons.createdAt));
  }),

  clearAdultReview: adminProcedure.input(z.object({ couponPublicId: publicId })).mutation(async ({ ctx, input }) => {
    const db = await requireDatabase();
    return db.transaction(async tx => {
      const [record] = await tx.select({ coupon: coupons, store: stores })
        .from(coupons).innerJoin(stores, and(eq(coupons.storeId, stores.id), eq(coupons.accountId, stores.accountId)))
        .where(eq(coupons.publicId, input.couponPublicId)).limit(1).for("update");
      if (!record) throw new TRPCError({ code: "NOT_FOUND", message: "쿠폰을 찾을 수 없습니다." });
      const { coupon, store } = record;
      if (!isAdultCouponReviewCategory(store.category)
        || coupon.status !== "active" || coupon.adminPausedAt || coupon.adultApprovalStatus !== "pending_approval") {
        throw new TRPCError({ code: "CONFLICT", message: "활성 상태의 성인 업종 사후 검토 대기 쿠폰만 완료 처리할 수 있습니다." });
      }
      const now = new Date();
      await tx.update(coupons).set({
        adultApprovalStatus: "approved",
        adultApprovalReviewedAt: now,
        adultApprovalReviewedByUserId: ctx.user.id,
        updatedByUserId: ctx.user.id,
      }).where(and(eq(coupons.id, coupon.id), eq(coupons.adultApprovalStatus, "pending_approval"), eq(coupons.status, "active")));
      await writeAuditEvent(tx as never, ctx.user.id, store.accountId, store.id, "coupon.adult_post_review_cleared", "coupon", coupon.publicId, {
        liveAt: coupon.liveAt?.toISOString() ?? null,
        reviewDueAt: coupon.adultReviewDueAt?.toISOString() ?? null,
        reviewedAt: now.toISOString(),
      });
      return { couponPublicId: coupon.publicId, adultApprovalStatus: "approved" as const, reviewedAt: now };
    });
  }),

  pendingReviews: adminProcedure.query(async () => {
    const db = await requireDatabase();
    const rows = await joinedQuery(db).where(or(
      and(eq(coupons.adultApprovalStatus, "pending_approval"), eq(coupons.status, "active")),
      and(inArray(coupons.freeDistributionMode, ["hq", "hq_review"]), eq(coupons.freeDistributionStatus, "pending_review")),
    )).orderBy(asc(coupons.createdAt));
    return rows.flatMap(row => {
      const reviews: Array<{ reviewType: "adult" | "headquarters_free" }> = [];
      if (requiresAdultOnlyCouponReview(isAdultCouponReviewCategory(row.storeCategory))
        && row.adultApprovalStatus === "pending_approval" && row.status === "active") {
        reviews.push({ reviewType: "adult" });
      }
      if (requiresHeadquartersCouponReview(row.couponType, row.freeDistributionMode) && row.freeDistributionStatus === "pending_review") {
        reviews.push({ reviewType: "headquarters_free" });
      }
      return reviews.map(review => ({ ...row, ...review, adultReviewOverdue: review.reviewType === "adult" && isAdultReviewOverdue(row.adultReviewDueAt) }));
    });
  }),


  setCouponStatus: adminProcedure.input(couponAdminStatusInput).mutation(async ({ ctx, input }) => {
    const db = await requireDatabase();
    return db.transaction(async tx => {
      const [record] = await tx.select({ coupon: coupons, store: stores })
        .from(coupons).innerJoin(stores, and(eq(coupons.storeId, stores.id), eq(coupons.accountId, stores.accountId)))
        .where(eq(coupons.publicId, input.couponPublicId)).limit(1).for("update");
      if (!record) throw new TRPCError({ code: "NOT_FOUND", message: "쿠폰을 찾을 수 없습니다." });
      const { coupon, store } = record;
      const now = new Date();
      if (input.action === "pause") {
        if (coupon.status !== "active" || coupon.adminPausedAt) throw new TRPCError({ code: "CONFLICT", message: "활성 상태인 쿠폰만 관리자 일시 중지할 수 있습니다." });
        await tx.update(coupons).set({ status: "paused", adminPausedAt: now, updatedByUserId: ctx.user.id }).where(eq(coupons.id, coupon.id));
        const claimRows = await tx.select({ openId: users.openId }).from(couponClaims)
          .innerJoin(users, eq(couponClaims.consumerUserId, users.id))
          .where(and(eq(couponClaims.couponId, coupon.id), eq(couponClaims.status, "available")));
        const recipients = [...new Set(claimRows.map(row => row.openId))];
        for (const openId of recipients) {
          await tx.insert(consumerAppNotifications).values({
            publicId: newPublicId(), userOpenId: openId, audience: "consumer", type: "coupon.admin_paused", mandatory: true,
            title: "쿠폰 사용이 일시 중지되었습니다", body: "관리자 조치로 쿠폰의 신규 다운로드와 사용이 일시 중지되었습니다.",
            referenceId: coupon.publicId, idempotencyKey: `coupon:${coupon.publicId}:admin_pause:${openId}`,
          });
        }
      } else if (input.action === "resume") {
        if (coupon.status !== "paused" || !coupon.adminPausedAt) throw new TRPCError({ code: "CONFLICT", message: "관리자가 일시 중지한 쿠폰만 다시 활성화할 수 있습니다." });
        if (coupon.endsOn.toISOString().slice(0, 10) < seoulDateKey() || coupon.redeemedCount >= coupon.quantity) {
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "종료됐거나 PIN 사용 한도가 소진된 쿠폰은 재개할 수 없습니다." });
        }
        await tx.update(coupons).set({ status: "active", adminPausedAt: null, updatedByUserId: ctx.user.id }).where(eq(coupons.id, coupon.id));
      } else {
        if (coupon.status === "closed" || coupon.status === "ended") throw new TRPCError({ code: "CONFLICT", message: "이미 종료된 쿠폰입니다." });
        const releasedAmount = couponUnredeemedHoldKrw(coupon.walletHeldAmount, coupon.walletSettledAmount, coupon.walletReleasedAmount);
        if (releasedAmount > 0) {
          const [wallet] = await tx.select().from(businessWalletBalances).where(eq(businessWalletBalances.storeId, store.id)).limit(1).for("update");
          if (!wallet || wallet.accountId !== store.accountId || wallet.lockedBalance < releasedAmount) throw new TRPCError({ code: "CONFLICT", message: "쿠폰 예치 지갑 잔액을 안전하게 반환할 수 없습니다." });
          await tx.update(businessWalletBalances).set({
            availableBalance: sql`${businessWalletBalances.availableBalance} + ${releasedAmount}`,
            lockedBalance: sql`${businessWalletBalances.lockedBalance} - ${releasedAmount}`,
          }).where(and(eq(businessWalletBalances.id, wallet.id), gte(businessWalletBalances.lockedBalance, releasedAmount)));
          await tx.insert(businessCouponWalletLedger).values({
            publicId: newPublicId(), accountId: store.accountId, storeId: store.id, couponId: coupon.id,
            actorUserId: ctx.user.id, entryType: "release", amount: releasedAmount, availableDelta: releasedAmount,
            lockedDelta: -releasedAmount, idempotencyKey: `coupon:${coupon.publicId}:release`,
          });
        }
        await tx.update(coupons).set({
          status: "closed", remaining: 0, adminPausedAt: now, walletReleasedAmount: coupon.walletReleasedAmount + releasedAmount,
          updatedByUserId: ctx.user.id,
        }).where(eq(coupons.id, coupon.id));
      }
      await writeAuditEvent(tx as never, ctx.user.id, store.accountId, store.id, `coupon.admin_${input.action}`, "coupon", coupon.publicId, { from: coupon.status, releasedAmount: input.action === "cancel" ? couponUnredeemedHoldKrw(coupon.walletHeldAmount, coupon.walletSettledAmount, coupon.walletReleasedAmount) : 0 });
      return { couponPublicId: coupon.publicId, status: input.action === "pause" ? "paused" : input.action === "cancel" ? "closed" : "active" };
    });
  }),

  review: adminProcedure.input(reviewInput).mutation(async ({ ctx, input }) => {
    const reason = input.reason?.trim() ?? "";
    if (input.decision === "reject" && !reason) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "반려 사유를 입력해 주세요." });
    }
    const db = await requireDatabase();
    return db.transaction(async tx => {
      const [record] = await tx.select({ coupon: coupons, store: stores })
        .from(coupons)
        .innerJoin(stores, and(eq(coupons.storeId, stores.id), eq(coupons.accountId, stores.accountId)))
        .where(eq(coupons.publicId, input.couponPublicId))
        .limit(1)
        .for("update");
      if (!record) throw new TRPCError({ code: "NOT_FOUND", message: "쿠폰을 찾을 수 없습니다." });
      const { coupon, store } = record;
      const now = new Date();
      let update: Partial<typeof coupons.$inferInsert>;
      let action: string;

      if (!requiresHeadquartersCouponReview(coupon.couponType, coupon.freeDistributionMode) || coupon.freeDistributionStatus !== "pending_review") {
        throw new TRPCError({ code: "CONFLICT", message: "심사 대기 중인 본사 부담 무료 발행 쿠폰이 아닙니다." });
      }
      update = {
        freeDistributionStatus: input.decision === "approve" ? "approved" : "rejected",
        freeDistributionRejectionReason: input.decision === "reject" ? reason : null,
        freeDistributionReviewedAt: now,
        freeDistributionReviewedByUserId: ctx.user.id,
        updatedByUserId: ctx.user.id,
      };
      action = input.decision === "approve" ? "coupon.hq_free_review_approved" : "coupon.hq_free_review_rejected";

      let releasedAmount = 0;
      if (input.decision === "reject") {
        releasedAmount = couponUnredeemedHoldKrw(coupon.walletHeldAmount, coupon.walletSettledAmount, coupon.walletReleasedAmount);
        if (releasedAmount > 0) {
          const [wallet] = await tx.select().from(businessWalletBalances).where(eq(businessWalletBalances.storeId, store.id)).limit(1).for("update");
          if (!wallet || wallet.accountId !== store.accountId || wallet.lockedBalance < releasedAmount) {
            throw new TRPCError({ code: "CONFLICT", message: "쿠폰 예치 지갑 잔액을 안전하게 반환할 수 없습니다." });
          }
          const [walletUpdate] = await tx.update(businessWalletBalances).set({
            availableBalance: sql`${businessWalletBalances.availableBalance} + ${releasedAmount}`,
            lockedBalance: sql`${businessWalletBalances.lockedBalance} - ${releasedAmount}`,
          }).where(and(eq(businessWalletBalances.id, wallet.id), gte(businessWalletBalances.lockedBalance, releasedAmount)));
          if (walletUpdate.affectedRows !== 1) throw new TRPCError({ code: "CONFLICT", message: "쿠폰 예치 지갑 잔액이 변경되었습니다." });
          await tx.insert(businessCouponWalletLedger).values({
            publicId: newPublicId(), accountId: store.accountId, storeId: store.id, couponId: coupon.id,
            actorUserId: ctx.user.id, entryType: "release", amount: releasedAmount,
            availableDelta: releasedAmount, lockedDelta: -releasedAmount,
            idempotencyKey: `coupon:${coupon.publicId}:release`,
          });
        }
        update.status = "closed";
        update.walletReleasedAmount = coupon.walletReleasedAmount + releasedAmount;
        update.remaining = 0;
      }
      await tx.update(coupons).set(update).where(and(eq(coupons.id, coupon.id), eq(coupons.status, coupon.status)));
      await writeAuditEvent(tx as never, ctx.user.id, store.accountId, store.id, action, "coupon", coupon.publicId, {
        reviewType: input.reviewType,
        decision: input.decision,
        reason: input.decision === "reject" ? reason : null,
        releasedAmount,
      });
      return {
        couponPublicId: coupon.publicId,
        reviewType: input.reviewType,
        decision: input.decision,
        status: input.decision === "approve" ? "approved" as const : "rejected" as const,
      };
    });
  }),
});
