import { boolean, date, index, int, json, mysqlEnum, mysqlTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";

/** Consumer-local typed bindings to Merchant's canonical physical tables. Keep column names/enums aligned with merchant/drizzle/schema.ts. */
export const businessAccounts = mysqlTable("business_accounts", {
  id: int("id").autoincrement().primaryKey(),
  publicId: varchar("publicId", { length: 36 }).notNull(),
  businessName: varchar("businessName", { length: 160 }).notNull(),
  businessRegistrationHash: varchar("businessRegistrationHash", { length: 64 }),
  verificationStatus: mysqlEnum("verificationStatus", ["unverified", "pending", "verified", "rejected"]).default("unverified").notNull(),
});

export const consumerProfiles = mysqlTable("consumer_profiles", {
  userId: int("userId").primaryKey(),
  gender: mysqlEnum("gender", ["female", "male", "other", "prefer_not_to_say"]).notNull(),
  ageBand: mysqlEnum("ageBand", ["10s", "20s", "30s", "40s", "50plus"]).notNull(),
  regionCode: varchar("regionCode", { length: 10 }).notNull(),
  phoneCiphertext: text("phoneCiphertext"),
  phoneVerifiedAt: timestamp("phoneVerifiedAt"),
});

export const businessStores = mysqlTable("business_stores", {
  id: int("id").autoincrement().primaryKey(),
  publicId: varchar("publicId", { length: 36 }).notNull(),
  accountId: int("accountId").notNull(),
  name: varchar("name", { length: 160 }).notNull(),
  category: varchar("category", { length: 80 }).notNull(),
  province: varchar("province", { length: 80 }).notNull(),
  district: varchar("district", { length: 80 }).notNull(),
  dong: varchar("dong", { length: 100 }).notNull(),
  dongCode: varchar("dongCode", { length: 20 }).notNull(),
  roadAddress: varchar("roadAddress", { length: 300 }).notNull(),
  latitude: varchar("latitude", { length: 32 }),
  longitude: varchar("longitude", { length: 32 }),
  operatingStatus: mysqlEnum("operatingStatus", ["open", "break", "closed"]).default("open").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
});

export const businessStoreAssets = mysqlTable("business_store_assets", {
  id: int("id").autoincrement().primaryKey(),
  publicId: varchar("publicId", { length: 36 }).notNull(),
  accountId: int("accountId").notNull(),
  storeId: int("storeId"),
  assetType: mysqlEnum("assetType", ["business_certificate", "store_photo", "coupon_image", "coupon_video"]).notNull(),
  storageKey: varchar("storageKey", { length: 512 }).notNull(),
  mimeType: varchar("mimeType", { length: 120 }).notNull(),
  isPrimary: boolean("isPrimary").default(false).notNull(),
  displayOrder: int("displayOrder").default(0).notNull(),
  deletedAt: timestamp("deletedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [index("consumer_binding_store_assets_scope_idx").on(table.storeId)]);

export const businessCoupons = mysqlTable("business_coupons", {
  id: int("id").autoincrement().primaryKey(),
  publicId: varchar("publicId", { length: 36 }).notNull(),
  accountId: int("accountId").notNull(),
  storeId: int("storeId").notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  description: text("description").notNull(),
  couponType: mysqlEnum("couponType", ["special", "discount", "trial", "hq_free", "meetup"]).notNull(),
  discountMode: mysqlEnum("discountMode", ["rate", "amount", "service"]).notNull(),
  discountValue: int("discountValue").default(0).notNull(),
  originalPrice: int("originalPrice").default(0).notNull(),
  serviceGift: varchar("serviceGift", { length: 255 }).default("").notNull(),
  startsOn: date("startsOn").notNull(),
  endsOn: date("endsOn").notNull(),
  quantity: int("quantity").notNull(),
  distributionMultiplier: int("distributionMultiplier").default(3).notNull(),
  issuedCount: int("issuedCount").default(0).notNull(),
  redeemedCount: int("redeemedCount").default(0).notNull(),
  remaining: int("remaining").notNull(),
  freeDistributionMode: mysqlEnum("freeDistributionMode", ["hq", "subscription", "hq_review"]),
  freeDistributionStatus: mysqlEnum("freeDistributionStatus", ["not_required", "pending_review", "approved", "rejected", "sent"]).default("not_required").notNull(),
  freeDistributionRejectionReason: varchar("freeDistributionRejectionReason", { length: 300 }),
  targetRegions: json("targetRegions").notNull(),
  targetGender: mysqlEnum("targetGender", ["all", "female", "male"]).default("all").notNull(),
  targetAges: json("targetAges").notNull(),
  minorRestricted: boolean("minorRestricted").default(false).notNull(),
  isAdultOnly: boolean("isAdultOnly").default(false).notNull(),
  adultApprovalStatus: mysqlEnum("adultApprovalStatus", ["not_required", "pending_approval", "approved", "rejected"]).default("not_required").notNull(),
  radiusKm: int("radiusKm").default(5).notNull(),
  mediaAssetPublicIds: json("mediaAssetPublicIds").notNull(),
  status: mysqlEnum("status", ["draft", "active", "paused", "ended", "closed"]).default("draft").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, table => [
  index("consumer_binding_business_coupon_active_idx").on(table.status, table.startsOn, table.endsOn),
  index("consumer_binding_business_coupon_store_idx").on(table.storeId, table.status),
]);

/** Consumer-local bindings to Merchant's canonical trial and chat tables. */
export const businessTrialCampaigns = mysqlTable("business_trial_campaigns", {
  id: int("id").autoincrement().primaryKey(),
  publicId: varchar("publicId", { length: 36 }).notNull(),
  accountId: int("accountId").notNull(),
  storeId: int("storeId").notNull(),
  couponId: int("couponId"),
  title: varchar("title", { length: 160 }).notNull(),
  recruitmentGoal: int("recruitmentGoal").notNull(),
  selectedCount: int("selectedCount").default(0).notNull(),
  requiredGender: mysqlEnum("requiredGender", ["all", "female", "male"]).default("all").notNull(),
  requiredAgeBands: json("requiredAgeBands").$type<string[]>().notNull(),
  minorRestricted: boolean("minorRestricted").default(false).notNull(),
  targetRegionCodes: json("targetRegionCodes").$type<string[]>().notNull(),
  reviewChannels: json("reviewChannels").$type<string[]>().notNull(),
  status: mysqlEnum("status", ["draft", "open", "paused", "closed"]).default("draft").notNull(),
  applicationEndsOn: date("applicationEndsOn"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export const businessTrialApplications = mysqlTable("business_trial_applications", {
  id: int("id").autoincrement().primaryKey(),
  publicId: varchar("publicId", { length: 36 }).notNull(),
  accountId: int("accountId").notNull(),
  storeId: int("storeId").notNull(),
  campaignId: int("campaignId").notNull(),
  consumerUserId: int("consumerUserId").notNull(),
  nickname: varchar("nickname", { length: 80 }).notNull(),
  phoneCiphertext: text("phoneCiphertext"),
  contactConsentAt: timestamp("contactConsentAt"),
  contactNoticeVersion: varchar("contactNoticeVersion", { length: 40 }),
  preferredDate: date("preferredDate"),
  preferredTime: varchar("preferredTime", { length: 5 }),
  preferredEndTime: varchar("preferredEndTime", { length: 5 }),
  reviewChannels: json("reviewChannels").$type<string[]>().notNull(),
  motivationCiphertext: text("motivationCiphertext"),
  status: mysqlEnum("status", ["pending", "selected", "rejected", "visited", "closed"]).default("pending").notNull(),
  idempotencyKey: varchar("idempotencyKey", { length: 128 }).notNull(),
  reviewedByUserId: int("reviewedByUserId"),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, table => [
  uniqueIndex("consumer_binding_trial_application_public_idx").on(table.publicId),
  uniqueIndex("consumer_binding_trial_application_campaign_user_idx").on(table.campaignId, table.consumerUserId),
  uniqueIndex("consumer_binding_trial_application_idem_idx").on(table.consumerUserId, table.idempotencyKey),
  index("consumer_binding_trial_application_store_idx").on(table.storeId, table.status, table.createdAt),
]);

export const businessConversations = mysqlTable("business_conversations", {
  id: int("id").autoincrement().primaryKey(),
  publicId: varchar("publicId", { length: 36 }).notNull(),
  accountId: int("accountId").notNull(),
  storeId: int("storeId").notNull(),
  bookingId: int("bookingId"),
  trialApplicationId: int("trialApplicationId"),
  consumerUserId: int("consumerUserId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, table => [
  uniqueIndex("consumer_binding_conversation_public_idx").on(table.publicId),
  uniqueIndex("consumer_binding_conversation_trial_idx").on(table.trialApplicationId),
]);

export const businessConversationMessages = mysqlTable("business_conversation_messages", {
  id: int("id").autoincrement().primaryKey(),
  publicId: varchar("publicId", { length: 36 }).notNull(),
  conversationId: int("conversationId").notNull(),
  senderUserId: int("senderUserId").notNull(),
  senderKind: mysqlEnum("senderKind", ["business", "consumer"]).notNull(),
  bodyCiphertext: text("bodyCiphertext").notNull(),
  idempotencyKey: varchar("idempotencyKey", { length: 128 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [
  uniqueIndex("consumer_binding_business_message_public_idx").on(table.publicId),
  uniqueIndex("consumer_binding_business_message_idem_idx").on(table.conversationId, table.idempotencyKey),
  index("consumer_binding_business_message_timeline_idx").on(table.conversationId, table.createdAt),
]);

export const businessCouponClaims = mysqlTable("business_coupon_claims", {
  id: int("id").autoincrement().primaryKey(),
  publicId: varchar("publicId", { length: 36 }).notNull(),
  couponId: int("couponId").notNull(),
  storeId: int("storeId").notNull(),
  consumerUserId: int("consumerUserId").notNull(),
  businessRegistrationHashAtClaim: varchar("businessRegistrationHashAtClaim", { length: 64 }),
  monthKey: varchar("monthKey", { length: 7 }).notNull(),
  status: mysqlEnum("status", ["available", "redeemed", "expired", "closed", "returned"]).default("available").notNull(),
  idempotencyKey: varchar("idempotencyKey", { length: 128 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
}, table => [
  uniqueIndex("consumer_binding_business_coupon_claim_month_idx").on(table.couponId, table.consumerUserId, table.monthKey),
  uniqueIndex("consumer_binding_business_coupon_claim_idem_idx").on(table.consumerUserId, table.idempotencyKey),
  index("consumer_binding_business_coupon_claim_user_idx").on(table.consumerUserId, table.createdAt),
]);

export const businessCouponRedemptions = mysqlTable("business_coupon_redemptions", {
  id: int("id").autoincrement().primaryKey(),
  publicId: varchar("publicId", { length: 36 }).notNull(),
  couponId: int("couponId").notNull(),
  claimId: int("claimId").notNull(),
  storeId: int("storeId").notNull(),
  redeemedByUserId: int("redeemedByUserId").notNull(),
  idempotencyKey: varchar("idempotencyKey", { length: 128 }).notNull(),
  benefitAmount: int("benefitAmount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export const businessCouponReviews = mysqlTable("business_coupon_reviews", {
  id: int("id").autoincrement().primaryKey(),
  publicId: varchar("publicId", { length: 36 }).notNull(),
  claimId: int("claimId").notNull(),
  couponId: int("couponId").notNull(),
  storeId: int("storeId").notNull(),
  consumerUserId: int("consumerUserId").notNull(),
  rating: int("rating").notNull(),
  tags: json("tags").$type<string[]>().notNull(),
  text: text("text").notNull(),
  deletedAt: timestamp("deletedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
}, table => [
  uniqueIndex("business_coupon_reviews_publicId_uq").on(table.publicId),
  uniqueIndex("business_coupon_review_claim_uq").on(table.claimId),
  index("business_coupon_review_store_created_idx").on(table.storeId, table.createdAt),
  index("business_coupon_review_coupon_created_idx").on(table.couponId, table.createdAt),
  index("business_coupon_review_owner_idx").on(table.consumerUserId, table.deletedAt),
]);


export const businessStoreMemberships = mysqlTable("business_store_memberships", {
  id: int("id").autoincrement().primaryKey(),
  storeId: int("storeId").notNull(),
  plan: mysqlEnum("plan", ["meetup_monthly_presence"]).default("meetup_monthly_presence").notNull(),
  status: mysqlEnum("status", ["inactive", "pending", "active", "cancelled", "expired"]).default("inactive").notNull(),
  startsAt: timestamp("startsAt"),
  endsAt: timestamp("endsAt"),
  activatedByUserId: int("activatedByUserId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});


export const businessStoreSubscriptions = mysqlTable("business_store_subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  storeId: int("storeId").notNull(),
  status: mysqlEnum("status", ["pending", "active", "cancelled", "expired"]).default("pending").notNull(),
  monthlyFeeKrw: int("monthlyFeeKrw").default(10000).notNull(),
  currentPeriodStartedAt: timestamp("currentPeriodStartedAt"),
  currentPeriodEndsOn: date("currentPeriodEndsOn"),
  lastPaidAt: timestamp("lastPaidAt"),
  lastPaymentStatus: varchar("lastPaymentStatus", { length: 32 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});
