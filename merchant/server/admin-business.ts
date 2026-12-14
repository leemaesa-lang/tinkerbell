import { and, asc, count, desc, eq, or, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  bookings,
  businessAccounts,
  businessStoreCapacityRequests,
  businessSupportTickets,
  couponClaims,
  couponRedemptions,
  stores,
  storeSubscriptions,
} from "../drizzle/schema";
import { adminProcedure, router } from "../../server/_core/trpc";
import { assertStateTransition, requireDatabase } from "./business/access";
import { writeAuditEvent } from "./business/audit";
import { decryptField } from "./business/security";
import { memberBenefitsAdminRouter } from "./member-benefits-admin";

const publicId = z.string().uuid();
const bookingTransitions: Record<string, readonly string[]> = {
  pending: ["approved", "cancelled", "declined"],
  approved: ["visited", "no_show", "cancelled"],
  visited: [],
  no_show: [],
  cancelled: [],
  declined: [],
};
const supportTransitions: Record<string, readonly string[]> = {
  open: ["in_progress", "resolved"],
  in_progress: ["open", "resolved"],
  resolved: ["in_progress"],
};
const subscriptionInput = z.object({
  storePublicId: publicId,
  status: z.enum(["pending", "active", "cancelled", "expired"]),
  currentPeriodStartedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  currentPeriodEndsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  monthlyFeeKrw: z.number().int().min(0).max(1000000).optional(),
});
function dateIsValid(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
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

async function accountStoreCounts(db: Awaited<ReturnType<typeof requireDatabase>>) {
  const rows = await db.select({ accountId: stores.accountId, total: count() }).from(stores).groupBy(stores.accountId);
  return new Map(rows.map(row => [row.accountId, Number(row.total)]));
}

export const adminBusinessRouter = router({
  benefits: memberBenefitsAdminRouter,
  summary: adminProcedure.query(async () => {
    const db = await requireDatabase();
    const [accountRows, storeRows, activeSubscriptions, capacityRequests, pendingBookings, openSupport] = await Promise.all([
      db.select({ total: count() }).from(businessAccounts),
      db.select({ total: count() }).from(stores),
      db.select({ total: count() }).from(storeSubscriptions).where(eq(storeSubscriptions.status, "active")),
      db.select({ total: count() }).from(businessStoreCapacityRequests).where(eq(businessStoreCapacityRequests.status, "pending")),
      db.select({ total: count() }).from(bookings).where(eq(bookings.status, "pending")),
      db.select({ total: count() }).from(businessSupportTickets).where(or(eq(businessSupportTickets.status, "open"), eq(businessSupportTickets.status, "in_progress"))),
    ]);
    return {
      businessAccounts: Number(accountRows[0]?.total ?? 0),
      stores: Number(storeRows[0]?.total ?? 0),
      activeSubscriptions: Number(activeSubscriptions[0]?.total ?? 0),
      pendingCapacityRequests: Number(capacityRequests[0]?.total ?? 0),
      pendingBookings: Number(pendingBookings[0]?.total ?? 0),
      openSupportTickets: Number(openSupport[0]?.total ?? 0),
    };
  }),

  // Aggregate-only counts; protected by the existing HQ admin session and role check.
  // Aggregate-only coupon claims and completed redemption records; admin session required.
  couponSummary: adminProcedure.query(async () => {
    const db = await requireDatabase();
    const asCount = (value: unknown) => {
      const parsed = typeof value === "number"
        ? value
        : typeof value === "string" && /^\d+$/.test(value) ? Number(value) : Number.NaN;
      if (!Number.isSafeInteger(parsed) || parsed < 0) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "쿠폰 합계를 검증하지 못했습니다." });
      }
      return parsed;
    };
    const [claimRows, redemptionRows] = await Promise.all([
      db.select({
        totalClaimCount: count(),
        availableClaimCount: sql<number>`COALESCE(SUM(CASE WHEN ${couponClaims.status} = 'available' THEN 1 ELSE 0 END), 0)`,
        redeemedClaimCount: sql<number>`COALESCE(SUM(CASE WHEN ${couponClaims.status} = 'redeemed' THEN 1 ELSE 0 END), 0)`,
        expiredClaimCount: sql<number>`COALESCE(SUM(CASE WHEN ${couponClaims.status} = 'expired' THEN 1 ELSE 0 END), 0)`,
        closedClaimCount: sql<number>`COALESCE(SUM(CASE WHEN ${couponClaims.status} = 'closed' THEN 1 ELSE 0 END), 0)`,
        returnedClaimCount: sql<number>`COALESCE(SUM(CASE WHEN ${couponClaims.status} = 'returned' THEN 1 ELSE 0 END), 0)`,
      }).from(couponClaims),
      db.select({ completedRedemptionCount: count() }).from(couponRedemptions),
    ]);
    const claims = claimRows[0];
    const redemptions = redemptionRows[0];
    const payload = {
      totalClaimCount: asCount(claims?.totalClaimCount),
      availableClaimCount: asCount(claims?.availableClaimCount),
      redeemedClaimCount: asCount(claims?.redeemedClaimCount),
      expiredClaimCount: asCount(claims?.expiredClaimCount),
      closedClaimCount: asCount(claims?.closedClaimCount),
      returnedClaimCount: asCount(claims?.returnedClaimCount),
      completedRedemptionCount: asCount(redemptions?.completedRedemptionCount),
    };
    if (payload.availableClaimCount + payload.redeemedClaimCount + payload.expiredClaimCount
      + payload.closedClaimCount + payload.returnedClaimCount !== payload.totalClaimCount) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "쿠폰 상태별 합계가 전체 발급 합계와 일치하지 않습니다." });
    }
    return payload;
  }),

  storeSummary: adminProcedure.query(async () => {
    const db = await requireDatabase();
    const asCount = (value: unknown) => {
      const parsed = typeof value === "number"
        ? value
        : typeof value === "string" && /^\d+$/.test(value) ? Number(value) : Number.NaN;
      if (!Number.isSafeInteger(parsed) || parsed < 0) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "매장 합계를 검증하지 못했습니다." });
      }
      return parsed;
    };
    const [storeRows, accountRows] = await Promise.all([
      db.select({
        totalStoreCount: count(),
        activeStoreCount: sql<number>`COALESCE(SUM(CASE WHEN ${stores.isActive} = 1 THEN 1 ELSE 0 END), 0)`,
        inactiveStoreCount: sql<number>`COALESCE(SUM(CASE WHEN ${stores.isActive} = 0 THEN 1 ELSE 0 END), 0)`,
        operatingOpenCount: sql<number>`COALESCE(SUM(CASE WHEN ${stores.operatingStatus} = 'open' THEN 1 ELSE 0 END), 0)`,
        operatingBreakCount: sql<number>`COALESCE(SUM(CASE WHEN ${stores.operatingStatus} = 'break' THEN 1 ELSE 0 END), 0)`,
        operatingClosedCount: sql<number>`COALESCE(SUM(CASE WHEN ${stores.operatingStatus} = 'closed' THEN 1 ELSE 0 END), 0)`,
      }).from(stores),
      db.select({
        totalBusinessAccountCount: count(),
        unverifiedBusinessAccountCount: sql<number>`COALESCE(SUM(CASE WHEN ${businessAccounts.verificationStatus} = 'unverified' THEN 1 ELSE 0 END), 0)`,
        pendingBusinessAccountCount: sql<number>`COALESCE(SUM(CASE WHEN ${businessAccounts.verificationStatus} = 'pending' THEN 1 ELSE 0 END), 0)`,
        verifiedBusinessAccountCount: sql<number>`COALESCE(SUM(CASE WHEN ${businessAccounts.verificationStatus} = 'verified' THEN 1 ELSE 0 END), 0)`,
        rejectedBusinessAccountCount: sql<number>`COALESCE(SUM(CASE WHEN ${businessAccounts.verificationStatus} = 'rejected' THEN 1 ELSE 0 END), 0)`,
      }).from(businessAccounts),
    ]);
    const store = storeRows[0];
    const account = accountRows[0];
    const payload = {
      totalStoreCount: asCount(store?.totalStoreCount),
      activeStoreCount: asCount(store?.activeStoreCount),
      inactiveStoreCount: asCount(store?.inactiveStoreCount),
      operatingOpenCount: asCount(store?.operatingOpenCount),
      operatingBreakCount: asCount(store?.operatingBreakCount),
      operatingClosedCount: asCount(store?.operatingClosedCount),
      totalBusinessAccountCount: asCount(account?.totalBusinessAccountCount),
      unverifiedBusinessAccountCount: asCount(account?.unverifiedBusinessAccountCount),
      pendingBusinessAccountCount: asCount(account?.pendingBusinessAccountCount),
      verifiedBusinessAccountCount: asCount(account?.verifiedBusinessAccountCount),
      rejectedBusinessAccountCount: asCount(account?.rejectedBusinessAccountCount),
    };
    if (payload.activeStoreCount + payload.inactiveStoreCount !== payload.totalStoreCount
      || payload.operatingOpenCount + payload.operatingBreakCount + payload.operatingClosedCount !== payload.totalStoreCount
      || payload.unverifiedBusinessAccountCount + payload.pendingBusinessAccountCount + payload.verifiedBusinessAccountCount + payload.rejectedBusinessAccountCount !== payload.totalBusinessAccountCount) {
      throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "매장 합계가 일치하지 않습니다." });
    }
    return payload;
  }),

  storeSubscriptions: adminProcedure.query(async () => {
    const db = await requireDatabase();
    return db.select({
      storePublicId: stores.publicId,
      storeName: stores.name,
      businessName: businessAccounts.businessName,
      category: stores.category,
      status: storeSubscriptions.status,
      monthlyFeeKrw: storeSubscriptions.monthlyFeeKrw,
      currentPeriodStartedAt: storeSubscriptions.currentPeriodStartedAt,
      currentPeriodEndsOn: storeSubscriptions.currentPeriodEndsOn,
      lastPaidAt: storeSubscriptions.lastPaidAt,
      lastPaymentStatus: storeSubscriptions.lastPaymentStatus,
    }).from(stores)
      .innerJoin(businessAccounts, eq(stores.accountId, businessAccounts.id))
      .leftJoin(storeSubscriptions, eq(storeSubscriptions.storeId, stores.id))
      .orderBy(asc(stores.name));
  }),

  setStoreSubscription: adminProcedure.input(subscriptionInput).mutation(async ({ ctx, input }) => {
    if ((input.currentPeriodStartedOn && !dateIsValid(input.currentPeriodStartedOn))
      || (input.currentPeriodEndsOn && !dateIsValid(input.currentPeriodEndsOn))) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "구독 시작일과 종료일을 확인해 주세요." });
    }
    const db = await requireDatabase();
    return db.transaction(async tx => {
      const [store] = await tx.select({ id: stores.id, accountId: stores.accountId })
        .from(stores).where(eq(stores.publicId, input.storePublicId)).limit(1).for("update");
      if (!store) throw new TRPCError({ code: "NOT_FOUND", message: "매장을 찾을 수 없습니다." });
      const [existing] = await tx.select().from(storeSubscriptions)
        .where(eq(storeSubscriptions.storeId, store.id)).limit(1).for("update");
      const startOn = input.currentPeriodStartedOn ?? (existing?.currentPeriodStartedAt ? seoulDateKey(existing.currentPeriodStartedAt) : null);
      const endOn = input.currentPeriodEndsOn ?? (existing?.currentPeriodEndsOn?.toISOString().slice(0, 10) ?? null);
      if (input.status === "active" && (!startOn || !endOn || endOn < startOn || endOn < seoulDateKey())) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "활성 구독에는 유효한 시작일과 오늘 이후의 종료일이 필요합니다." });
      }
      const now = new Date();
      const values = {
        status: input.status,
        monthlyFeeKrw: input.monthlyFeeKrw ?? existing?.monthlyFeeKrw ?? 10000,
        currentPeriodStartedAt: startOn ? new Date(`${startOn}T00:00:00+09:00`) : null,
        currentPeriodEndsOn: endOn ? new Date(`${endOn}T00:00:00.000Z`) : null,
        updatedAt: now,
      };
      if (existing) {
        await tx.update(storeSubscriptions).set(values).where(eq(storeSubscriptions.id, existing.id));
      } else {
        await tx.insert(storeSubscriptions).values({ storeId: store.id, ...values });
      }
      await writeAuditEvent(tx as never, ctx.user.id, store.accountId, store.id, "store.subscription.admin_updated", "store_subscription", String(store.id), {
        status: input.status,
        currentPeriodStartedOn: startOn,
        currentPeriodEndsOn: endOn,
        monthlyFeeKrw: values.monthlyFeeKrw,
      });
      return { storePublicId: input.storePublicId, ...values };
    });
  }),

  accounts: router({
    list: adminProcedure.input(z.object({ limit: z.number().int().min(1).max(500).default(200) }).optional()).query(async ({ input }) => {
      const db = await requireDatabase();
      const [rows, counts] = await Promise.all([
        db.select({
          id: businessAccounts.id,
          publicId: businessAccounts.publicId,
          businessName: businessAccounts.businessName,
          verificationStatus: businessAccounts.verificationStatus,
          approvedStoreLimit: businessAccounts.approvedStoreLimit,
          createdAt: businessAccounts.createdAt,
        }).from(businessAccounts).orderBy(desc(businessAccounts.createdAt)).limit(input?.limit ?? 200),
        accountStoreCounts(db),
      ]);
      return rows.map(({ id, ...row }) => ({ ...row, storeCount: counts.get(id) ?? 0 }));
    }),

    reviewVerification: adminProcedure.input(z.object({
      accountPublicId: publicId,
      decision: z.enum(["verified", "rejected"]),
      reason: z.string().trim().max(500).optional(),
    }).superRefine((input, context) => {
      if (input.decision === "rejected" && !input.reason?.trim()) context.addIssue({ code: z.ZodIssueCode.custom, path: ["reason"], message: "반려 사유를 입력해 주세요." });
    })).mutation(async ({ ctx, input }) => {
      const db = await requireDatabase();
      return db.transaction(async tx => {
        const [account] = await tx.select().from(businessAccounts).where(eq(businessAccounts.publicId, input.accountPublicId)).limit(1).for("update");
        if (!account) throw new TRPCError({ code: "NOT_FOUND", message: "사업자 계정을 찾을 수 없습니다." });
        if (account.verificationStatus !== "pending") throw new TRPCError({ code: "CONFLICT", message: "대기 중인 사업자 인증만 심사할 수 있습니다." });
        await tx.update(businessAccounts).set({ verificationStatus: input.decision }).where(eq(businessAccounts.id, account.id));
        await writeAuditEvent(tx as never, ctx.user.id, account.id, null, `account.verification.${input.decision}`, "business_account", account.publicId, { reason: input.reason?.trim() || null });
        return { accountPublicId: account.publicId, verificationStatus: input.decision };
      });
    }),
  }),

  stores: router({
    list: adminProcedure.input(z.object({ limit: z.number().int().min(1).max(500).default(300) }).optional()).query(async ({ input }) => {
      const db = await requireDatabase();
      const rows = await db.select({
        accountId: businessAccounts.id,
        publicId: stores.publicId,
        accountPublicId: businessAccounts.publicId,
        businessName: businessAccounts.businessName,
        businessVerificationStatus: businessAccounts.verificationStatus,
        approvedStoreLimit: businessAccounts.approvedStoreLimit,
        name: stores.name,
        category: stores.category,
        province: stores.province,
        district: stores.district,
        dong: stores.dong,
        dongCode: stores.dongCode,
        roadAddress: stores.roadAddress,
        operatingStatus: stores.operatingStatus,
        isActive: stores.isActive,
        createdAt: stores.createdAt,
        subscriptionStatus: storeSubscriptions.status,
      }).from(stores)
        .innerJoin(businessAccounts, eq(stores.accountId, businessAccounts.id))
        .leftJoin(storeSubscriptions, eq(stores.id, storeSubscriptions.storeId))
        .orderBy(desc(stores.createdAt)).limit(input?.limit ?? 300);
      const counts = await accountStoreCounts(db);
      return rows.map(({ accountId, ...row }) => ({ ...row, storeCount: counts.get(accountId) ?? 0 }));
    }),

    setActive: adminProcedure.input(z.object({ storePublicId: publicId, isActive: z.boolean(), reason: z.string().trim().max(500).optional() })).mutation(async ({ ctx, input }) => {
      const db = await requireDatabase();
      return db.transaction(async tx => {
        const [row] = await tx.select({ store: stores, accountPublicId: businessAccounts.publicId })
          .from(stores).innerJoin(businessAccounts, eq(stores.accountId, businessAccounts.id))
          .where(eq(stores.publicId, input.storePublicId)).limit(1).for("update");
        if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "사업장을 찾을 수 없습니다." });
        await tx.update(stores).set({ isActive: input.isActive, updatedByUserId: ctx.user.id }).where(eq(stores.id, row.store.id));
        await writeAuditEvent(tx as never, ctx.user.id, row.store.accountId, row.store.id, input.isActive ? "admin.store.activated" : "admin.store.paused", "store", row.store.publicId, { reason: input.reason?.trim() || null });
        return { storePublicId: input.storePublicId, isActive: input.isActive };
      });
    }),

    capacityRequests: adminProcedure.input(z.object({ status: z.enum(["pending", "approved", "rejected"]).optional(), limit: z.number().int().min(1).max(500).default(200) }).optional()).query(async ({ input }) => {
      const db = await requireDatabase();
      const filters = input?.status ? [eq(businessStoreCapacityRequests.status, input.status)] : [];
      const rows = await db.select({
        publicId: businessStoreCapacityRequests.publicId,
        accountPublicId: businessAccounts.publicId,
        businessName: businessAccounts.businessName,
        currentStoreLimit: businessAccounts.approvedStoreLimit,
        requestedStoreLimit: businessStoreCapacityRequests.requestedStoreLimit,
        status: businessStoreCapacityRequests.status,
        createdAt: businessStoreCapacityRequests.createdAt,
        reviewedAt: businessStoreCapacityRequests.reviewedAt,
      }).from(businessStoreCapacityRequests)
        .innerJoin(businessAccounts, eq(businessStoreCapacityRequests.accountId, businessAccounts.id))
        .where(filters.length ? and(...filters) : undefined)
        .orderBy(asc(businessStoreCapacityRequests.createdAt)).limit(input?.limit ?? 200);
      return rows.map(row => ({
        ...row,
        reason: "신청 사유는 명시적으로 열람할 때 표시됩니다.",
        reviewNote: "관리자 심사 메모는 명시적으로 열람할 때 표시됩니다.",
      }));
    }),

    viewDetails: adminProcedure.input(z.object({ requestPublicId: publicId })).mutation(async ({ ctx, input }) => {
      const db = await requireDatabase();
      return db.transaction(async tx => {
        const [request] = await tx.select().from(businessStoreCapacityRequests)
          .where(eq(businessStoreCapacityRequests.publicId, input.requestPublicId)).limit(1);
        if (!request) throw new TRPCError({ code: "NOT_FOUND", message: "추가 사업장 승인 신청을 찾을 수 없습니다." });
        await writeAuditEvent(tx as never, ctx.user.id, request.accountId, null, "admin.store.capacity_details_viewed", "business_store_capacity_request", request.publicId, { status: request.status });
        return { requestPublicId: request.publicId, reason: request.reason, reviewNote: request.reviewNote };
      });
    }),

    reviewCapacityRequest: adminProcedure.input(z.object({
      requestPublicId: publicId,
      decision: z.enum(["approve", "reject"]),
      approvedStoreLimit: z.number().int().min(2).max(20).optional(),
      reviewNote: z.string().trim().max(1000).optional(),
    }).superRefine((input, context) => {
      if (input.decision === "approve" && input.approvedStoreLimit !== undefined && input.approvedStoreLimit < 2) context.addIssue({ code: z.ZodIssueCode.custom, path: ["approvedStoreLimit"], message: "승인할 사업장 수는 2곳 이상이어야 합니다." });
    })).mutation(async ({ ctx, input }) => {
      const db = await requireDatabase();
      return db.transaction(async tx => {
        const [request] = await tx.select().from(businessStoreCapacityRequests)
          .where(eq(businessStoreCapacityRequests.publicId, input.requestPublicId)).limit(1).for("update");
        if (!request) throw new TRPCError({ code: "NOT_FOUND", message: "추가 사업장 승인 신청을 찾을 수 없습니다." });
        if (request.status !== "pending") throw new TRPCError({ code: "CONFLICT", message: "이미 처리된 신청입니다." });
        const [account] = await tx.select().from(businessAccounts).where(eq(businessAccounts.id, request.accountId)).limit(1).for("update");
        if (!account) throw new TRPCError({ code: "NOT_FOUND", message: "사업자 계정을 찾을 수 없습니다." });
        const [{ value: storeCount }] = await tx.select({ value: count() }).from(stores).where(eq(stores.accountId, account.id));
        const nextLimit = input.approvedStoreLimit ?? request.requestedStoreLimit;
        if (input.decision === "approve" && (nextLimit <= Number(storeCount ?? 0) || nextLimit > request.requestedStoreLimit)) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "승인 수는 현재 매장 수보다 많고 신청 수를 넘지 않아야 합니다." });
        }
        await tx.update(businessStoreCapacityRequests).set({
          status: input.decision === "approve" ? "approved" : "rejected",
          reviewNote: input.reviewNote?.trim() || null,
          reviewedByUserId: ctx.user.id,
          reviewedAt: new Date(),
        }).where(eq(businessStoreCapacityRequests.id, request.id));
        if (input.decision === "approve") {
          await tx.update(businessAccounts).set({ approvedStoreLimit: nextLimit }).where(eq(businessAccounts.id, account.id));
        }
        await writeAuditEvent(tx as never, ctx.user.id, account.id, null, `store.capacity_${input.decision}d`, "business_store_capacity_request", request.publicId, {
          requestedStoreLimit: request.requestedStoreLimit,
          approvedStoreLimit: input.decision === "approve" ? nextLimit : null,
        });
        return { requestPublicId: request.publicId, status: input.decision === "approve" ? "approved" as const : "rejected" as const, approvedStoreLimit: input.decision === "approve" ? nextLimit : account.approvedStoreLimit };
      });
    }),
  }),

  bookings: router({
    list: adminProcedure.input(z.object({ status: z.enum(["pending", "approved", "visited", "no_show", "cancelled", "declined"]).optional(), limit: z.number().int().min(1).max(500).default(200) }).optional()).query(async ({ input }) => {
      const db = await requireDatabase();
      const filters = input?.status ? [eq(bookings.status, input.status)] : [];
      return db.select({
        publicId: bookings.publicId,
        storePublicId: stores.publicId,
        storeName: stores.name,
        businessName: businessAccounts.businessName,
        service: bookings.service,
        visitDate: bookings.visitDate,
        visitTime: bookings.visitTime,
        endTime: bookings.endTime,
        people: bookings.people,
        status: bookings.status,
        createdAt: bookings.createdAt,
        updatedAt: bookings.updatedAt,
      }).from(bookings)
        .innerJoin(stores, eq(bookings.storeId, stores.id))
        .innerJoin(businessAccounts, eq(bookings.accountId, businessAccounts.id))
        .where(filters.length ? and(...filters) : undefined)
        .orderBy(desc(bookings.visitDate), desc(bookings.visitTime)).limit(input?.limit ?? 200);
    }),

    setStatus: adminProcedure.input(z.object({ bookingPublicId: publicId, status: z.enum(["approved", "visited", "no_show", "cancelled", "declined"]) })).mutation(async ({ ctx, input }) => {
      const db = await requireDatabase();
      return db.transaction(async tx => {
        const [row] = await tx.select({ booking: bookings }).from(bookings).where(eq(bookings.publicId, input.bookingPublicId)).limit(1).for("update");
        if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "예약을 찾을 수 없습니다." });
        assertStateTransition(row.booking.status, input.status, bookingTransitions);
        await tx.update(bookings).set({ status: input.status, updatedByUserId: ctx.user.id }).where(and(eq(bookings.id, row.booking.id), eq(bookings.status, row.booking.status)));
        await writeAuditEvent(tx as never, ctx.user.id, row.booking.accountId, row.booking.storeId, "admin.booking.status", "booking", row.booking.publicId, { from: row.booking.status, to: input.status });
        return { bookingPublicId: row.booking.publicId, status: input.status };
      });
    }),
  }),

  support: router({
    list: adminProcedure.input(z.object({ status: z.enum(["open", "in_progress", "resolved"]).optional(), limit: z.number().int().min(1).max(500).default(200) }).optional()).query(async ({ input }) => {
      const db = await requireDatabase();
      const filters = input?.status ? [eq(businessSupportTickets.status, input.status)] : [];
      const rows = await db.select({
        id: businessSupportTickets.id,
        publicId: businessSupportTickets.publicId,
        category: businessSupportTickets.category,
        status: businessSupportTickets.status,
        createdAt: businessSupportTickets.createdAt,
        updatedAt: businessSupportTickets.updatedAt,
        businessName: businessAccounts.businessName,
        storeName: stores.name,
        storePublicId: stores.publicId,
      }).from(businessSupportTickets)
        .innerJoin(businessAccounts, eq(businessSupportTickets.accountId, businessAccounts.id))
        .leftJoin(stores, eq(businessSupportTickets.storeId, stores.id))
        .where(filters.length ? and(...filters) : undefined)
        .orderBy(desc(businessSupportTickets.createdAt)).limit(input?.limit ?? 200);
      return rows.map(({ publicId: ticketPublicId, category, status, createdAt, updatedAt, businessName, storeName, storePublicId }) => ({
        publicId: ticketPublicId,
        businessName,
        storeName,
        storePublicId,
        category,
        subject: "개인정보 보호를 위해 기본 숨김 처리됩니다.",
        status,
        createdAt,
        updatedAt,
      }));
    }),

    viewDetails: adminProcedure.input(z.object({ ticketPublicId: publicId })).mutation(async ({ ctx, input }) => {
      const db = await requireDatabase();
      return db.transaction(async tx => {
        const [ticket] = await tx.select().from(businessSupportTickets)
          .where(eq(businessSupportTickets.publicId, input.ticketPublicId)).limit(1);
        if (!ticket) throw new TRPCError({ code: "NOT_FOUND", message: "사업자 문의를 찾을 수 없습니다." });
        await writeAuditEvent(tx as never, ctx.user.id, ticket.accountId, ticket.storeId, "admin.support.details_viewed", "business_support_ticket", ticket.publicId, { category: ticket.category });
        return {
          publicId: ticket.publicId,
          subject: decryptField(ticket.subjectCiphertext) ?? "문의",
          body: decryptField(ticket.bodyCiphertext) ?? "",
        };
      });
    }),

    setStatus: adminProcedure.input(z.object({ ticketPublicId: publicId, status: z.enum(["open", "in_progress", "resolved"]) })).mutation(async ({ ctx, input }) => {
      const db = await requireDatabase();
      return db.transaction(async tx => {
        const [row] = await tx.select().from(businessSupportTickets).where(eq(businessSupportTickets.publicId, input.ticketPublicId)).limit(1).for("update");
        if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "사업자 문의를 찾을 수 없습니다." });
        assertStateTransition(row.status, input.status, supportTransitions);
        await tx.update(businessSupportTickets).set({ status: input.status }).where(and(eq(businessSupportTickets.id, row.id), eq(businessSupportTickets.status, row.status)));
        await writeAuditEvent(tx as never, ctx.user.id, row.accountId, row.storeId, "admin.support.status", "business_support_ticket", row.publicId, { from: row.status, to: input.status });
        return { ticketPublicId: row.publicId, status: input.status };
      });
    }),
  }),
});
