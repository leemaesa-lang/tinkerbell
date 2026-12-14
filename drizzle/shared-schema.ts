import { boolean, index, int, mysqlEnum, mysqlTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

/** Canonical physical tables shared by the Root, Merchant, and Consumer applications. */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const membershipSubscriptions = mysqlTable("membership_subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userOpenId: varchar("userOpenId", { length: 64 }).notNull(),
  paymentEnvironment: mysqlEnum("paymentEnvironment", ["test", "live"]).notNull(),
  status: mysqlEnum("status", ["PENDING", "INCOMPLETE", "ACTIVE", "PAST_DUE", "CANCELED"]).notNull().default("PENDING"),
  periodStart: timestamp("periodStart"),
  periodEnd: timestamp("periodEnd"),
  nextBillingAt: timestamp("nextBillingAt"),
  cancelAtPeriodEnd: boolean("cancelAtPeriodEnd").notNull().default(false),
  billingKeyCiphertext: text("billingKeyCiphertext"),
  billingKeyIv: varchar("billingKeyIv", { length: 32 }),
  billingKeyTag: varchar("billingKeyTag", { length: 32 }),
  cardName: varchar("cardName", { length: 128 }),
  maskedCard: varchar("maskedCard", { length: 64 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  userEnvironmentIdx: index("membership_sub_user_env_idx").on(table.userOpenId, table.paymentEnvironment),
  dueIdx: index("membership_sub_due_idx").on(table.paymentEnvironment, table.status, table.cancelAtPeriodEnd, table.nextBillingAt),
}));

export const consumerPhoneIdentities = mysqlTable("consumer_phone_identities", {
  id: int("id").autoincrement().primaryKey(),
  userOpenId: varchar("userOpenId", { length: 64 }).notNull(),
  diHash: varchar("diHash", { length: 64 }).notNull(),
  phoneHash: varchar("phoneHash", { length: 64 }).notNull(),
  phoneCiphertext: text("phoneCiphertext").notNull(),
  phoneIv: varchar("phoneIv", { length: 32 }).notNull(),
  phoneTag: varchar("phoneTag", { length: 32 }).notNull(),
  providerVerificationId: varchar("providerVerificationId", { length: 128 }).notNull(),
  providerChannelId: varchar("providerChannelId", { length: 128 }).notNull(),
  identitySource: mysqlEnum("identitySource", ["provider", "staging_test"]).notNull().default("provider"),
  gender: mysqlEnum("gender", ["MALE", "FEMALE", "OTHER"]).notNull(),
  ageBand: mysqlEnum("ageBand", ["UNDER_14", "14_18", "19_29", "30_39", "40_49", "50_59", "60_PLUS"]).notNull(),
  couponMembershipExemptionUntil: timestamp("couponMembershipExemptionUntil"),
  verifiedAt: timestamp("verifiedAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  userUnique: uniqueIndex("consumer_phone_user_uq").on(table.userOpenId),
  diUnique: uniqueIndex("consumer_phone_di_uq").on(table.diHash),
  verificationUnique: uniqueIndex("consumer_phone_verification_uq").on(table.providerVerificationId),
  phoneLookupIdx: index("consumer_phone_hash_idx").on(table.phoneHash),
}));
