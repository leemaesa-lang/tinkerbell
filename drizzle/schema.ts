import { boolean, index, int, json, mysqlEnum, mysqlTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";
import { users } from "./shared-schema";

export { users, membershipSubscriptions, consumerPhoneIdentities } from "./shared-schema";
export type { User, InsertUser } from "./shared-schema";

/** Separate manual benefit ledger; never represents a payment or a paid subscription. */
export const adminBenefitGrants = mysqlTable("admin_benefit_grants", {
  id: int("id").autoincrement().primaryKey(),
  publicId: varchar("publicId", { length: 36 }).notNull().unique(),
  ownerApp: mysqlEnum("ownerApp", ["consumer", "merchant"]).notNull(),
  consumerUserId: int("consumerUserId").references(() => users.id, { onDelete: "set null" }),
  storePublicId: varchar("storePublicId", { length: 36 }),
  kind: mysqlEnum("kind", ["credit", "free_subscription"]).notNull(),
  months: int("months"),
  amountKrw: int("amountKrw"),
  reason: varchar("reason", { length: 500 }).notNull(),
  source: varchar("source", { length: 24 }).default("manual").notNull(),
  idempotencyKey: varchar("idempotencyKey", { length: 128 }).notNull().unique(),
  createdByUserId: int("createdByUserId").notNull(),
  issuedAt: timestamp("issuedAt").defaultNow().notNull(),
  startsAt: timestamp("startsAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt"),
}, table => [
  index("admin_benefit_grant_consumer_id_idx").on(table.ownerApp, table.consumerUserId, table.kind, table.startsAt, table.expiresAt),
  index("admin_benefit_grant_store_idx").on(table.ownerApp, table.storePublicId, table.kind, table.issuedAt),
  index("admin_benefit_grant_issued_idx").on(table.issuedAt),
]);

export const membershipOrders = mysqlTable("membership_orders", {
  id: int("id").autoincrement().primaryKey(),
  subscriptionId: int("subscriptionId").notNull(),
  userOpenId: varchar("userOpenId", { length: 64 }).notNull(),
  paymentEnvironment: mysqlEnum("paymentEnvironment", ["test", "live"]).notNull(),
  orderId: varchar("orderId", { length: 50 }).notNull(),
  cycleKey: varchar("cycleKey", { length: 40 }).notNull(),
  orderType: mysqlEnum("orderType", ["INITIAL", "RENEWAL"]).notNull(),
  status: mysqlEnum("status", ["PENDING", "PROCESSING", "SUCCEEDED", "FAILED", "UNKNOWN"]).notNull().default("PENDING"),
  amount: int("amount").notNull(),
  transactionId: varchar("transactionId", { length: 64 }),
  returnOrigin: varchar("returnOrigin", { length: 512 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  orderIdUnique: uniqueIndex("membership_order_order_id_uq").on(table.orderId),
  subscriptionCycleUnique: uniqueIndex("membership_order_cycle_uq").on(table.subscriptionId, table.cycleKey),
  pendingLookupIdx: index("membership_order_pending_idx").on(table.paymentEnvironment, table.status, table.createdAt),
}));

export const membershipSchedules = mysqlTable("membership_schedules", {
  id: int("id").autoincrement().primaryKey(),
  paymentEnvironment: mysqlEnum("paymentEnvironment", ["test", "live"]).notNull(),
  taskUid: varchar("taskUid", { length: 128 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  environmentUnique: uniqueIndex("membership_schedule_environment_uq").on(table.paymentEnvironment),
  taskUidUnique: uniqueIndex("membership_schedule_task_uid_uq").on(table.taskUid),
}));

export const consumerIdentityChallenges = mysqlTable("consumer_identity_challenges", {
  identityVerificationId: varchar("identityVerificationId", { length: 128 }).primaryKey(),
  challengeTokenHash: varchar("challengeTokenHash", { length: 64 }).notNull(),
  consumerOrigin: varchar("consumerOrigin", { length: 512 }).notNull(),
  phoneNumberConsentPolicyVersion: varchar("phoneNumberConsentPolicyVersion", { length: 32 }),
  phoneNumberConsentAcceptedAt: timestamp("phoneNumberConsentAcceptedAt"),
  status: mysqlEnum("status", ["PENDING", "VERIFIED", "FAILED", "EXPIRED"]).notNull().default("PENDING"),
  completedOpenId: varchar("completedOpenId", { length: 64 }),
  failureCode: varchar("failureCode", { length: 64 }),
  expiresAt: timestamp("expiresAt").notNull(),
  usedAt: timestamp("usedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({
  challengeTokenUnique: uniqueIndex("consumer_identity_challenge_token_uq").on(table.challengeTokenHash),
  statusExpiryIdx: index("consumer_identity_challenge_status_exp_idx").on(table.status, table.expiresAt),
}));

/** Root onboarding profile; separate from Merchant's similarly named private profile table. */
export const consumerProfiles = mysqlTable("consumer_onboarding_profiles", {
  userOpenId: varchar("userOpenId", { length: 64 }).primaryKey(),
  nickname: varchar("nickname", { length: 40 }).notNull(),
  regionCode: varchar("regionCode", { length: 16 }).notNull(),
  regionName: varchar("regionName", { length: 128 }).notNull(),
  profileCompletedAt: timestamp("profileCompletedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  nicknameIdx: index("consumer_profile_nickname_idx").on(table.nickname),
}));

export const consumerReferralCodes = mysqlTable("consumer_referral_codes", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 32 }).notNull(),
  partnerOpenId: varchar("partnerOpenId", { length: 64 }),
  partnerLabel: varchar("partnerLabel", { length: 96 }).notNull(),
  status: mysqlEnum("status", ["ACTIVE", "DISABLED"]).notNull().default("ACTIVE"),
  expiresAt: timestamp("expiresAt"),
  createdByOpenId: varchar("createdByOpenId", { length: 64 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  codeUnique: uniqueIndex("consumer_referral_code_uq").on(table.code),
  partnerIdx: index("consumer_referral_partner_idx").on(table.partnerOpenId, table.status),
}));

export const consumerReferralAttributions = mysqlTable("consumer_referral_attributions", {
  id: int("id").autoincrement().primaryKey(),
  consumerOpenId: varchar("consumerOpenId", { length: 64 }).notNull(),
  referralCodeId: int("referralCodeId").notNull(),
  referralCode: varchar("referralCode", { length: 32 }).notNull(),
  partnerOpenId: varchar("partnerOpenId", { length: 64 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({
  consumerUnique: uniqueIndex("consumer_referral_consumer_uq").on(table.consumerOpenId),
  codeIdx: index("consumer_referral_attribution_code_idx").on(table.referralCodeId, table.createdAt),
}));

export const consumerMembershipConsents = mysqlTable("consumer_membership_consents", {
  id: int("id").autoincrement().primaryKey(),
  userOpenId: varchar("userOpenId", { length: 64 }).notNull(),
  decision: mysqlEnum("decision", ["ACCEPTED", "DECLINED", "REVOKED"]).notNull(),
  policyVersion: varchar("policyVersion", { length: 32 }).notNull(),
  amount: int("amount").notNull(),
  currency: varchar("currency", { length: 3 }).notNull().default("KRW"),
  billingInterval: varchar("billingInterval", { length: 16 }).notNull().default("MONTHLY"),
  autoRenewal: boolean("autoRenewal").notNull().default(true),
  source: mysqlEnum("source", ["PROFILE_SETUP", "MEMBERSHIP_SETTINGS"]).notNull(),
  decidedAt: timestamp("decidedAt").defaultNow().notNull(),
}, table => ({
  userConsentIdx: index("consumer_membership_consent_user_idx").on(table.userOpenId, table.id),
}));

export {
  businessAccounts,
  businessStoreCapacityRequests,
  businessAccountMembers,
  stores,
  storeMembers,
  storeAssets,
  storePins,
  storePinAttempts,
  storeMemberships,
  storeSubscriptions,
  coupons,
  couponClaims,
  couponRedemptions,
  bookings,
  trialCampaigns,
  trialApplications,
  businessTrialVisitCharges,
  conversations,
  conversationMessages,
  idempotencyKeys,
  businessAuditEvents,
  businessSupportTickets,
  businessPaymentMethods,
  businessWalletBalances,
  businessPaymentTransactions,
  consumerProfiles as merchantConsumerProfiles,
} from "../merchant/drizzle/schema";

export {
  mediaFiles,
  dashboardEvents,
  membershipPayments,
  partnerApplications,
  partnerSettlements,
  communicationRooms,
  communicationMembers,
  communicationMessages,
  communicationPushSubscriptions,
  marketplaceListings,
  marketplaceChatRooms,
  marketplaceChatMessages,
  marketplaceUserBlocks,
  marketplaceChatReports,
  consumerOrders,
  consumerReservations,
  consumerSubscriptions,
  consumerCampaignApplications,
  identityVerifications,
  identityConsents,
  consumerFavoriteStores,
  consumerFavoriteCoupons,
} from "../consumer/drizzle/schema";

/** Explicitly enabled only in an isolated external test database. */
export const stagingRuntimeMarkers = mysqlTable("staging_runtime_markers", {
  id: int("id").autoincrement().primaryKey(),
  environment: varchar("environment", { length: 32 }).notNull(),
  databaseName: varchar("databaseName", { length: 128 }).notNull(),
  enabled: boolean("enabled").notNull().default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ environmentUnique: uniqueIndex("staging_runtime_environment_uq").on(table.environment) }));

/**
 * @deprecated Historical table kept in the schema only to prevent automatic
 * destructive migration generation. No runtime code reads or writes this table;
 * old staging sessions are rejected and public alias/password auth is removed.
 */
export const legacyStagingTestAccounts = mysqlTable("staging_test_accounts", {
  id: int("id").autoincrement().primaryKey(),
  alias: varchar("alias", { length: 64 }).notNull(),
  userOpenId: varchar("userOpenId", { length: 64 }).notNull(),
  audience: mysqlEnum("audience", ["consumer", "business", "admin"]).notNull(),
  persona: mysqlEnum("persona", ["consumer_adult", "consumer_minor", "business_owner", "admin"]).notNull(),
  allowedHost: varchar("allowedHost", { length: 255 }).notNull(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  aliasUnique: uniqueIndex("staging_test_account_alias_uq").on(table.alias),
  userUnique: uniqueIndex("staging_test_account_user_uq").on(table.userOpenId),
  audienceHostIdx: index("staging_test_account_audience_host_idx").on(table.audience, table.allowedHost, table.active),
}));

export const stagingFixtureBatches = mysqlTable("staging_fixture_batches", {
  id: int("id").autoincrement().primaryKey(),
  version: varchar("version", { length: 40 }).notNull(),
  recordCount: int("recordCount").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ versionUnique: uniqueIndex("staging_fixture_batch_version_uq").on(table.version) }));

export const stagingFixtureRegistry = mysqlTable("staging_fixture_registry", {
  fixtureKey: varchar("fixtureKey", { length: 96 }).primaryKey(),
  recordType: mysqlEnum("recordType", ["coupon", "popup_ad", "meetup", "marketplace_listing", "marketplace_chat", "payment_scenario"]).notNull(),
  recordId: varchar("recordId", { length: 96 }).notNull(),
  regionCode: varchar("regionCode", { length: 20 }),
  imagePath: varchar("imagePath", { length: 512 }),
  thumbnailPath: varchar("thumbnailPath", { length: 512 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({ typeIdx: index("staging_fixture_registry_type_idx").on(table.recordType, table.createdAt) }));

export const stagingPopupAds = mysqlTable("staging_popup_ads", {
  id: int("id").autoincrement().primaryKey(),
  fixtureKey: varchar("fixtureKey", { length: 96 }).notNull().unique(),
  title: varchar("title", { length: 160 }).notNull(),
  description: text("description").notNull(),
  audience: mysqlEnum("audience", ["consumer", "merchant"]).notNull(),
  regionCode: varchar("regionCode", { length: 20 }).notNull(),
  imagePath: varchar("imagePath", { length: 512 }).notNull(),
  thumbnailPath: varchar("thumbnailPath", { length: 512 }).notNull(),
  enabled: boolean("enabled").notNull().default(true),
  startsAt: timestamp("startsAt").notNull(),
  endsAt: timestamp("endsAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ audienceRegionIdx: index("staging_popup_ads_audience_region_idx").on(table.audience, table.regionCode, table.enabled) }));

export const stagingMeetups = mysqlTable("staging_meetups", {
  id: int("id").autoincrement().primaryKey(),
  fixtureKey: varchar("fixtureKey", { length: 96 }).notNull().unique(),
  title: varchar("title", { length: 160 }).notNull(),
  category: varchar("category", { length: 80 }).notNull(),
  description: text("description").notNull(),
  regionCode: varchar("regionCode", { length: 20 }).notNull(),
  regionLabel: varchar("regionLabel", { length: 160 }).notNull(),
  hostOpenId: varchar("hostOpenId", { length: 64 }).notNull(),
  imagePath: varchar("imagePath", { length: 512 }).notNull(),
  thumbnailPath: varchar("thumbnailPath", { length: 512 }).notNull(),
  startsAt: timestamp("startsAt").notNull(),
  endsAt: timestamp("endsAt").notNull(),
  maxParticipants: int("maxParticipants").notNull().default(12),
  status: mysqlEnum("status", ["open", "closed", "cancelled"]).notNull().default("open"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({ regionStatusIdx: index("staging_meetups_region_status_idx").on(table.regionCode, table.status, table.startsAt) }));

export const stagingPaymentScenarios = mysqlTable("staging_payment_scenarios", {
  id: int("id").autoincrement().primaryKey(),
  fixtureKey: varchar("fixtureKey", { length: 96 }).notNull().unique(),
  userOpenId: varchar("userOpenId", { length: 64 }).notNull(),
  scenario: varchar("scenario", { length: 48 }).notNull(),
  regionCode: varchar("regionCode", { length: 20 }).notNull(),
  paymentEnvironment: mysqlEnum("paymentEnvironment", ["test", "live"]).notNull().default("test"),
  amountKrw: int("amountKrw").notNull().default(0),
  status: varchar("status", { length: 40 }).notNull(),
  dueAt: timestamp("dueAt"),
  metadata: json("metadata").$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => ({
  userScenarioIdx: index("staging_payment_scenarios_user_idx").on(table.userOpenId, table.scenario),
  regionStatusIdx: index("staging_payment_scenarios_region_idx").on(table.regionCode, table.status),
}));


export const stagingMeetupParticipants = mysqlTable("staging_meetup_participants", {
  id: int("id").autoincrement().primaryKey(),
  meetupId: int("meetupId").notNull(),
  userOpenId: varchar("userOpenId", { length: 64 }).notNull(),
  status: mysqlEnum("status", ["joined", "cancelled"]).notNull().default("joined"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, table => ({
  meetupUserUnique: uniqueIndex("staging_meetup_participant_user_uq").on(table.meetupId, table.userOpenId),
  meetupStatusIdx: index("staging_meetup_participant_status_idx").on(table.meetupId, table.status),
}));
