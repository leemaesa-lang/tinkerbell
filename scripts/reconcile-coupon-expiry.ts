import { and, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { businessCouponWalletLedger, businessWalletBalances, coupons } from "../merchant/drizzle/schema";
import { requireDatabase } from "../merchant/server/business/access";
import { newPublicId } from "../merchant/server/business/security";
import { couponUnredeemedHoldKrw } from "../shared/coupon-lifecycle";

const MAX_BATCH = 100;

function seoulDateKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const year = parts.find(part => part.type === "year")?.value;
  const month = parts.find(part => part.type === "month")?.value;
  const day = parts.find(part => part.type === "day")?.value;
  if (!year || !month || !day) throw new Error("Cannot determine the Seoul calendar date");
  return `${year}-${month}-${day}`;
}

export async function reconcileExpiredCouponHolds(now = new Date()) {
  const db = await requireDatabase();
  const expiredBefore = new Date(`${seoulDateKey(now)}T00:00:00.000Z`);
  const candidates = await db.select({ id: coupons.id }).from(coupons).where(and(
    lt(coupons.endsOn, expiredBefore), inArray(coupons.status, ["active", "paused", "draft"]),
  )).orderBy(coupons.endsOn).limit(MAX_BATCH);
  let expired = 0;
  let released = 0;
  for (const candidate of candidates) {
    await db.transaction(async tx => {
      const [coupon] = await tx.select().from(coupons).where(eq(coupons.id, candidate.id)).limit(1).for("update");
      if (!coupon || !["active", "paused", "draft"].includes(coupon.status) || coupon.endsOn >= expiredBefore) return;
      const amount = couponUnredeemedHoldKrw(coupon.walletHeldAmount, coupon.walletSettledAmount, coupon.walletReleasedAmount);
      if (amount > 0) {
        const [wallet] = await tx.select().from(businessWalletBalances).where(eq(businessWalletBalances.storeId, coupon.storeId)).limit(1).for("update");
        if (!wallet || wallet.accountId !== coupon.accountId || wallet.lockedBalance < amount) {
          throw new Error(`Coupon ${coupon.publicId} has inconsistent locked balance; leaving it unchanged`);
        }
        const [walletUpdate] = await tx.update(businessWalletBalances).set({
          availableBalance: sql`${businessWalletBalances.availableBalance} + ${amount}`,
          lockedBalance: sql`${businessWalletBalances.lockedBalance} - ${amount}`,
        }).where(and(eq(businessWalletBalances.id, wallet.id), gte(businessWalletBalances.lockedBalance, amount)));
        if (walletUpdate.affectedRows !== 1) throw new Error(`Coupon ${coupon.publicId} wallet changed while reconciling`);
        await tx.insert(businessCouponWalletLedger).values({
          publicId: newPublicId(), accountId: coupon.accountId, storeId: coupon.storeId, couponId: coupon.id,
          actorUserId: null, entryType: "release", amount, availableDelta: amount, lockedDelta: -amount,
          idempotencyKey: `coupon:${coupon.publicId}:release`,
        });
      }
      await tx.update(coupons).set({
        status: "ended", remaining: 0, walletReleasedAmount: coupon.walletReleasedAmount + amount,
        updatedByUserId: coupon.updatedByUserId,
      }).where(and(eq(coupons.id, coupon.id), inArray(coupons.status, ["active", "paused", "draft"])));
      expired += 1;
      released += amount;
    });
  }
  return { scanned: candidates.length, expired, releasedAmountKrw: released, batchLimit: MAX_BATCH };
}

async function main() {
  if (process.env.COUPON_EXPIRY_RECONCILIATION_ENABLED !== "true") {
    throw new Error("Set COUPON_EXPIRY_RECONCILIATION_ENABLED=true to enable this one-shot reconciler");
  }
  if (process.env.NODE_ENV !== "production") throw new Error("Coupon expiry reconciliation is restricted to NODE_ENV=production");
  const result = await reconcileExpiredCouponHolds();
  console.info(JSON.stringify(result));
}

if (process.argv[1] && new URL(import.meta.url).pathname === process.argv[1]) {
  main().catch(error => {
    console.error("Coupon expiry reconciliation failed", error);
    process.exitCode = 1;
  });
}
