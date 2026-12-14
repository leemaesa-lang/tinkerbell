import { and, desc, eq, gt, lte, sql } from "drizzle-orm";
import { adminBenefitGrants, users } from "../drizzle/schema";
import { getDb } from "./db";

export async function hasAdminFreeMembership(userOpenId: string, asOf = new Date()): Promise<boolean> {
  if (!userOpenId || userOpenId === "anonymous") return false;
  const db = await getDb();
  if (!db) return false;
  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.openId, userOpenId)).limit(1);
  if (!user) return false;
  const [grant] = await db.select({ id: adminBenefitGrants.id }).from(adminBenefitGrants).where(and(
    eq(adminBenefitGrants.ownerApp, "consumer"),
    eq(adminBenefitGrants.consumerUserId, user.id),
    eq(adminBenefitGrants.kind, "free_subscription"),
    lte(adminBenefitGrants.startsAt, asOf),
    gt(adminBenefitGrants.expiresAt, asOf),
  )).orderBy(desc(adminBenefitGrants.expiresAt)).limit(1);
  return Boolean(grant);
}

export async function getConsumerAdminBenefitSnapshot(userId: number, asOf = new Date()) {
  const db = await getDb();
  if (!db) throw new Error("Consumer benefit database is unavailable");
  const [creditTotal, credits, entitlement] = await Promise.all([
    db.select({ total: sql<number>`COALESCE(SUM(${adminBenefitGrants.amountKrw}), 0)` }).from(adminBenefitGrants).where(and(
      eq(adminBenefitGrants.ownerApp, "consumer"), eq(adminBenefitGrants.consumerUserId, userId), eq(adminBenefitGrants.kind, "credit"),
    )),
    db.select({ publicId: adminBenefitGrants.publicId, amountKrw: adminBenefitGrants.amountKrw, reason: adminBenefitGrants.reason, issuedAt: adminBenefitGrants.issuedAt, expiresAt: adminBenefitGrants.expiresAt })
      .from(adminBenefitGrants).where(and(eq(adminBenefitGrants.ownerApp, "consumer"), eq(adminBenefitGrants.consumerUserId, userId), eq(adminBenefitGrants.kind, "credit")))
      .orderBy(desc(adminBenefitGrants.issuedAt)).limit(20),
    db.select({ startsAt: adminBenefitGrants.startsAt, expiresAt: adminBenefitGrants.expiresAt }).from(adminBenefitGrants).where(and(
      eq(adminBenefitGrants.ownerApp, "consumer"), eq(adminBenefitGrants.consumerUserId, userId), eq(adminBenefitGrants.kind, "free_subscription"),
      lte(adminBenefitGrants.startsAt, asOf), gt(adminBenefitGrants.expiresAt, asOf),
    )).orderBy(desc(adminBenefitGrants.expiresAt)).limit(1),
  ]);
  return {
    creditBalanceKrw: Number(creditTotal[0]?.total ?? 0),
    creditHistory: credits.map(row => ({ publicId: row.publicId, amountKrw: row.amountKrw ?? 0, reason: row.reason, issuedAt: row.issuedAt, expiresAt: row.expiresAt })),
    complimentaryMembership: entitlement[0] ? { startsAt: entitlement[0].startsAt, expiresAt: entitlement[0].expiresAt } : null,
  };
}
