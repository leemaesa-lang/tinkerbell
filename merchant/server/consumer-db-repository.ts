import crypto from "node:crypto";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import { getDb } from "./db";
import { consumerCampaignApplications, consumerCoupons, consumerOrders, consumerReservations, consumerUserCoupons } from "../drizzle/schema";
import type { ConsumerCouponDto, OrderDto, ReservationDto, UsageType, UserCouponDto } from "@shared/integration-contract";
import { adminRegionMatchesTarget, formatAdminRegionShortLabel, isAdminRegionCode, normalizeAdminRegionTargetCodes } from "@tinkerbell/region-picker/regions";
import { RepositoryError } from "./consumer-repository";
import { seed } from "./consumer-repository";

type ConsumerRepository = {
  listCoupons: (filters: { regionCodes?: string[]; category?: string; usageType?: UsageType; memberOnly?: boolean; userId: string }) => Promise<ConsumerCouponDto[]>;
  claimCoupon: (userId: string, couponId: string, options: { visitDate?: string; pickupTime?: string; partySize?: number; isPremium?: boolean; idempotencyKey?: string }) => Promise<UserCouponDto>;
  returnCoupon: (userId: string, userCouponId: string) => Promise<UserCouponDto>;
  useCoupon: (userId: string, userCouponId: string, pin: string | undefined, qrToken: string | undefined, usageType: UsageType, verificationMethod?: "MERCHANT_PIN" | "QR") => Promise<UserCouponDto>;
  createOrder: (userId: string, userCouponId: string, usageType: UsageType) => Promise<OrderDto>;
  createReservation: (userId: string, input: { userCouponId: string; visitDate: string; visitTime: string; partySize: number; usageType: UsageType }) => Promise<ReservationDto>;
  listUserCoupons: (userId: string) => Promise<UserCouponDto[]>;
  listCampaigns: (userId: string) => Promise<unknown[]>;
};

const dtoFromRow = (row: typeof consumerUserCoupons.$inferSelect, coupon: typeof consumerCoupons.$inferSelect): UserCouponDto => ({
  id: row.id,
  couponId: row.couponId,
  userId: row.userId,
  status: row.status as UserCouponDto["status"],
  visitDate: row.visitDate ?? undefined,
  pickupTime: row.pickupTime ?? undefined,
  partySize: row.partySize ?? undefined,
  createdAt: row.createdAt.toISOString(),
  coupon: {
    couponId: coupon.couponId, merchantId: coupon.merchantId, merchantName: coupon.merchantName, branchName: coupon.branchName,
    address: formatAdminRegionShortLabel(coupon.storeRegionCode ?? ""), storeAddress: coupon.address, storeRegionCode: coupon.storeRegionCode ?? undefined, storeRegionLabel: formatAdminRegionShortLabel(coupon.storeRegionCode ?? ""), phone: coupon.phone, businessHours: coupon.businessHours as ConsumerCouponDto["businessHours"], closedDay: coupon.closedDay,
    title: coupon.title, originalPrice: coupon.originalPrice, discountPrice: coupon.discountPrice, discountRate: coupon.discountRate,
    usageType: coupon.usageType as UsageType, targetRadiusKm: coupon.targetRadiusKm, targetRegionCodes: normalizeAdminRegionTargetCodes(coupon.targetDongs), remainingQuantity: coupon.remainingQuantity,
    status: coupon.status as ConsumerCouponDto["status"], imageUrl: coupon.imageUrl ?? undefined, mediaUrl: coupon.mediaUrl ?? undefined, videoUrl: coupon.videoUrl ?? undefined, mediaType: coupon.mediaType ?? undefined,
  },
});

export function createConsumerDbRepository(): ConsumerRepository {
  async function dbOrThrow() { const db = await getDb(); if (!db) throw new Error("데이터베이스 연결을 사용할 수 없습니다."); return db; }
  async function ensureSeeded() {
    const db = await dbOrThrow();
    const existing = await db.select({ couponId: consumerCoupons.couponId }).from(consumerCoupons).limit(1);
    if (existing.length) return;
    await db.insert(consumerCoupons).values(seed.map((coupon) => ({
      couponId: coupon.couponId, merchantId: coupon.merchantId, merchantName: coupon.merchantName, branchName: coupon.branchName, address: coupon.address, storeRegionCode: coupon.storeRegionCode, phone: coupon.phone,
      businessHours: coupon.businessHours, closedDay: coupon.closedDay, title: coupon.title, originalPrice: coupon.originalPrice, discountPrice: coupon.discountPrice,
      discountRate: coupon.discountRate, usageType: coupon.usageType, targetRadiusKm: coupon.targetRadiusKm, targetDongs: coupon.targetRegionCodes, remainingQuantity: coupon.remainingQuantity,
      status: coupon.status, memberOnly: coupon.memberOnly, pin: coupon.pin, imageUrl: coupon.imageUrl, mediaUrl: coupon.mediaUrl, videoUrl: coupon.videoUrl, mediaType: coupon.mediaType,
    })));
  }
  async function findOwned(userId: string, id: string) {
    const db = await dbOrThrow();
    const rows = await db.select({ row: consumerUserCoupons, coupon: consumerCoupons }).from(consumerUserCoupons).innerJoin(consumerCoupons, eq(consumerUserCoupons.couponId, consumerCoupons.couponId)).where(and(eq(consumerUserCoupons.id, id), eq(consumerUserCoupons.userId, userId))).limit(1);
    return rows[0];
  }
  return {
    async listCoupons(filters) {
      await ensureSeeded(); const db = await dbOrThrow();
      const rows = await db.select().from(consumerCoupons).where(and(eq(consumerCoupons.status, "ACTIVE"), gt(consumerCoupons.remainingQuantity, 0)));
      const selectedCodes = (filters.regionCodes ?? []).filter(isAdminRegionCode);
      return rows.filter((coupon) => (!filters.regionCodes || (selectedCodes.length > 0 && normalizeAdminRegionTargetCodes(coupon.targetDongs).some((target) => selectedCodes.some((code) => adminRegionMatchesTarget(target, code))))) && (!filters.category || coupon.merchantName.includes(filters.category) || coupon.title.includes(filters.category)) && (!filters.usageType || coupon.usageType === filters.usageType) && (!filters.memberOnly || coupon.memberOnly)).map((coupon) => ({
        couponId: coupon.couponId, merchantId: coupon.merchantId, merchantName: coupon.merchantName, branchName: coupon.branchName, address: formatAdminRegionShortLabel(coupon.storeRegionCode ?? ""), storeAddress: coupon.address, storeRegionCode: coupon.storeRegionCode ?? undefined, storeRegionLabel: formatAdminRegionShortLabel(coupon.storeRegionCode ?? ""), phone: coupon.phone,
        businessHours: coupon.businessHours as ConsumerCouponDto["businessHours"], closedDay: coupon.closedDay, title: coupon.title, originalPrice: coupon.originalPrice, discountPrice: coupon.discountPrice, discountRate: coupon.discountRate,
        usageType: coupon.usageType as UsageType, targetRadiusKm: coupon.targetRadiusKm, targetRegionCodes: normalizeAdminRegionTargetCodes(coupon.targetDongs), remainingQuantity: coupon.remainingQuantity, status: coupon.status as ConsumerCouponDto["status"],
        imageUrl: coupon.imageUrl ?? undefined, mediaUrl: coupon.mediaUrl ?? undefined, videoUrl: coupon.videoUrl ?? undefined, mediaType: coupon.mediaType ?? undefined,
      }));
    },
    async claimCoupon(userId, couponId, options) {
      await ensureSeeded(); const db = await dbOrThrow();
      const couponRows = await db.select().from(consumerCoupons).where(eq(consumerCoupons.couponId, couponId)).limit(1); const coupon = couponRows[0];
      if (!coupon) throw new RepositoryError("NOT_FOUND", "쿠폰을 찾을 수 없습니다.");
      if (coupon.memberOnly && !options.isPremium) throw new RepositoryError("MEMBER_ONLY", "정회원 전용 쿠폰입니다.");
      if (coupon.remainingQuantity <= 0) throw new RepositoryError("SOLD_OUT", "쿠폰이 모두 소진되었습니다.");
      const existing = await db.select({ id: consumerUserCoupons.id }).from(consumerUserCoupons).where(and(eq(consumerUserCoupons.userId, userId), eq(consumerUserCoupons.merchantId, coupon.merchantId), eq(consumerUserCoupons.status, "ACTIVE"))).limit(1);
      if (existing.length) throw new RepositoryError("MONTHLY_CLAIM_LIMIT", "같은 매장 쿠폰은 한 달에 한 번만 받을 수 있습니다.");
      const id = options.idempotencyKey ? `claim-${userId}-${options.idempotencyKey}`.slice(0, 128) : crypto.randomUUID();
      const duplicate = await db.select().from(consumerUserCoupons).where(eq(consumerUserCoupons.id, id)).limit(1); if (duplicate[0]) return dtoFromRow(duplicate[0], coupon);
      await db.transaction(async (tx) => { await tx.update(consumerCoupons).set({ remainingQuantity: sql`${consumerCoupons.remainingQuantity} - 1` }).where(and(eq(consumerCoupons.couponId, couponId), gt(consumerCoupons.remainingQuantity, 0))); await tx.insert(consumerUserCoupons).values({ id, userId, couponId, merchantId: coupon.merchantId, status: "ACTIVE", visitDate: options.visitDate, pickupTime: options.pickupTime, partySize: options.partySize, pin: coupon.pin }); });
      const created = await findOwned(userId, id); if (!created) throw new Error("쿠폰 발급 결과를 확인할 수 없습니다."); return dtoFromRow(created.row, created.coupon);
    },
    async returnCoupon(userId, id) { const owned = await findOwned(userId, id); if (!owned) throw new RepositoryError("NOT_FOUND", "내 쿠폰을 찾을 수 없습니다."); if (owned.row.status !== "ACTIVE") throw new RepositoryError("INVALID_STATUS", "이미 사용했거나 취소할 수 없는 쿠폰입니다."); const db = await dbOrThrow(); await db.transaction(async (tx) => { await tx.update(consumerUserCoupons).set({ status: "RETURNED" }).where(eq(consumerUserCoupons.id, id)); await tx.update(consumerCoupons).set({ remainingQuantity: sql`${consumerCoupons.remainingQuantity} + 1` }).where(eq(consumerCoupons.couponId, owned.row.couponId)); }); return dtoFromRow({ ...owned.row, status: "RETURNED" }, owned.coupon); },
    async useCoupon(userId, id, pin, qrToken, usageType, verificationMethod) { const owned = await findOwned(userId, id); if (!owned) throw new RepositoryError("NOT_FOUND", "내 쿠폰을 찾을 수 없습니다."); if (owned.row.status !== "ACTIVE" || owned.coupon.usageType !== usageType) throw new RepositoryError("INVALID_STATUS", "이미 사용했거나 사용할 수 없는 쿠폰입니다."); if ((verificationMethod === "MERCHANT_PIN" && pin !== owned.row.pin) || (verificationMethod === "QR" && qrToken !== `DG-${owned.row.couponId}`) || !verificationMethod) throw new RepositoryError("INVALID_PIN", "인증 정보가 올바르지 않습니다."); const db = await dbOrThrow(); await db.update(consumerUserCoupons).set({ status: "USED" }).where(eq(consumerUserCoupons.id, id)); return dtoFromRow({ ...owned.row, status: "USED" }, owned.coupon); },
    async createOrder(userId, userCouponId, usageType) { const owned = await findOwned(userId, userCouponId); if (!owned) throw new RepositoryError("NOT_FOUND", "내 쿠폰을 찾을 수 없습니다."); const order: OrderDto = { id: crypto.randomUUID(), userCouponId, usageType, status: "PENDING", requestedAt: new Date().toISOString() }; const db = await dbOrThrow(); await db.insert(consumerOrders).values({ ...order, userId, requestedAt: new Date(order.requestedAt) }); return order; },
    async createReservation(userId, input) { const owned = await findOwned(userId, input.userCouponId); if (!owned) throw new RepositoryError("NOT_FOUND", "내 쿠폰을 찾을 수 없습니다."); const reservation: ReservationDto = { id: crypto.randomUUID(), userCouponId: input.userCouponId, usageType: input.usageType, status: "PENDING", requestedAt: new Date().toISOString(), visitDate: input.visitDate, visitTime: input.visitTime, partySize: input.partySize }; const db = await dbOrThrow(); await db.insert(consumerReservations).values({ id: reservation.id, userId, userCouponId: reservation.userCouponId, usageType: "RESERVATION", status: reservation.status, requestedAt: new Date(reservation.requestedAt), visitDate: reservation.visitDate, visitTime: reservation.visitTime, partySize: reservation.partySize }); return reservation; },
    async listUserCoupons(userId) { const db = await dbOrThrow(); const rows = await db.select({ row: consumerUserCoupons, coupon: consumerCoupons }).from(consumerUserCoupons).innerJoin(consumerCoupons, eq(consumerUserCoupons.couponId, consumerCoupons.couponId)).where(eq(consumerUserCoupons.userId, userId)).orderBy(desc(consumerUserCoupons.createdAt)); return rows.map(({ row, coupon }) => dtoFromRow(row, coupon)); },
    async listCampaigns(userId) { const db = await dbOrThrow(); return db.select().from(consumerCampaignApplications).where(eq(consumerCampaignApplications.userId, userId)).orderBy(desc(consumerCampaignApplications.createdAt)); },
  };
}
