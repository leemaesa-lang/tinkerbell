import { and, asc, eq, gte, lt, sql } from "drizzle-orm";
import { businessCouponWalletLedger, businessWalletBalances, coupons } from "../../drizzle/schema";
import { getDb } from "../db";
import { couponTerminalReleaseKrw } from "../../../shared/coupon-lifecycle";
import { newPublicId } from "./security";

const COUPON_EXPIRY_SWEEP_INTERVAL_MS = 15 * 60 * 1_000;
const COUPON_EXPIRY_SWEEP_BATCH_SIZE = 100;

function seoulDateKey(now: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const value = (type: "year" | "month" | "day") => parts.find(part => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function couponExpiryCutoff(now = new Date()): Date {
  return new Date(`${seoulDateKey(now)}T00:00:00.000Z`);
}

export function couponEndDateHasPassed(endsOn: Date, now = new Date()): boolean {
  return endsOn.toISOString().slice(0, 10) < seoulDateKey(now);
}

export async function settleExpiredCouponHolds(now = new Date()): Promise<{ endedCount: number; releasedKrw: number; failedCount: number }> {
  const db = await getDb();
  if (!db) return { endedCount: 0, releasedKrw: 0, failedCount: 0 };

  const cutoff = couponExpiryCutoff(now);
  const dueRows = await db.select({ id: coupons.id }).from(coupons)
    .where(and(eq(coupons.status, "active"), lt(coupons.endsOn, cutoff)))
    .orderBy(asc(coupons.id)).limit(COUPON_EXPIRY_SWEEP_BATCH_SIZE);
  let endedCount = 0;
  let releasedKrw = 0;
  let failedCount = 0;

  for (const candidate of dueRows) {
    try {
      const result = await db.transaction(async tx => {
        const [coupon] = await tx.select().from(coupons).where(eq(coupons.id, candidate.id)).limit(1).for("update");
        if (!coupon || coupon.status !== "active" || !couponEndDateHasPassed(coupon.endsOn, now)) return null;

        const releaseAmount = couponTerminalReleaseKrw(
          "ended", coupon.walletHeldAmount, coupon.walletSettledAmount, coupon.walletReleasedAmount,
        );
        if (releaseAmount > 0) {
          const [wallet] = await tx.select().from(businessWalletBalances)
            .where(eq(businessWalletBalances.storeId, coupon.storeId)).limit(1).for("update");
          if (!wallet || wallet.accountId !== coupon.accountId || wallet.lockedBalance < releaseAmount) {
            throw new Error("coupon expiry collateral invariant failed");
          }
          const [walletUpdate] = await tx.update(businessWalletBalances).set({
            availableBalance: sql`${businessWalletBalances.availableBalance} + ${releaseAmount}`,
            lockedBalance: sql`${businessWalletBalances.lockedBalance} - ${releaseAmount}`,
          }).where(and(eq(businessWalletBalances.id, wallet.id), gte(businessWalletBalances.lockedBalance, releaseAmount)));
          if (walletUpdate.affectedRows !== 1) throw new Error("coupon expiry wallet update conflict");
          await tx.insert(businessCouponWalletLedger).values({
            publicId: newPublicId(), accountId: coupon.accountId, storeId: coupon.storeId, couponId: coupon.id,
            actorUserId: null, entryType: "release", amount: releaseAmount, availableDelta: releaseAmount,
            lockedDelta: -releaseAmount, idempotencyKey: `coupon:${coupon.publicId}:release`,
          });
        }

        const [updated] = await tx.update(coupons).set({
          status: "ended", remaining: 0, walletReleasedAmount: coupon.walletReleasedAmount + releaseAmount,
        }).where(and(eq(coupons.id, coupon.id), eq(coupons.status, "active"), lt(coupons.endsOn, cutoff)));
        if (updated.affectedRows !== 1) throw new Error("coupon expiry status update conflict");
        return releaseAmount;
      });
      if (result !== null) {
        endedCount += 1;
        releasedKrw += result;
      }
    } catch {
      failedCount += 1;
      console.warn("[CouponExpiry] An expired coupon could not be settled; its collateral remains locked for retry.");
    }
  }
  return { endedCount, releasedKrw, failedCount };
}

export function startCouponExpirySettlementWorker(): NodeJS.Timeout | null {
  if (process.env.NODE_ENV !== "production") return null;
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      const result = await settleExpiredCouponHolds();
      if (result.endedCount > 0 || result.failedCount > 0) {
        console.info(`[CouponExpiry] ended=${result.endedCount} releasedKrw=${result.releasedKrw} failed=${result.failedCount}`);
      }
    } catch {
      console.warn("[CouponExpiry] Sweep failed; expired coupon collateral remains locked until the next retry.");
    } finally {
      running = false;
    }
  };
  void run();
  const timer = setInterval(() => { void run(); }, COUPON_EXPIRY_SWEEP_INTERVAL_MS);
  timer.unref?.();
  return timer;
}
