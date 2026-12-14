var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};

// consumer/drizzle/business-coupon-schema.ts
import { boolean as boolean3, date as date2, index as index3, int as int3, json as json2, mysqlEnum as mysqlEnum3, mysqlTable as mysqlTable3, text as text3, timestamp as timestamp3, uniqueIndex as uniqueIndex3, varchar as varchar3 } from "drizzle-orm/mysql-core";
var businessAccounts2, consumerProfiles2, businessStores, businessStoreAssets, businessCoupons, businessTrialCampaigns, businessTrialApplications, businessConversations, businessConversationMessages, businessCouponClaims, businessCouponRedemptions, businessCouponReviews2, businessStoreMemberships, businessStoreSubscriptions;
var init_business_coupon_schema = __esm({
  "consumer/drizzle/business-coupon-schema.ts"() {
    "use strict";
    businessAccounts2 = mysqlTable3("business_accounts", {
      id: int3("id").autoincrement().primaryKey(),
      publicId: varchar3("publicId", { length: 36 }).notNull(),
      businessName: varchar3("businessName", { length: 160 }).notNull(),
      businessRegistrationHash: varchar3("businessRegistrationHash", { length: 64 }),
      verificationStatus: mysqlEnum3("verificationStatus", ["unverified", "pending", "verified", "rejected"]).default("unverified").notNull()
    });
    consumerProfiles2 = mysqlTable3("consumer_profiles", {
      userId: int3("userId").primaryKey(),
      gender: mysqlEnum3("gender", ["female", "male", "other", "prefer_not_to_say"]).notNull(),
      ageBand: mysqlEnum3("ageBand", ["10s", "20s", "30s", "40s", "50plus"]).notNull(),
      regionCode: varchar3("regionCode", { length: 10 }).notNull(),
      phoneCiphertext: text3("phoneCiphertext"),
      phoneVerifiedAt: timestamp3("phoneVerifiedAt")
    });
    businessStores = mysqlTable3("business_stores", {
      id: int3("id").autoincrement().primaryKey(),
      publicId: varchar3("publicId", { length: 36 }).notNull(),
      accountId: int3("accountId").notNull(),
      name: varchar3("name", { length: 160 }).notNull(),
      category: varchar3("category", { length: 80 }).notNull(),
      province: varchar3("province", { length: 80 }).notNull(),
      district: varchar3("district", { length: 80 }).notNull(),
      dong: varchar3("dong", { length: 100 }).notNull(),
      dongCode: varchar3("dongCode", { length: 20 }).notNull(),
      roadAddress: varchar3("roadAddress", { length: 300 }).notNull(),
      latitude: varchar3("latitude", { length: 32 }),
      longitude: varchar3("longitude", { length: 32 }),
      operatingStatus: mysqlEnum3("operatingStatus", ["open", "break", "closed"]).default("open").notNull(),
      isActive: boolean3("isActive").default(true).notNull()
    });
    businessStoreAssets = mysqlTable3("business_store_assets", {
      id: int3("id").autoincrement().primaryKey(),
      publicId: varchar3("publicId", { length: 36 }).notNull(),
      accountId: int3("accountId").notNull(),
      storeId: int3("storeId"),
      assetType: mysqlEnum3("assetType", ["business_certificate", "store_photo", "coupon_image", "coupon_video"]).notNull(),
      storageKey: varchar3("storageKey", { length: 512 }).notNull(),
      mimeType: varchar3("mimeType", { length: 120 }).notNull(),
      isPrimary: boolean3("isPrimary").default(false).notNull(),
      displayOrder: int3("displayOrder").default(0).notNull(),
      deletedAt: timestamp3("deletedAt"),
      createdAt: timestamp3("createdAt").defaultNow().notNull()
    }, (table) => [index3("consumer_binding_store_assets_scope_idx").on(table.storeId)]);
    businessCoupons = mysqlTable3("business_coupons", {
      id: int3("id").autoincrement().primaryKey(),
      publicId: varchar3("publicId", { length: 36 }).notNull(),
      accountId: int3("accountId").notNull(),
      storeId: int3("storeId").notNull(),
      title: varchar3("title", { length: 160 }).notNull(),
      description: text3("description").notNull(),
      couponType: mysqlEnum3("couponType", ["special", "discount", "trial", "hq_free", "meetup"]).notNull(),
      discountMode: mysqlEnum3("discountMode", ["rate", "amount", "service"]).notNull(),
      discountValue: int3("discountValue").default(0).notNull(),
      originalPrice: int3("originalPrice").default(0).notNull(),
      serviceGift: varchar3("serviceGift", { length: 255 }).default("").notNull(),
      startsOn: date2("startsOn").notNull(),
      endsOn: date2("endsOn").notNull(),
      quantity: int3("quantity").notNull(),
      distributionMultiplier: int3("distributionMultiplier").default(3).notNull(),
      issuedCount: int3("issuedCount").default(0).notNull(),
      redeemedCount: int3("redeemedCount").default(0).notNull(),
      remaining: int3("remaining").notNull(),
      freeDistributionMode: mysqlEnum3("freeDistributionMode", ["hq", "subscription", "hq_review"]),
      freeDistributionStatus: mysqlEnum3("freeDistributionStatus", ["not_required", "pending_review", "approved", "rejected", "sent"]).default("not_required").notNull(),
      freeDistributionRejectionReason: varchar3("freeDistributionRejectionReason", { length: 300 }),
      targetRegions: json2("targetRegions").notNull(),
      targetGender: mysqlEnum3("targetGender", ["all", "female", "male"]).default("all").notNull(),
      targetAges: json2("targetAges").notNull(),
      minorRestricted: boolean3("minorRestricted").default(false).notNull(),
      isAdultOnly: boolean3("isAdultOnly").default(false).notNull(),
      adultApprovalStatus: mysqlEnum3("adultApprovalStatus", ["not_required", "pending_approval", "approved", "rejected"]).default("not_required").notNull(),
      radiusKm: int3("radiusKm").default(5).notNull(),
      mediaAssetPublicIds: json2("mediaAssetPublicIds").notNull(),
      status: mysqlEnum3("status", ["draft", "active", "paused", "ended", "closed"]).default("draft").notNull(),
      createdAt: timestamp3("createdAt").defaultNow().notNull(),
      updatedAt: timestamp3("updatedAt").defaultNow().notNull()
    }, (table) => [
      index3("consumer_binding_business_coupon_active_idx").on(table.status, table.startsOn, table.endsOn),
      index3("consumer_binding_business_coupon_store_idx").on(table.storeId, table.status)
    ]);
    businessTrialCampaigns = mysqlTable3("business_trial_campaigns", {
      id: int3("id").autoincrement().primaryKey(),
      publicId: varchar3("publicId", { length: 36 }).notNull(),
      accountId: int3("accountId").notNull(),
      storeId: int3("storeId").notNull(),
      couponId: int3("couponId"),
      title: varchar3("title", { length: 160 }).notNull(),
      recruitmentGoal: int3("recruitmentGoal").notNull(),
      selectedCount: int3("selectedCount").default(0).notNull(),
      requiredGender: mysqlEnum3("requiredGender", ["all", "female", "male"]).default("all").notNull(),
      requiredAgeBands: json2("requiredAgeBands").$type().notNull(),
      minorRestricted: boolean3("minorRestricted").default(false).notNull(),
      targetRegionCodes: json2("targetRegionCodes").$type().notNull(),
      reviewChannels: json2("reviewChannels").$type().notNull(),
      status: mysqlEnum3("status", ["draft", "open", "paused", "closed"]).default("draft").notNull(),
      applicationEndsOn: date2("applicationEndsOn"),
      createdAt: timestamp3("createdAt").defaultNow().notNull(),
      updatedAt: timestamp3("updatedAt").defaultNow().notNull()
    });
    businessTrialApplications = mysqlTable3("business_trial_applications", {
      id: int3("id").autoincrement().primaryKey(),
      publicId: varchar3("publicId", { length: 36 }).notNull(),
      accountId: int3("accountId").notNull(),
      storeId: int3("storeId").notNull(),
      campaignId: int3("campaignId").notNull(),
      consumerUserId: int3("consumerUserId").notNull(),
      nickname: varchar3("nickname", { length: 80 }).notNull(),
      phoneCiphertext: text3("phoneCiphertext"),
      contactConsentAt: timestamp3("contactConsentAt"),
      contactNoticeVersion: varchar3("contactNoticeVersion", { length: 40 }),
      preferredDate: date2("preferredDate"),
      preferredTime: varchar3("preferredTime", { length: 5 }),
      preferredEndTime: varchar3("preferredEndTime", { length: 5 }),
      reviewChannels: json2("reviewChannels").$type().notNull(),
      motivationCiphertext: text3("motivationCiphertext"),
      status: mysqlEnum3("status", ["pending", "selected", "rejected", "visited", "closed"]).default("pending").notNull(),
      idempotencyKey: varchar3("idempotencyKey", { length: 128 }).notNull(),
      reviewedByUserId: int3("reviewedByUserId"),
      reviewedAt: timestamp3("reviewedAt"),
      createdAt: timestamp3("createdAt").defaultNow().notNull(),
      updatedAt: timestamp3("updatedAt").defaultNow().notNull()
    }, (table) => [
      uniqueIndex3("consumer_binding_trial_application_public_idx").on(table.publicId),
      uniqueIndex3("consumer_binding_trial_application_campaign_user_idx").on(table.campaignId, table.consumerUserId),
      uniqueIndex3("consumer_binding_trial_application_idem_idx").on(table.consumerUserId, table.idempotencyKey),
      index3("consumer_binding_trial_application_store_idx").on(table.storeId, table.status, table.createdAt)
    ]);
    businessConversations = mysqlTable3("business_conversations", {
      id: int3("id").autoincrement().primaryKey(),
      publicId: varchar3("publicId", { length: 36 }).notNull(),
      accountId: int3("accountId").notNull(),
      storeId: int3("storeId").notNull(),
      bookingId: int3("bookingId"),
      trialApplicationId: int3("trialApplicationId"),
      consumerUserId: int3("consumerUserId").notNull(),
      createdAt: timestamp3("createdAt").defaultNow().notNull(),
      updatedAt: timestamp3("updatedAt").defaultNow().notNull()
    }, (table) => [
      uniqueIndex3("consumer_binding_conversation_public_idx").on(table.publicId),
      uniqueIndex3("consumer_binding_conversation_trial_idx").on(table.trialApplicationId)
    ]);
    businessConversationMessages = mysqlTable3("business_conversation_messages", {
      id: int3("id").autoincrement().primaryKey(),
      publicId: varchar3("publicId", { length: 36 }).notNull(),
      conversationId: int3("conversationId").notNull(),
      senderUserId: int3("senderUserId").notNull(),
      senderKind: mysqlEnum3("senderKind", ["business", "consumer"]).notNull(),
      bodyCiphertext: text3("bodyCiphertext").notNull(),
      idempotencyKey: varchar3("idempotencyKey", { length: 128 }).notNull(),
      createdAt: timestamp3("createdAt").defaultNow().notNull()
    }, (table) => [
      uniqueIndex3("consumer_binding_business_message_public_idx").on(table.publicId),
      uniqueIndex3("consumer_binding_business_message_idem_idx").on(table.conversationId, table.idempotencyKey),
      index3("consumer_binding_business_message_timeline_idx").on(table.conversationId, table.createdAt)
    ]);
    businessCouponClaims = mysqlTable3("business_coupon_claims", {
      id: int3("id").autoincrement().primaryKey(),
      publicId: varchar3("publicId", { length: 36 }).notNull(),
      couponId: int3("couponId").notNull(),
      storeId: int3("storeId").notNull(),
      consumerUserId: int3("consumerUserId").notNull(),
      businessRegistrationHashAtClaim: varchar3("businessRegistrationHashAtClaim", { length: 64 }),
      monthKey: varchar3("monthKey", { length: 7 }).notNull(),
      status: mysqlEnum3("status", ["available", "redeemed", "expired", "closed", "returned"]).default("available").notNull(),
      idempotencyKey: varchar3("idempotencyKey", { length: 128 }).notNull(),
      createdAt: timestamp3("createdAt").defaultNow().notNull()
    }, (table) => [
      uniqueIndex3("consumer_binding_business_coupon_claim_month_idx").on(table.couponId, table.consumerUserId, table.monthKey),
      uniqueIndex3("consumer_binding_business_coupon_claim_idem_idx").on(table.consumerUserId, table.idempotencyKey),
      index3("consumer_binding_business_coupon_claim_user_idx").on(table.consumerUserId, table.createdAt)
    ]);
    businessCouponRedemptions = mysqlTable3("business_coupon_redemptions", {
      id: int3("id").autoincrement().primaryKey(),
      publicId: varchar3("publicId", { length: 36 }).notNull(),
      couponId: int3("couponId").notNull(),
      claimId: int3("claimId").notNull(),
      storeId: int3("storeId").notNull(),
      redeemedByUserId: int3("redeemedByUserId").notNull(),
      idempotencyKey: varchar3("idempotencyKey", { length: 128 }).notNull(),
      benefitAmount: int3("benefitAmount").default(0).notNull(),
      createdAt: timestamp3("createdAt").defaultNow().notNull()
    });
    businessCouponReviews2 = mysqlTable3("business_coupon_reviews", {
      id: int3("id").autoincrement().primaryKey(),
      publicId: varchar3("publicId", { length: 36 }).notNull(),
      claimId: int3("claimId").notNull(),
      couponId: int3("couponId").notNull(),
      storeId: int3("storeId").notNull(),
      consumerUserId: int3("consumerUserId").notNull(),
      rating: int3("rating").notNull(),
      tags: json2("tags").$type().notNull(),
      text: text3("text").notNull(),
      deletedAt: timestamp3("deletedAt"),
      createdAt: timestamp3("createdAt").defaultNow().notNull(),
      updatedAt: timestamp3("updatedAt").defaultNow().notNull()
    }, (table) => [
      uniqueIndex3("business_coupon_reviews_publicId_uq").on(table.publicId),
      uniqueIndex3("business_coupon_review_claim_uq").on(table.claimId),
      index3("business_coupon_review_store_created_idx").on(table.storeId, table.createdAt),
      index3("business_coupon_review_coupon_created_idx").on(table.couponId, table.createdAt),
      index3("business_coupon_review_owner_idx").on(table.consumerUserId, table.deletedAt)
    ]);
    businessStoreMemberships = mysqlTable3("business_store_memberships", {
      id: int3("id").autoincrement().primaryKey(),
      storeId: int3("storeId").notNull(),
      plan: mysqlEnum3("plan", ["meetup_monthly_presence"]).default("meetup_monthly_presence").notNull(),
      status: mysqlEnum3("status", ["inactive", "pending", "active", "cancelled", "expired"]).default("inactive").notNull(),
      startsAt: timestamp3("startsAt"),
      endsAt: timestamp3("endsAt"),
      activatedByUserId: int3("activatedByUserId"),
      createdAt: timestamp3("createdAt").defaultNow().notNull(),
      updatedAt: timestamp3("updatedAt").defaultNow().notNull()
    });
    businessStoreSubscriptions = mysqlTable3("business_store_subscriptions", {
      id: int3("id").autoincrement().primaryKey(),
      storeId: int3("storeId").notNull(),
      status: mysqlEnum3("status", ["pending", "active", "cancelled", "expired"]).default("pending").notNull(),
      monthlyFeeKrw: int3("monthlyFeeKrw").default(1e4).notNull(),
      currentPeriodStartedAt: timestamp3("currentPeriodStartedAt"),
      currentPeriodEndsOn: date2("currentPeriodEndsOn"),
      lastPaidAt: timestamp3("lastPaidAt"),
      lastPaymentStatus: varchar3("lastPaymentStatus", { length: 32 }),
      createdAt: timestamp3("createdAt").defaultNow().notNull(),
      updatedAt: timestamp3("updatedAt").defaultNow().notNull()
    });
  }
});

// consumer/drizzle/schema.ts
import { bigint, boolean as boolean4, double, index as index4, int as int4, json as json3, mysqlEnum as mysqlEnum4, mysqlTable as mysqlTable4, text as text4, timestamp as timestamp4, uniqueIndex as uniqueIndex4, varchar as varchar4 } from "drizzle-orm/mysql-core";
var users3, membershipSubscriptions2, consumerPhoneIdentities3, mediaFiles, dashboardEvents, membershipPayments, partnerApplications, partnerSettlements, communicationRooms, communicationMembers, communicationMessages, communicationPushSubscriptions, marketplaceListings, marketplaceListingFavorites2, consumerFavoriteStores, consumerFavoriteCoupons, marketplaceChatRooms, marketplaceChatMessages, marketplaceUserBlocks, marketplaceChatReports, consumerCoupons, consumerUserCoupons, consumerOrders, consumerReservations, consumerSubscriptions, consumerCampaignApplications, identityVerifications, identityConsents, consumerAppNotifications2;
var init_schema = __esm({
  "consumer/drizzle/schema.ts"() {
    "use strict";
    init_business_coupon_schema();
    init_business_coupon_schema();
    init_business_coupon_schema();
    users3 = mysqlTable4("users", {
      id: int4("id").autoincrement().primaryKey(),
      openId: varchar4("openId", { length: 64 }).notNull().unique(),
      name: text4("name"),
      email: varchar4("email", { length: 320 }),
      loginMethod: varchar4("loginMethod", { length: 64 }),
      role: mysqlEnum4("role", ["user", "admin"]).default("user").notNull(),
      createdAt: timestamp4("createdAt").defaultNow().notNull(),
      updatedAt: timestamp4("updatedAt").defaultNow().onUpdateNow().notNull(),
      lastSignedIn: timestamp4("lastSignedIn").defaultNow().notNull()
    });
    membershipSubscriptions2 = mysqlTable4("membership_subscriptions", {
      id: int4("id").autoincrement().primaryKey(),
      userOpenId: varchar4("userOpenId", { length: 64 }).notNull(),
      paymentEnvironment: mysqlEnum4("paymentEnvironment", ["test", "live"]).notNull(),
      status: mysqlEnum4("status", ["PENDING", "INCOMPLETE", "ACTIVE", "PAST_DUE", "CANCELED"]).notNull().default("PENDING"),
      periodStart: timestamp4("periodStart"),
      periodEnd: timestamp4("periodEnd"),
      nextBillingAt: timestamp4("nextBillingAt"),
      cancelAtPeriodEnd: boolean4("cancelAtPeriodEnd").notNull().default(false),
      billingKeyCiphertext: text4("billingKeyCiphertext"),
      billingKeyIv: varchar4("billingKeyIv", { length: 32 }),
      billingKeyTag: varchar4("billingKeyTag", { length: 32 }),
      cardName: varchar4("cardName", { length: 128 }),
      maskedCard: varchar4("maskedCard", { length: 64 }),
      createdAt: timestamp4("createdAt").defaultNow().notNull(),
      updatedAt: timestamp4("updatedAt").defaultNow().onUpdateNow().notNull()
    }, (table) => ({
      userEnvironmentIdx: index4("membership_sub_user_env_idx").on(table.userOpenId, table.paymentEnvironment),
      dueIdx: index4("membership_sub_due_idx").on(table.paymentEnvironment, table.status, table.cancelAtPeriodEnd, table.nextBillingAt)
    }));
    consumerPhoneIdentities3 = mysqlTable4("consumer_phone_identities", {
      id: int4("id").autoincrement().primaryKey(),
      userOpenId: varchar4("userOpenId", { length: 64 }).notNull(),
      diHash: varchar4("diHash", { length: 64 }).notNull(),
      phoneHash: varchar4("phoneHash", { length: 64 }).notNull(),
      phoneCiphertext: text4("phoneCiphertext").notNull(),
      phoneIv: varchar4("phoneIv", { length: 32 }).notNull(),
      phoneTag: varchar4("phoneTag", { length: 32 }).notNull(),
      providerVerificationId: varchar4("providerVerificationId", { length: 128 }).notNull(),
      providerChannelId: varchar4("providerChannelId", { length: 128 }).notNull(),
      identitySource: mysqlEnum4("identitySource", ["provider", "staging_test"]).notNull().default("provider"),
      gender: mysqlEnum4("gender", ["MALE", "FEMALE", "OTHER"]).notNull(),
      ageBand: mysqlEnum4("ageBand", ["UNDER_14", "14_18", "19_29", "30_39", "40_49", "50_59", "60_PLUS"]).notNull(),
      couponMembershipExemptionUntil: timestamp4("couponMembershipExemptionUntil"),
      verifiedAt: timestamp4("verifiedAt").notNull(),
      createdAt: timestamp4("createdAt").defaultNow().notNull(),
      updatedAt: timestamp4("updatedAt").defaultNow().onUpdateNow().notNull()
    }, (table) => ({
      userUnique: uniqueIndex4("consumer_phone_user_uq").on(table.userOpenId),
      diUnique: uniqueIndex4("consumer_phone_di_uq").on(table.diHash),
      verificationUnique: uniqueIndex4("consumer_phone_verification_uq").on(table.providerVerificationId),
      phoneLookupIdx: index4("consumer_phone_hash_idx").on(table.phoneHash)
    }));
    mediaFiles = mysqlTable4("mediaFiles", {
      id: int4("id").autoincrement().primaryKey(),
      ownerId: int4("ownerId").notNull(),
      fileKey: varchar4("fileKey", { length: 512 }).notNull().unique(),
      url: varchar4("url", { length: 768 }).notNull(),
      originalName: varchar4("originalName", { length: 255 }).notNull(),
      mimeType: varchar4("mimeType", { length: 128 }).notNull(),
      sizeBytes: int4("sizeBytes").notNull(),
      createdAt: timestamp4("createdAt").defaultNow().notNull()
    }, (table) => ({ ownerCreatedIdx: index4("mediaFiles_owner_created_idx").on(table.ownerId, table.createdAt) }));
    dashboardEvents = mysqlTable4("dashboardEvents", { id: int4("id").autoincrement().primaryKey(), eventId: varchar4("eventId", { length: 64 }).notNull().unique(), eventType: varchar4("eventType", { length: 96 }).notNull(), clientUserId: varchar4("clientUserId", { length: 128 }), actorUserId: int4("actorUserId"), payload: json3("payload").notNull(), status: mysqlEnum4("status", ["PENDING", "SENT", "FAILED", "ACKNOWLEDGED"]).default("PENDING").notNull(), failureReason: text4("failureReason"), createdAt: timestamp4("createdAt").defaultNow().notNull(), updatedAt: timestamp4("updatedAt").defaultNow().onUpdateNow().notNull() }, (table) => ({ typeStatusIdx: index4("dashboard_events_type_status_idx").on(table.eventType, table.status), createdIdx: index4("dashboard_events_created_idx").on(table.createdAt) }));
    membershipPayments = mysqlTable4("membershipPayments", { id: int4("id").autoincrement().primaryKey(), eventId: varchar4("eventId", { length: 64 }).notNull().unique(), clientUserId: varchar4("clientUserId", { length: 128 }).notNull(), displayName: varchar4("displayName", { length: 120 }), amount: int4("amount").notNull(), method: varchar4("method", { length: 32 }).notNull(), status: mysqlEnum4("status", ["PENDING", "CONFIRMED", "REJECTED"]).default("PENDING").notNull(), createdAt: timestamp4("createdAt").defaultNow().notNull() }, (table) => ({ statusIdx: index4("membership_payments_status_idx").on(table.status) }));
    partnerApplications = mysqlTable4("partnerApplications", { id: int4("id").autoincrement().primaryKey(), eventId: varchar4("eventId", { length: 64 }).notNull().unique(), clientUserId: varchar4("clientUserId", { length: 128 }).notNull(), applicantName: varchar4("applicantName", { length: 120 }).notNull(), phone: varchar4("phone", { length: 40 }).notNull(), bank: varchar4("bank", { length: 80 }).notNull(), accountNumber: varchar4("accountNumber", { length: 40 }).notNull(), accountHolder: varchar4("accountHolder", { length: 120 }).notNull(), isRecurringSubscription: boolean4("isRecurringSubscription").default(true).notNull(), isPartnerApplication: boolean4("isPartnerApplication").default(true).notNull(), bankbookFileUrl: varchar4("bankbookFileUrl", { length: 768 }), status: mysqlEnum4("status", ["PENDING", "APPROVED", "REJECTED"]).default("PENDING").notNull(), createdAt: timestamp4("createdAt").defaultNow().notNull() }, (table) => ({ statusIdx: index4("partner_applications_status_idx").on(table.status) }));
    partnerSettlements = mysqlTable4("partnerSettlements", { id: int4("id").autoincrement().primaryKey(), clientUserId: varchar4("clientUserId", { length: 128 }).notNull(), month: varchar4("month", { length: 7 }).notNull(), retainedSubscribers: int4("retainedSubscribers").default(0).notNull(), cancelledSubscribers: int4("cancelledSubscribers").default(0).notNull(), amount: int4("amount").default(0).notNull(), status: mysqlEnum4("status", ["PENDING", "PAID", "EXCLUDED"]).default("PENDING").notNull(), updatedAt: timestamp4("updatedAt").defaultNow().onUpdateNow().notNull() }, (table) => ({ userMonthIdx: index4("partner_settlements_user_month_idx").on(table.clientUserId, table.month) }));
    communicationRooms = mysqlTable4("communicationRooms", { id: int4("id").autoincrement().primaryKey(), meetingId: bigint("meetingId", { mode: "number" }).notNull(), meetingTitle: varchar4("meetingTitle", { length: 200 }).notNull(), roomType: varchar4("roomType", { length: 16 }).default("meet").notNull(), thumbnailUrl: varchar4("thumbnailUrl", { length: 768 }), category: varchar4("category", { length: 80 }), lastMessage: text4("lastMessage"), lastMessageAt: timestamp4("lastMessageAt"), createdAt: timestamp4("createdAt").defaultNow().notNull() }, (table) => ({ meetingIdx: index4("communication_rooms_meeting_idx").on(table.meetingId), meetingTypeUnique: uniqueIndex4("communication_rooms_meeting_type_unique").on(table.meetingId, table.roomType) }));
    communicationMembers = mysqlTable4("communicationMembers", { id: int4("id").autoincrement().primaryKey(), roomId: int4("roomId").notNull(), clientUserId: varchar4("clientUserId", { length: 128 }).notNull(), displayName: varchar4("displayName", { length: 120 }).notNull(), joinedAt: timestamp4("joinedAt").defaultNow().notNull(), leftAt: timestamp4("leftAt"), lastReadMessageId: int4("lastReadMessageId") }, (table) => ({ memberRoomIdx: index4("communication_members_room_user_idx").on(table.roomId, table.clientUserId), memberRoomUnique: uniqueIndex4("communication_members_room_user_unique").on(table.roomId, table.clientUserId) }));
    communicationMessages = mysqlTable4("communicationMessages", { id: int4("id").autoincrement().primaryKey(), roomId: int4("roomId").notNull(), clientMessageId: varchar4("clientMessageId", { length: 96 }).notNull().unique(), senderId: varchar4("senderId", { length: 128 }).notNull(), senderName: varchar4("senderName", { length: 120 }).notNull(), text: text4("text"), attachmentUrl: varchar4("attachmentUrl", { length: 768 }), attachmentType: varchar4("attachmentType", { length: 80 }), createdAt: timestamp4("createdAt").defaultNow().notNull() }, (table) => ({ roomCreatedIdx: index4("communication_messages_room_created_idx").on(table.roomId, table.createdAt) }));
    communicationPushSubscriptions = mysqlTable4("communicationPushSubscriptions", { id: int4("id").autoincrement().primaryKey(), clientUserId: varchar4("clientUserId", { length: 128 }).notNull(), endpoint: varchar4("endpoint", { length: 1024 }).notNull().unique(), subscription: json3("subscription").notNull(), createdAt: timestamp4("createdAt").defaultNow().notNull() });
    marketplaceListings = mysqlTable4("marketplaceListings", {
      listingId: varchar4("listingId", { length: 96 }).primaryKey(),
      sellerId: varchar4("sellerId", { length: 128 }).notNull(),
      sellerName: varchar4("sellerName", { length: 120 }).notNull(),
      title: varchar4("title", { length: 160 }).notNull(),
      category: varchar4("category", { length: 80 }).notNull(),
      price: int4("price"),
      description: text4("description").notNull(),
      regionCode: varchar4("regionCode", { length: 32 }).notNull(),
      regionLabel: varchar4("regionLabel", { length: 160 }).notNull(),
      photoUrls: json3("photoUrls").$type().notNull(),
      status: mysqlEnum4("status", ["\uD310\uB9E4\uC911", "\uC608\uC57D\uC911", "\uAC70\uB798\uC644\uB8CC"]).default("\uD310\uB9E4\uC911").notNull(),
      createdAt: timestamp4("createdAt").defaultNow().notNull(),
      updatedAt: timestamp4("updatedAt").defaultNow().onUpdateNow().notNull()
    }, (table) => ({ regionStatusIdx: index4("marketplace_listings_region_status_idx").on(table.regionCode, table.status), sellerIdx: index4("marketplace_listings_seller_idx").on(table.sellerId) }));
    marketplaceListingFavorites2 = mysqlTable4("marketplaceListingFavorites", {
      id: int4("id").autoincrement().primaryKey(),
      userOpenId: varchar4("userOpenId", { length: 64 }).notNull(),
      listingId: varchar4("listingId", { length: 96 }).notNull(),
      createdAt: timestamp4("createdAt").defaultNow().notNull()
    }, (table) => ({
      userListingUnique: uniqueIndex4("marketplace_listing_favorites_user_listing_uq").on(table.userOpenId, table.listingId),
      userCreatedIdx: index4("marketplace_listing_favorites_user_created_idx").on(table.userOpenId, table.createdAt)
    }));
    consumerFavoriteStores = mysqlTable4("consumer_favorite_stores", {
      id: int4("id").autoincrement().primaryKey(),
      userOpenId: varchar4("userOpenId", { length: 64 }).notNull(),
      storePublicId: varchar4("storePublicId", { length: 36 }).notNull(),
      createdAt: timestamp4("createdAt").defaultNow().notNull()
    }, (table) => ({
      userStoreUnique: uniqueIndex4("consumer_favorite_stores_user_store_uq").on(table.userOpenId, table.storePublicId),
      userCreatedIdx: index4("consumer_favorite_stores_user_created_idx").on(table.userOpenId, table.createdAt)
    }));
    consumerFavoriteCoupons = mysqlTable4("consumer_favorite_coupons", {
      id: int4("id").autoincrement().primaryKey(),
      userOpenId: varchar4("userOpenId", { length: 64 }).notNull(),
      couponPublicId: varchar4("couponPublicId", { length: 36 }).notNull(),
      createdAt: timestamp4("createdAt").defaultNow().notNull()
    }, (table) => ({
      userCouponUnique: uniqueIndex4("consumer_favorite_coupons_user_coupon_uq").on(table.userOpenId, table.couponPublicId),
      userCreatedIdx: index4("consumer_favorite_coupons_user_created_idx").on(table.userOpenId, table.createdAt)
    }));
    marketplaceChatRooms = mysqlTable4("marketplaceChatRooms", {
      roomKey: varchar4("roomKey", { length: 96 }).primaryKey(),
      listingId: varchar4("listingId", { length: 96 }).notNull(),
      buyerId: varchar4("buyerId", { length: 128 }).notNull(),
      buyerName: varchar4("buyerName", { length: 120 }).notNull(),
      sellerId: varchar4("sellerId", { length: 128 }).notNull(),
      sellerName: varchar4("sellerName", { length: 120 }).notNull(),
      lastMessage: text4("lastMessage"),
      lastMessageAt: timestamp4("lastMessageAt"),
      lastMessageId: int4("lastMessageId"),
      buyerLastReadMessageId: int4("buyerLastReadMessageId").default(0).notNull(),
      sellerLastReadMessageId: int4("sellerLastReadMessageId").default(0).notNull(),
      createdAt: timestamp4("createdAt").defaultNow().notNull(),
      updatedAt: timestamp4("updatedAt").defaultNow().onUpdateNow().notNull()
    }, (table) => ({ listingBuyerUnique: uniqueIndex4("marketplace_chat_listing_buyer_unique").on(table.listingId, table.buyerId), buyerIdx: index4("marketplace_chat_buyer_idx").on(table.buyerId, table.lastMessageAt), sellerIdx: index4("marketplace_chat_seller_idx").on(table.sellerId, table.lastMessageAt) }));
    marketplaceChatMessages = mysqlTable4("marketplaceChatMessages", {
      id: int4("id").autoincrement().primaryKey(),
      roomKey: varchar4("roomKey", { length: 96 }).notNull(),
      clientMessageId: varchar4("clientMessageId", { length: 96 }).notNull(),
      senderId: varchar4("senderId", { length: 128 }).notNull(),
      senderName: varchar4("senderName", { length: 120 }).notNull(),
      senderRole: mysqlEnum4("senderRole", ["buyer", "seller"]).notNull(),
      text: text4("text"),
      attachmentUrl: varchar4("attachmentUrl", { length: 768 }),
      attachmentType: varchar4("attachmentType", { length: 80 }),
      createdAt: timestamp4("createdAt").defaultNow().notNull()
    }, (table) => ({ roomClientMessageUnique: uniqueIndex4("marketplace_chat_room_message_unique").on(table.roomKey, table.clientMessageId), roomCreatedIdx: index4("marketplace_chat_messages_room_created_idx").on(table.roomKey, table.createdAt) }));
    marketplaceUserBlocks = mysqlTable4("marketplaceUserBlocks", {
      id: int4("id").autoincrement().primaryKey(),
      blockerId: varchar4("blockerId", { length: 128 }).notNull(),
      blockedId: varchar4("blockedId", { length: 128 }).notNull(),
      createdAt: timestamp4("createdAt").defaultNow().notNull()
    }, (table) => ({ blockerTargetUnique: uniqueIndex4("marketplace_user_block_unique").on(table.blockerId, table.blockedId), blockedIdx: index4("marketplace_user_blocks_target_idx").on(table.blockedId) }));
    marketplaceChatReports = mysqlTable4("marketplaceChatReports", {
      id: int4("id").autoincrement().primaryKey(),
      roomKey: varchar4("roomKey", { length: 96 }).notNull(),
      reporterId: varchar4("reporterId", { length: 128 }).notNull(),
      reportedUserId: varchar4("reportedUserId", { length: 128 }).notNull(),
      reason: varchar4("reason", { length: 80 }).notNull(),
      details: text4("details"),
      createdAt: timestamp4("createdAt").defaultNow().notNull()
    }, (table) => ({ roomIdx: index4("marketplace_chat_reports_room_idx").on(table.roomKey), reporterIdx: index4("marketplace_chat_reports_reporter_idx").on(table.reporterId, table.createdAt) }));
    consumerCoupons = mysqlTable4("consumerCoupons", { couponId: varchar4("couponId", { length: 96 }).primaryKey(), merchantId: varchar4("merchantId", { length: 96 }).notNull(), merchantName: varchar4("merchantName", { length: 160 }).notNull(), branchName: varchar4("branchName", { length: 160 }).notNull(), address: varchar4("address", { length: 320 }).notNull(), storeRegionCode: varchar4("storeRegionCode", { length: 128 }), phone: varchar4("phone", { length: 40 }).notNull(), businessHours: json3("businessHours").notNull(), closedDay: varchar4("closedDay", { length: 120 }).notNull(), title: varchar4("title", { length: 240 }).notNull(), productId: varchar4("productId", { length: 128 }), originalPrice: int4("originalPrice").notNull(), discountPrice: int4("discountPrice").notNull(), discountRate: int4("discountRate").notNull(), usageType: mysqlEnum4("usageType", ["VISIT", "PICKUP", "RESERVATION"]).notNull(), targetRadiusKm: int4("targetRadiusKm").notNull(), targetDongs: json3("targetDongs").notNull(), remainingQuantity: int4("remainingQuantity").notNull(), status: mysqlEnum4("status", ["ACTIVE", "PAUSED", "SOLD_OUT", "EXPIRED"]).default("ACTIVE").notNull(), memberOnly: boolean4("memberOnly").default(false).notNull(), minorRestricted: boolean4("minorRestricted").default(false).notNull(), pin: varchar4("pin", { length: 32 }).notNull(), image: varchar4("image", { length: 768 }), imageUrl: varchar4("imageUrl", { length: 768 }), images: json3("images").$type(), mediaUrl: varchar4("mediaUrl", { length: 768 }), storeImageUrl: varchar4("storeImageUrl", { length: 768 }), foodImageUrl: varchar4("foodImageUrl", { length: 768 }), videoUrl: varchar4("videoUrl", { length: 768 }), mediaType: varchar4("mediaType", { length: 80 }), mediaItems: json3("mediaItems").$type(), latitude: double("latitude"), longitude: double("longitude"), createdAt: timestamp4("createdAt").defaultNow().notNull() }, (table) => ({ statusIdx: index4("consumer_coupons_status_idx").on(table.status), merchantIdx: index4("consumer_coupons_merchant_idx").on(table.merchantId) }));
    consumerUserCoupons = mysqlTable4("consumerUserCoupons", { id: varchar4("id", { length: 128 }).primaryKey(), userId: varchar4("userId", { length: 128 }).notNull(), couponId: varchar4("couponId", { length: 96 }).notNull(), merchantId: varchar4("merchantId", { length: 96 }).notNull(), status: mysqlEnum4("status", ["ACTIVE", "USED", "EXPIRED", "RETURNED"]).default("ACTIVE").notNull(), visitDate: varchar4("visitDate", { length: 32 }), pickupTime: varchar4("pickupTime", { length: 32 }), partySize: int4("partySize"), pin: varchar4("pin", { length: 32 }).notNull(), createdAt: timestamp4("createdAt").defaultNow().notNull() }, (table) => ({ userStatusIdx: index4("consumer_user_coupons_user_status_idx").on(table.userId, table.status), couponIdx: index4("consumer_user_coupons_coupon_idx").on(table.couponId) }));
    consumerOrders = mysqlTable4("consumerOrders", { id: varchar4("id", { length: 128 }).primaryKey(), userId: varchar4("userId", { length: 128 }).notNull(), userCouponId: varchar4("userCouponId", { length: 128 }).notNull(), usageType: mysqlEnum4("usageType", ["VISIT", "PICKUP", "RESERVATION"]).notNull(), status: mysqlEnum4("status", ["PENDING", "CONFIRMED", "REJECTED", "COMPLETED"]).default("PENDING").notNull(), requestedAt: timestamp4("requestedAt").notNull() }, (table) => ({ userIdx: index4("consumer_orders_user_idx").on(table.userId, table.requestedAt) }));
    consumerReservations = mysqlTable4("consumerReservations", { id: varchar4("id", { length: 128 }).primaryKey(), userId: varchar4("userId", { length: 128 }).notNull(), userCouponId: varchar4("userCouponId", { length: 128 }).notNull(), usageType: mysqlEnum4("usageType", ["RESERVATION"]).notNull(), status: mysqlEnum4("status", ["PENDING", "CONFIRMED", "REJECTED", "COMPLETED"]).default("PENDING").notNull(), requestedAt: timestamp4("requestedAt").notNull(), visitDate: varchar4("visitDate", { length: 32 }).notNull(), visitTime: varchar4("visitTime", { length: 32 }).notNull(), partySize: int4("partySize").notNull() }, (table) => ({ userIdx: index4("consumer_reservations_user_idx").on(table.userId, table.requestedAt) }));
    consumerSubscriptions = mysqlTable4("consumerSubscriptions", { userId: varchar4("userId", { length: 128 }).primaryKey(), plan: varchar4("plan", { length: 64 }).notNull().default("MONTHLY_10000"), status: mysqlEnum4("status", ["PENDING", "ACTIVE", "CANCELED", "EXPIRED"]).default("PENDING").notNull(), method: varchar4("method", { length: 32 }).notNull(), currentPeriodEnd: timestamp4("currentPeriodEnd"), updatedAt: timestamp4("updatedAt").defaultNow().onUpdateNow().notNull(), createdAt: timestamp4("createdAt").defaultNow().notNull() });
    consumerCampaignApplications = mysqlTable4("consumerCampaignApplications", { id: varchar4("id", { length: 128 }).primaryKey(), userId: varchar4("userId", { length: 128 }).notNull(), campaignId: varchar4("campaignId", { length: 96 }).notNull(), merchantName: varchar4("merchantName", { length: 160 }).notNull(), status: mysqlEnum4("status", ["PENDING", "SELECTED", "REJECTED", "COMPLETED"]).default("PENDING").notNull(), visitDate: varchar4("visitDate", { length: 32 }), visitTime: varchar4("visitTime", { length: 32 }), channels: json3("channels").notNull(), promise: text4("promise"), createdAt: timestamp4("createdAt").defaultNow().notNull() }, (table) => ({ userIdx: index4("consumer_campaign_apps_user_idx").on(table.userId, table.createdAt) }));
    identityVerifications = mysqlTable4("identityVerifications", {
      id: varchar4("id", { length: 128 }).primaryKey(),
      userId: varchar4("userId", { length: 128 }).notNull(),
      provider: mysqlEnum4("provider", ["DANAL"]).default("DANAL").notNull(),
      status: mysqlEnum4("status", ["PENDING", "VERIFIED", "FAILED", "EXPIRED"]).default("PENDING").notNull(),
      providerVerificationId: varchar4("providerVerificationId", { length: 200 }).unique(),
      name: varchar4("name", { length: 120 }),
      phone: varchar4("phone", { length: 40 }),
      gender: mysqlEnum4("gender", ["MALE", "FEMALE", "UNKNOWN"]),
      birthDate: varchar4("birthDate", { length: 10 }),
      ageBracket: varchar4("ageBracket", { length: 32 }),
      isMinor: boolean4("isMinor"),
      ciHash: varchar4("ciHash", { length: 128 }),
      diHash: varchar4("diHash", { length: 128 }),
      verifiedAt: timestamp4("verifiedAt"),
      expiresAt: timestamp4("expiresAt"),
      createdAt: timestamp4("createdAt").defaultNow().notNull(),
      updatedAt: timestamp4("updatedAt").defaultNow().onUpdateNow().notNull()
    }, (table) => ({ userStatusIdx: index4("identity_verifications_user_status_idx").on(table.userId, table.status), ciIdx: index4("identity_verifications_ci_idx").on(table.ciHash) }));
    identityConsents = mysqlTable4("identityConsents", {
      id: varchar4("id", { length: 128 }).primaryKey(),
      userId: varchar4("userId", { length: 128 }).notNull(),
      verificationId: varchar4("verificationId", { length: 128 }).notNull(),
      consentType: varchar4("consentType", { length: 64 }).notNull(),
      policyVersion: varchar4("policyVersion", { length: 32 }).notNull(),
      acceptedAt: timestamp4("acceptedAt").defaultNow().notNull(),
      ipHash: varchar4("ipHash", { length: 128 }),
      userAgent: varchar4("userAgent", { length: 512 })
    }, (table) => ({ verificationIdx: index4("identity_consents_verification_idx").on(table.verificationId), userTypeIdx: index4("identity_consents_user_type_idx").on(table.userId, table.consentType) }));
    consumerAppNotifications2 = mysqlTable4("consumerAppNotifications", {
      publicId: varchar4("publicId", { length: 64 }).primaryKey(),
      userOpenId: varchar4("userOpenId", { length: 64 }).notNull(),
      audience: mysqlEnum4("audience", ["consumer", "merchant", "admin"]).default("consumer").notNull(),
      type: varchar4("type", { length: 96 }).notNull(),
      mandatory: boolean4("mandatory").notNull().default(false),
      title: varchar4("title", { length: 200 }).notNull(),
      body: text4("body").notNull(),
      // Drizzle's MySQL varchar builder has no per-column collation option; migration 0015 pins this to match business_coupons.publicId.
      referenceId: varchar4("referenceId", { length: 128 }),
      idempotencyKey: varchar4("idempotencyKey", { length: 128 }).notNull(),
      createdAt: timestamp4("createdAt").defaultNow().notNull(),
      readAt: timestamp4("readAt")
    }, (table) => ({
      userCreatedIdx: index4("consumer_app_notifications_user_created_idx").on(table.audience, table.userOpenId, table.createdAt),
      userReadIdx: index4("consumer_app_notifications_user_read_idx").on(table.audience, table.userOpenId, table.readAt),
      userEventUnique: uniqueIndex4("consumer_app_notifications_user_event_unique").on(table.audience, table.userOpenId, table.idempotencyKey)
    }));
  }
});

// server/_core/km-admin-staging-auth-server.ts
import express from "express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { sql as sql5 } from "drizzle-orm";

// server/db.ts
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";

// drizzle/schema.ts
import { boolean as boolean5, index as index5, int as int5, json as json4, mysqlEnum as mysqlEnum5, mysqlTable as mysqlTable5, text as text5, timestamp as timestamp5, uniqueIndex as uniqueIndex5, varchar as varchar5 } from "drizzle-orm/mysql-core";

// drizzle/shared-schema.ts
import { boolean, index, int, mysqlEnum, mysqlTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/mysql-core";
var users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull()
});
var membershipSubscriptions = mysqlTable("membership_subscriptions", {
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
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => ({
  userEnvironmentIdx: index("membership_sub_user_env_idx").on(table.userOpenId, table.paymentEnvironment),
  dueIdx: index("membership_sub_due_idx").on(table.paymentEnvironment, table.status, table.cancelAtPeriodEnd, table.nextBillingAt)
}));
var consumerPhoneIdentities = mysqlTable("consumer_phone_identities", {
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
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => ({
  userUnique: uniqueIndex("consumer_phone_user_uq").on(table.userOpenId),
  diUnique: uniqueIndex("consumer_phone_di_uq").on(table.diHash),
  verificationUnique: uniqueIndex("consumer_phone_verification_uq").on(table.providerVerificationId),
  phoneLookupIdx: index("consumer_phone_hash_idx").on(table.phoneHash)
}));

// merchant/drizzle/schema.ts
import { boolean as boolean2, date, foreignKey, index as index2, int as int2, json, mysqlEnum as mysqlEnum2, mysqlTable as mysqlTable2, text as text2, timestamp as timestamp2, uniqueIndex as uniqueIndex2, varchar as varchar2 } from "drizzle-orm/mysql-core";
var users2 = mysqlTable2("users", {
  id: int2("id").autoincrement().primaryKey(),
  openId: varchar2("openId", { length: 64 }).notNull().unique(),
  name: text2("name"),
  email: varchar2("email", { length: 320 }),
  loginMethod: varchar2("loginMethod", { length: 64 }),
  role: mysqlEnum2("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp2("lastSignedIn").defaultNow().notNull()
});
var businessPhoneIdentities = mysqlTable2("business_phone_identities", {
  userId: int2("userId").primaryKey().references(() => users2.id, { onDelete: "cascade" }),
  ciHmac: varchar2("ciHmac", { length: 64 }).notNull().unique(),
  diHmac: varchar2("diHmac", { length: 64 }).notNull().unique(),
  phoneCiphertext: text2("phoneCiphertext").notNull(),
  legalNameCiphertext: text2("legalNameCiphertext").notNull(),
  verifiedAt: timestamp2("verifiedAt").notNull(),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
});
var businessPhoneIdentityAttempts = mysqlTable2("business_phone_identity_attempts", {
  identityVerificationId: varchar2("identityVerificationId", { length: 40 }).primaryKey(),
  nonceHmac: varchar2("nonceHmac", { length: 64 }).notNull().unique(),
  consentVersion: varchar2("consentVersion", { length: 64 }),
  consentedAt: timestamp2("consentedAt"),
  status: mysqlEnum2("status", ["pending", "verified", "completed", "failed"]).default("pending").notNull(),
  providerFetchCount: int2("providerFetchCount").default(0).notNull(),
  expiresAt: timestamp2("expiresAt").notNull(),
  ciHmac: varchar2("ciHmac", { length: 64 }),
  diHmac: varchar2("diHmac", { length: 64 }),
  phoneCiphertext: text2("phoneCiphertext"),
  legalNameCiphertext: text2("legalNameCiphertext"),
  userId: int2("userId").references(() => users2.id, { onDelete: "set null" }),
  memberStatus: mysqlEnum2("memberStatus", ["new", "existing"]),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [
  index2("business_phone_identity_attempt_status_expiry_idx").on(table.status, table.expiresAt),
  index2("business_phone_identity_attempt_user_idx").on(table.userId)
]);
var consumerPhoneIdentities2 = mysqlTable2("consumer_phone_identities", {
  id: int2("id").autoincrement().primaryKey(),
  userOpenId: varchar2("userOpenId", { length: 64 }).notNull(),
  diHash: varchar2("diHash", { length: 64 }).notNull(),
  phoneHash: varchar2("phoneHash", { length: 64 }).notNull(),
  phoneCiphertext: text2("phoneCiphertext").notNull(),
  phoneIv: varchar2("phoneIv", { length: 32 }).notNull(),
  phoneTag: varchar2("phoneTag", { length: 32 }).notNull(),
  providerVerificationId: varchar2("providerVerificationId", { length: 128 }).notNull(),
  providerChannelId: varchar2("providerChannelId", { length: 128 }).notNull(),
  identitySource: mysqlEnum2("identitySource", ["provider", "staging_test"]).notNull().default("provider"),
  gender: mysqlEnum2("gender", ["MALE", "FEMALE", "OTHER"]).notNull(),
  ageBand: mysqlEnum2("ageBand", ["UNDER_14", "14_18", "19_29", "30_39", "40_49", "50_59", "60_PLUS"]).notNull(),
  verifiedAt: timestamp2("verifiedAt").notNull(),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [
  uniqueIndex2("consumer_phone_user_uq").on(table.userOpenId),
  uniqueIndex2("consumer_phone_di_uq").on(table.diHash),
  uniqueIndex2("consumer_phone_verification_uq").on(table.providerVerificationId),
  index2("consumer_phone_hash_idx").on(table.phoneHash)
]);
var consumerProfiles = mysqlTable2("consumer_profiles", {
  userId: int2("userId").primaryKey().references(() => users2.id, { onDelete: "cascade" }),
  gender: mysqlEnum2("gender", ["female", "male", "other", "prefer_not_to_say"]).notNull(),
  ageBand: mysqlEnum2("ageBand", ["10s", "20s", "30s", "40s", "50plus"]).notNull(),
  regionCode: varchar2("regionCode", { length: 10 }).notNull(),
  latitude: varchar2("latitude", { length: 32 }),
  longitude: varchar2("longitude", { length: 32 }),
  phoneCiphertext: text2("phoneCiphertext"),
  phoneVerifiedAt: timestamp2("phoneVerifiedAt"),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [index2("consumer_profile_region_idx").on(table.regionCode)]);
var businessAccounts = mysqlTable2("business_accounts", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  businessName: varchar2("businessName", { length: 160 }).notNull(),
  representativeNameCiphertext: text2("representativeNameCiphertext"),
  businessRegistrationCiphertext: text2("businessRegistrationCiphertext"),
  businessRegistrationHash: varchar2("businessRegistrationHash", { length: 64 }),
  phoneCiphertext: text2("phoneCiphertext"),
  verificationStatus: mysqlEnum2("verificationStatus", ["unverified", "pending", "verified", "rejected"]).default("unverified").notNull(),
  approvedStoreLimit: int2("approvedStoreLimit").default(1).notNull(),
  createdByUserId: int2("createdByUserId").notNull().references(() => users2.id),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [
  index2("business_accounts_creator_idx").on(table.createdByUserId),
  uniqueIndex2("business_accounts_registration_hash_uq").on(table.businessRegistrationHash)
]);
var businessAccountMembers = mysqlTable2("business_account_members", {
  id: int2("id").autoincrement().primaryKey(),
  accountId: int2("accountId").notNull().references(() => businessAccounts.id, { onDelete: "cascade" }),
  userId: int2("userId").notNull().references(() => users2.id, { onDelete: "cascade" }),
  role: mysqlEnum2("role", ["owner", "admin", "operator", "viewer"]).default("operator").notNull(),
  createdAt: timestamp2("createdAt").defaultNow().notNull()
}, (table) => [uniqueIndex2("business_account_member_unique").on(table.accountId, table.userId), index2("business_account_member_user_idx").on(table.userId)]);
var businessStoreCapacityRequests = mysqlTable2("business_store_capacity_requests", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  accountId: int2("accountId").notNull(),
  requestedStoreLimit: int2("requestedStoreLimit").notNull(),
  status: mysqlEnum2("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  reason: varchar2("reason", { length: 1e3 }).notNull(),
  reviewNote: varchar2("reviewNote", { length: 1e3 }),
  createdByUserId: int2("createdByUserId").notNull().references(() => users2.id),
  reviewedByUserId: int2("reviewedByUserId").references(() => users2.id),
  reviewedAt: timestamp2("reviewedAt"),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [
  foreignKey({ name: "bsc_account_fk", columns: [table.accountId], foreignColumns: [businessAccounts.id] }).onDelete("cascade"),
  index2("business_store_capacity_account_status_idx").on(table.accountId, table.status, table.createdAt)
]);
var stores = mysqlTable2("business_stores", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  accountId: int2("accountId").notNull().references(() => businessAccounts.id, { onDelete: "cascade" }),
  name: varchar2("name", { length: 160 }).notNull(),
  category: varchar2("category", { length: 80 }).notNull(),
  businessType: varchar2("businessType", { length: 120 }).notNull(),
  businessRegistrationCiphertext: text2("businessRegistrationCiphertext"),
  certificateAssetId: int2("certificateAssetId"),
  phoneCiphertext: text2("phoneCiphertext"),
  province: varchar2("province", { length: 80 }).notNull(),
  district: varchar2("district", { length: 80 }).notNull(),
  dong: varchar2("dong", { length: 100 }).notNull(),
  dongCode: varchar2("dongCode", { length: 20 }).notNull(),
  roadAddress: varchar2("roadAddress", { length: 300 }).notNull(),
  detailAddressCiphertext: text2("detailAddressCiphertext"),
  postalCode: varchar2("postalCode", { length: 12 }),
  latitude: varchar2("latitude", { length: 32 }),
  longitude: varchar2("longitude", { length: 32 }),
  naverMapUrl: varchar2("naverMapUrl", { length: 1e3 }),
  googleMapUrl: varchar2("googleMapUrl", { length: 1e3 }),
  searchRadiusKm: int2("searchRadiusKm").default(5).notNull(),
  operatingStatus: mysqlEnum2("operatingStatus", ["open", "break", "closed"]).default("open").notNull(),
  isActive: boolean2("isActive").default(true).notNull(),
  createdByUserId: int2("createdByUserId").notNull().references(() => users2.id),
  updatedByUserId: int2("updatedByUserId").notNull().references(() => users2.id),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [index2("business_stores_account_idx").on(table.accountId), index2("business_stores_region_idx").on(table.province, table.district, table.dongCode), index2("business_stores_active_idx").on(table.isActive)]);
var storeMembers = mysqlTable2("business_store_members", {
  id: int2("id").autoincrement().primaryKey(),
  storeId: int2("storeId").notNull().references(() => stores.id, { onDelete: "cascade" }),
  userId: int2("userId").notNull().references(() => users2.id, { onDelete: "cascade" }),
  role: mysqlEnum2("role", ["manager", "operator", "viewer"]).default("operator").notNull(),
  createdAt: timestamp2("createdAt").defaultNow().notNull()
}, (table) => [uniqueIndex2("business_store_member_unique").on(table.storeId, table.userId), index2("business_store_member_user_idx").on(table.userId)]);
var storeAssets = mysqlTable2("business_store_assets", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  accountId: int2("accountId").notNull().references(() => businessAccounts.id, { onDelete: "cascade" }),
  storeId: int2("storeId").references(() => stores.id, { onDelete: "cascade" }),
  assetType: mysqlEnum2("assetType", ["business_certificate", "store_photo", "coupon_image", "coupon_video"]).notNull(),
  storageKey: varchar2("storageKey", { length: 512 }).notNull().unique(),
  originalName: varchar2("originalName", { length: 255 }).notNull(),
  mimeType: varchar2("mimeType", { length: 120 }).notNull(),
  byteSize: int2("byteSize").notNull(),
  uploadedByUserId: int2("uploadedByUserId").notNull().references(() => users2.id),
  isPrimary: boolean2("isPrimary").default(false).notNull(),
  displayOrder: int2("displayOrder").default(0).notNull(),
  deletedAt: timestamp2("deletedAt"),
  createdAt: timestamp2("createdAt").defaultNow().notNull()
}, (table) => [index2("business_store_assets_scope_idx").on(table.accountId, table.storeId)]);
var storePins = mysqlTable2("business_store_pins", {
  id: int2("id").autoincrement().primaryKey(),
  storeId: int2("storeId").notNull().unique().references(() => stores.id, { onDelete: "cascade" }),
  pinHash: varchar2("pinHash", { length: 255 }).notNull(),
  updatedByUserId: int2("updatedByUserId").notNull().references(() => users2.id),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
});
var storePinAttempts = mysqlTable2("business_store_pin_attempts", {
  id: int2("id").autoincrement().primaryKey(),
  storeId: int2("storeId").notNull().references(() => stores.id, { onDelete: "cascade" }),
  actorUserId: int2("actorUserId").notNull().references(() => users2.id, { onDelete: "cascade" }),
  succeeded: boolean2("succeeded").default(false).notNull(),
  createdAt: timestamp2("createdAt").defaultNow().notNull()
}, (table) => [index2("business_store_pin_attempt_actor_idx").on(table.storeId, table.actorUserId, table.succeeded, table.createdAt), index2("business_store_pin_attempt_store_idx").on(table.storeId, table.createdAt)]);
var storeMemberships = mysqlTable2("business_store_memberships", {
  id: int2("id").autoincrement().primaryKey(),
  storeId: int2("storeId").notNull().unique().references(() => stores.id, { onDelete: "cascade" }),
  plan: mysqlEnum2("plan", ["meetup_monthly_presence"]).default("meetup_monthly_presence").notNull(),
  status: mysqlEnum2("status", ["inactive", "pending", "active", "cancelled", "expired"]).default("inactive").notNull(),
  startsAt: timestamp2("startsAt"),
  endsAt: timestamp2("endsAt"),
  activatedByUserId: int2("activatedByUserId").references(() => users2.id, { onDelete: "set null" }),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [index2("business_store_membership_status_idx").on(table.status, table.endsAt)]);
var storeSubscriptions = mysqlTable2("business_store_subscriptions", {
  id: int2("id").autoincrement().primaryKey(),
  storeId: int2("storeId").notNull().unique().references(() => stores.id, { onDelete: "cascade" }),
  status: mysqlEnum2("status", ["pending", "active", "cancelled", "expired"]).default("pending").notNull(),
  monthlyFeeKrw: int2("monthlyFeeKrw").default(1e4).notNull(),
  currentPeriodStartedAt: timestamp2("currentPeriodStartedAt"),
  currentPeriodEndsOn: date("currentPeriodEndsOn"),
  lastPaidAt: timestamp2("lastPaidAt"),
  lastPaymentStatus: varchar2("lastPaymentStatus", { length: 32 }),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [index2("business_store_subscription_status_idx").on(table.status, table.currentPeriodEndsOn)]);
var coupons = mysqlTable2("business_coupons", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  accountId: int2("accountId").notNull().references(() => businessAccounts.id, { onDelete: "cascade" }),
  storeId: int2("storeId").notNull().references(() => stores.id, { onDelete: "cascade" }),
  title: varchar2("title", { length: 160 }).notNull(),
  description: text2("description").notNull(),
  couponType: mysqlEnum2("couponType", ["special", "discount", "trial", "hq_free", "meetup"]).notNull(),
  discountMode: mysqlEnum2("discountMode", ["rate", "amount", "service"]).notNull(),
  discountValue: int2("discountValue").default(0).notNull(),
  originalPrice: int2("originalPrice").default(0).notNull(),
  serviceGift: varchar2("serviceGift", { length: 255 }).default("").notNull(),
  startsOn: date("startsOn").notNull(),
  endsOn: date("endsOn").notNull(),
  quantity: int2("quantity").notNull(),
  distributionMultiplier: int2("distributionMultiplier").default(3).notNull(),
  issuedCount: int2("issuedCount").default(0).notNull(),
  /** Claimable issuance slots: quantity × distributionMultiplier − cumulative issuedCount. */
  remaining: int2("remaining").notNull(),
  freeDistributionMode: mysqlEnum2("freeDistributionMode", ["hq", "subscription", "hq_review"]),
  freeDistributionStatus: mysqlEnum2("freeDistributionStatus", ["not_required", "pending_review", "approved", "rejected", "sent"]).default("not_required").notNull(),
  freeDistributionRejectionReason: varchar2("freeDistributionRejectionReason", { length: 300 }),
  freeDistributionReviewedAt: timestamp2("freeDistributionReviewedAt"),
  freeDistributionReviewedByUserId: int2("freeDistributionReviewedByUserId").references(() => users2.id, { onDelete: "set null" }),
  targetRegions: json("targetRegions").$type().notNull(),
  targetGender: mysqlEnum2("targetGender", ["all", "female", "male"]).default("all").notNull(),
  targetAges: json("targetAges").$type().notNull(),
  minorRestricted: boolean2("minorRestricted").default(false).notNull(),
  isAdultOnly: boolean2("isAdultOnly").default(false).notNull(),
  adultApprovalStatus: mysqlEnum2("adultApprovalStatus", ["not_required", "pending_approval", "approved", "rejected"]).default("not_required").notNull(),
  adultApprovalRejectionReason: varchar2("adultApprovalRejectionReason", { length: 300 }),
  adultApprovalReviewedAt: timestamp2("adultApprovalReviewedAt"),
  adultApprovalReviewedByUserId: int2("adultApprovalReviewedByUserId").references(() => users2.id, { onDelete: "set null" }),
  liveAt: timestamp2("liveAt"),
  adultReviewDueAt: timestamp2("adultReviewDueAt"),
  redeemedCount: int2("redeemedCount").default(0).notNull(),
  walletHeldAmount: int2("walletHeldAmount").default(0).notNull(),
  walletSettledAmount: int2("walletSettledAmount").default(0).notNull(),
  walletReleasedAmount: int2("walletReleasedAmount").default(0).notNull(),
  adminPausedAt: timestamp2("adminPausedAt"),
  radiusKm: int2("radiusKm").default(5).notNull(),
  mediaAssetPublicIds: json("mediaAssetPublicIds").$type().notNull(),
  status: mysqlEnum2("status", ["draft", "active", "paused", "ended", "closed"]).default("draft").notNull(),
  createdByUserId: int2("createdByUserId").notNull().references(() => users2.id),
  updatedByUserId: int2("updatedByUserId").notNull().references(() => users2.id),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [
  index2("business_coupons_scope_idx").on(table.accountId, table.storeId, table.status),
  index2("business_coupons_period_idx").on(table.startsOn, table.endsOn),
  index2("business_coupons_adult_review_idx").on(table.isAdultOnly, table.adultApprovalStatus),
  index2("business_coupons_free_review_idx").on(table.freeDistributionMode, table.freeDistributionStatus)
]);
var couponClaims = mysqlTable2("business_coupon_claims", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  couponId: int2("couponId").notNull().references(() => coupons.id, { onDelete: "cascade" }),
  storeId: int2("storeId").notNull().references(() => stores.id, { onDelete: "cascade" }),
  consumerUserId: int2("consumerUserId").notNull().references(() => users2.id, { onDelete: "cascade" }),
  businessRegistrationHashAtClaim: varchar2("businessRegistrationHashAtClaim", { length: 64 }),
  monthKey: varchar2("monthKey", { length: 7 }).notNull(),
  status: mysqlEnum2("status", ["available", "redeemed", "expired", "closed", "returned"]).default("available").notNull(),
  idempotencyKey: varchar2("idempotencyKey", { length: 128 }).notNull(),
  createdAt: timestamp2("createdAt").defaultNow().notNull()
}, (table) => [uniqueIndex2("business_coupon_claim_monthly_unique").on(table.couponId, table.consumerUserId, table.monthKey), uniqueIndex2("business_coupon_claim_idem_unique").on(table.consumerUserId, table.idempotencyKey), index2("business_coupon_claim_store_idx").on(table.storeId, table.status)]);
var couponRedemptions = mysqlTable2("business_coupon_redemptions", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  couponId: int2("couponId").notNull().references(() => coupons.id),
  claimId: int2("claimId").notNull().unique(),
  storeId: int2("storeId").notNull().references(() => stores.id),
  redeemedByUserId: int2("redeemedByUserId").notNull().references(() => users2.id),
  idempotencyKey: varchar2("idempotencyKey", { length: 128 }).notNull(),
  benefitAmount: int2("benefitAmount").default(0).notNull(),
  createdAt: timestamp2("createdAt").defaultNow().notNull()
}, (table) => [foreignKey({ name: "bcred_claim_fk", columns: [table.claimId], foreignColumns: [couponClaims.id] }), uniqueIndex2("business_coupon_redemption_idem_unique").on(table.storeId, table.idempotencyKey), index2("business_coupon_redemption_history_idx").on(table.storeId, table.createdAt)]);
var businessCouponReviews = mysqlTable2("business_coupon_reviews", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull(),
  claimId: int2("claimId").notNull().references(() => couponClaims.id, { onDelete: "cascade" }),
  couponId: int2("couponId").notNull().references(() => coupons.id, { onDelete: "cascade" }),
  storeId: int2("storeId").notNull().references(() => stores.id, { onDelete: "cascade" }),
  consumerUserId: int2("consumerUserId").notNull().references(() => users2.id, { onDelete: "cascade" }),
  rating: int2("rating").notNull(),
  tags: json("tags").$type().notNull(),
  text: text2("text").notNull(),
  deletedAt: timestamp2("deletedAt"),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [
  uniqueIndex2("business_coupon_reviews_publicId_uq").on(table.publicId),
  uniqueIndex2("business_coupon_review_claim_uq").on(table.claimId),
  index2("business_coupon_review_store_created_idx").on(table.storeId, table.createdAt),
  index2("business_coupon_review_coupon_created_idx").on(table.couponId, table.createdAt),
  index2("business_coupon_review_owner_idx").on(table.consumerUserId, table.deletedAt)
]);
var businessCouponWalletLedger = mysqlTable2("business_coupon_wallet_ledger", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  accountId: int2("accountId").notNull().references(() => businessAccounts.id, { onDelete: "restrict" }),
  storeId: int2("storeId").notNull().references(() => stores.id, { onDelete: "restrict" }),
  couponId: int2("couponId").notNull().references(() => coupons.id, { onDelete: "restrict" }),
  redemptionId: int2("redemptionId").references(() => couponRedemptions.id, { onDelete: "restrict" }),
  actorUserId: int2("actorUserId").references(() => users2.id, { onDelete: "set null" }),
  entryType: mysqlEnum2("entryType", ["hold", "settlement", "release"]).notNull(),
  amount: int2("amount").notNull(),
  availableDelta: int2("availableDelta").notNull(),
  lockedDelta: int2("lockedDelta").notNull(),
  idempotencyKey: varchar2("idempotencyKey", { length: 128 }).notNull().unique(),
  createdAt: timestamp2("createdAt").defaultNow().notNull()
}, (table) => [index2("business_coupon_wallet_coupon_idx").on(table.couponId, table.createdAt), index2("business_coupon_wallet_store_idx").on(table.storeId, table.createdAt)]);
var businessStagingTestWalletCredits = mysqlTable2("business_staging_test_wallet_credits", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull(),
  accountId: int2("accountId").notNull().references(() => businessAccounts.id, { onDelete: "restrict" }),
  storeId: int2("storeId").notNull().references(() => stores.id, { onDelete: "restrict" }),
  couponId: int2("couponId").notNull().references(() => coupons.id, { onDelete: "restrict" }),
  actorUserId: int2("actorUserId").notNull().references(() => users2.id, { onDelete: "restrict" }),
  amountKrw: int2("amountKrw").notNull(),
  availableDelta: int2("availableDelta").notNull(),
  lockedDelta: int2("lockedDelta").notNull(),
  idempotencyKey: varchar2("idempotencyKey", { length: 128 }).notNull(),
  createdAt: timestamp2("createdAt").defaultNow().notNull()
}, (table) => [
  uniqueIndex2("business_staging_test_credit_public_uq").on(table.publicId),
  uniqueIndex2("business_staging_test_credit_coupon_uq").on(table.couponId),
  uniqueIndex2("business_staging_test_credit_idem_uq").on(table.idempotencyKey),
  index2("business_staging_test_credit_store_time_idx").on(table.storeId, table.createdAt)
]);
var bookings = mysqlTable2("business_bookings", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  accountId: int2("accountId").notNull().references(() => businessAccounts.id, { onDelete: "cascade" }),
  storeId: int2("storeId").notNull().references(() => stores.id, { onDelete: "cascade" }),
  consumerUserId: int2("consumerUserId").references(() => users2.id, { onDelete: "set null" }),
  customerNameCiphertext: text2("customerNameCiphertext").notNull(),
  phoneCiphertext: text2("phoneCiphertext"),
  contactConsentAt: timestamp2("contactConsentAt"),
  contactNoticeVersion: varchar2("contactNoticeVersion", { length: 40 }),
  service: varchar2("service", { length: 180 }).notNull(),
  visitDate: date("visitDate").notNull(),
  visitTime: varchar2("visitTime", { length: 5 }).notNull(),
  endTime: varchar2("endTime", { length: 5 }),
  people: int2("people").default(1).notNull(),
  memoCiphertext: text2("memoCiphertext"),
  status: mysqlEnum2("status", ["pending", "approved", "visited", "no_show", "cancelled", "declined"]).default("pending").notNull(),
  idempotencyKey: varchar2("idempotencyKey", { length: 128 }).notNull(),
  createdByUserId: int2("createdByUserId").notNull().references(() => users2.id),
  updatedByUserId: int2("updatedByUserId").notNull().references(() => users2.id),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [uniqueIndex2("business_booking_idem_unique").on(table.storeId, table.idempotencyKey), index2("business_booking_timeline_idx").on(table.storeId, table.visitDate, table.visitTime, table.status)]);
var trialCampaigns = mysqlTable2("business_trial_campaigns", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  accountId: int2("accountId").notNull().references(() => businessAccounts.id, { onDelete: "cascade" }),
  storeId: int2("storeId").notNull().references(() => stores.id, { onDelete: "cascade" }),
  couponId: int2("couponId").references(() => coupons.id, { onDelete: "set null" }),
  title: varchar2("title", { length: 160 }).notNull(),
  recruitmentGoal: int2("recruitmentGoal").notNull(),
  selectedCount: int2("selectedCount").default(0).notNull(),
  requiredGender: mysqlEnum2("requiredGender", ["all", "female", "male"]).default("all").notNull(),
  requiredAgeBands: json("requiredAgeBands").$type().notNull(),
  minorRestricted: boolean2("minorRestricted").default(false).notNull(),
  targetRegionCodes: json("targetRegionCodes").$type().notNull(),
  reviewChannels: json("reviewChannels").$type().notNull(),
  status: mysqlEnum2("status", ["draft", "open", "paused", "closed"]).default("draft").notNull(),
  applicationEndsOn: date("applicationEndsOn"),
  createdByUserId: int2("createdByUserId").notNull().references(() => users2.id),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [index2("business_trial_campaign_scope_idx").on(table.accountId, table.storeId, table.status)]);
var trialApplications = mysqlTable2("business_trial_applications", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  accountId: int2("accountId").notNull(),
  storeId: int2("storeId").notNull().references(() => stores.id, { onDelete: "cascade" }),
  campaignId: int2("campaignId").notNull(),
  consumerUserId: int2("consumerUserId").notNull().references(() => users2.id, { onDelete: "cascade" }),
  nickname: varchar2("nickname", { length: 80 }).notNull(),
  phoneCiphertext: text2("phoneCiphertext"),
  contactConsentAt: timestamp2("contactConsentAt"),
  contactNoticeVersion: varchar2("contactNoticeVersion", { length: 40 }),
  preferredDate: date("preferredDate"),
  preferredTime: varchar2("preferredTime", { length: 5 }),
  preferredEndTime: varchar2("preferredEndTime", { length: 5 }),
  reviewChannels: json("reviewChannels").$type().notNull(),
  motivationCiphertext: text2("motivationCiphertext"),
  status: mysqlEnum2("status", ["pending", "selected", "rejected", "visited", "closed"]).default("pending").notNull(),
  idempotencyKey: varchar2("idempotencyKey", { length: 128 }).notNull(),
  reviewedByUserId: int2("reviewedByUserId").references(() => users2.id),
  reviewedAt: timestamp2("reviewedAt"),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [foreignKey({ name: "btrial_account_fk", columns: [table.accountId], foreignColumns: [businessAccounts.id] }).onDelete("cascade"), foreignKey({ name: "btrial_campaign_fk", columns: [table.campaignId], foreignColumns: [trialCampaigns.id] }).onDelete("cascade"), uniqueIndex2("business_trial_application_unique").on(table.campaignId, table.consumerUserId), uniqueIndex2("business_trial_application_idem_unique").on(table.consumerUserId, table.idempotencyKey), index2("business_trial_application_store_idx").on(table.storeId, table.status, table.createdAt)]);
var businessTrialVisitCharges = mysqlTable2("business_trial_visit_charges", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  accountId: int2("accountId").notNull().references(() => businessAccounts.id, { onDelete: "restrict" }),
  storeId: int2("storeId").notNull().references(() => stores.id, { onDelete: "restrict" }),
  trialApplicationId: int2("trialApplicationId").notNull(),
  amount: int2("amount").notNull(),
  chargedByUserId: int2("chargedByUserId").notNull().references(() => users2.id),
  chargedAt: timestamp2("chargedAt").defaultNow().notNull()
}, (table) => [
  foreignKey({ name: "btvc_trial_application_fk", columns: [table.trialApplicationId], foreignColumns: [trialApplications.id] }).onDelete("restrict"),
  uniqueIndex2("business_trial_visit_charge_application_unique").on(table.trialApplicationId),
  index2("business_trial_visit_charge_store_time_idx").on(table.storeId, table.chargedAt)
]);
var conversations = mysqlTable2("business_conversations", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  accountId: int2("accountId").notNull().references(() => businessAccounts.id, { onDelete: "cascade" }),
  storeId: int2("storeId").notNull().references(() => stores.id, { onDelete: "cascade" }),
  bookingId: int2("bookingId").references(() => bookings.id, { onDelete: "set null" }),
  trialApplicationId: int2("trialApplicationId"),
  consumerUserId: int2("consumerUserId").notNull().references(() => users2.id, { onDelete: "cascade" }),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [foreignKey({ name: "bconv_trial_app_fk", columns: [table.trialApplicationId], foreignColumns: [trialApplications.id] }).onDelete("set null"), uniqueIndex2("business_conversation_booking_unique").on(table.bookingId), uniqueIndex2("business_conversation_trial_unique").on(table.trialApplicationId), index2("business_conversation_scope_idx").on(table.accountId, table.storeId)]);
var conversationMessages = mysqlTable2("business_conversation_messages", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  conversationId: int2("conversationId").notNull(),
  senderUserId: int2("senderUserId").notNull().references(() => users2.id),
  senderKind: mysqlEnum2("senderKind", ["business", "consumer"]).notNull(),
  bodyCiphertext: text2("bodyCiphertext").notNull(),
  idempotencyKey: varchar2("idempotencyKey", { length: 128 }).notNull(),
  createdAt: timestamp2("createdAt").defaultNow().notNull()
}, (table) => [foreignKey({ name: "bcmsg_conversation_fk", columns: [table.conversationId], foreignColumns: [conversations.id] }).onDelete("cascade"), uniqueIndex2("business_message_idem_unique").on(table.conversationId, table.idempotencyKey), index2("business_message_timeline_idx").on(table.conversationId, table.createdAt)]);
var idempotencyKeys = mysqlTable2("business_idempotency_keys", {
  id: int2("id").autoincrement().primaryKey(),
  actorUserId: int2("actorUserId").notNull().references(() => users2.id, { onDelete: "cascade" }),
  scope: varchar2("scope", { length: 80 }).notNull(),
  key: varchar2("key", { length: 128 }).notNull(),
  requestHash: varchar2("requestHash", { length: 64 }).notNull(),
  resourceType: varchar2("resourceType", { length: 80 }).notNull(),
  resourceId: varchar2("resourceId", { length: 36 }).notNull(),
  createdAt: timestamp2("createdAt").defaultNow().notNull()
}, (table) => [uniqueIndex2("business_idempotency_actor_scope_key_unique").on(table.actorUserId, table.scope, table.key), index2("business_idempotency_created_idx").on(table.createdAt)]);
var businessAuditEvents = mysqlTable2("business_audit_events", {
  id: int2("id").autoincrement().primaryKey(),
  accountId: int2("accountId").notNull().references(() => businessAccounts.id, { onDelete: "cascade" }),
  storeId: int2("storeId").references(() => stores.id, { onDelete: "set null" }),
  actorUserId: int2("actorUserId").notNull().references(() => users2.id),
  action: varchar2("action", { length: 100 }).notNull(),
  entityType: varchar2("entityType", { length: 80 }).notNull(),
  entityId: varchar2("entityId", { length: 36 }).notNull(),
  metadata: json("metadata").$type(),
  createdAt: timestamp2("createdAt").defaultNow().notNull()
}, (table) => [index2("business_audit_scope_idx").on(table.accountId, table.storeId, table.createdAt)]);
var businessSupportTickets = mysqlTable2("business_support_tickets", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  accountId: int2("accountId").notNull(),
  storeId: int2("storeId"),
  createdByUserId: int2("createdByUserId").notNull(),
  category: mysqlEnum2("category", ["deposit", "pin", "address", "coupon", "other"]).notNull(),
  subject: varchar2("subject", { length: 160 }).notNull(),
  subjectCiphertext: text2("subjectCiphertext").notNull(),
  bodyCiphertext: text2("bodyCiphertext").notNull(),
  status: mysqlEnum2("status", ["open", "in_progress", "resolved"]).default("open").notNull(),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [
  foreignKey({ name: "bsup_account_fk", columns: [table.accountId], foreignColumns: [businessAccounts.id] }).onDelete("cascade"),
  foreignKey({ name: "bsup_store_fk", columns: [table.storeId], foreignColumns: [stores.id] }).onDelete("set null"),
  foreignKey({ name: "bsup_creator_fk", columns: [table.createdByUserId], foreignColumns: [users2.id] }).onDelete("cascade"),
  index2("business_support_account_time_idx").on(table.accountId, table.createdAt),
  index2("business_support_author_time_idx").on(table.createdByUserId, table.createdAt)
]);
var businessPaymentMethods = mysqlTable2("business_payment_methods", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  accountId: int2("accountId").notNull().references(() => businessAccounts.id, { onDelete: "cascade" }),
  storeId: int2("storeId").notNull().references(() => stores.id, { onDelete: "cascade" }),
  methodKind: mysqlEnum2("methodKind", ["card", "refund_bank", "partner_payout"]).notNull(),
  provider: mysqlEnum2("provider", ["portone", "danal", "bank"]).notNull(),
  status: mysqlEnum2("status", ["pending", "active", "replaced", "disabled"]).default("pending").notNull(),
  isDefault: boolean2("isDefault").default(false).notNull(),
  displayLabel: varchar2("displayLabel", { length: 120 }).notNull(),
  lastFour: varchar2("lastFour", { length: 4 }),
  encryptedDetails: text2("encryptedDetails").notNull(),
  createdByUserId: int2("createdByUserId").notNull().references(() => users2.id),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [
  index2("business_payment_method_store_idx").on(table.storeId, table.methodKind, table.status),
  index2("business_payment_method_account_idx").on(table.accountId, table.createdAt)
]);
var businessWithdrawalRequests = mysqlTable2("business_withdrawal_requests", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull(),
  accountId: int2("accountId").notNull().references(() => businessAccounts.id, { onDelete: "restrict" }),
  storeId: int2("storeId").notNull().references(() => stores.id, { onDelete: "restrict" }),
  payoutMethodId: int2("payoutMethodId").notNull().references(() => businessPaymentMethods.id, { onDelete: "restrict" }),
  createdByUserId: int2("createdByUserId").notNull().references(() => users2.id),
  amountKrw: int2("amountKrw").notNull(),
  memo: varchar2("memo", { length: 500 }).notNull(),
  status: mysqlEnum2("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  idempotencyKey: varchar2("idempotencyKey", { length: 36 }).notNull(),
  bankName: varchar2("bankName", { length: 40 }).notNull(),
  accountNumberLastFour: varchar2("accountNumberLastFour", { length: 4 }).notNull(),
  accountHolderMasked: varchar2("accountHolderMasked", { length: 80 }).notNull(),
  reviewedByUserId: int2("reviewedByUserId").references(() => users2.id),
  reviewedAt: timestamp2("reviewedAt"),
  decisionNote: varchar2("decisionNote", { length: 500 }),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [
  uniqueIndex2("business_withdrawal_request_public_uq").on(table.publicId),
  uniqueIndex2("business_withdrawal_request_idem_unique").on(table.accountId, table.idempotencyKey),
  index2("business_withdrawal_request_account_idx").on(table.accountId, table.storeId, table.createdAt),
  index2("business_withdrawal_request_status_idx").on(table.status, table.createdAt)
]);
var businessWalletBalances = mysqlTable2("business_wallet_balances", {
  id: int2("id").autoincrement().primaryKey(),
  accountId: int2("accountId").notNull().references(() => businessAccounts.id, { onDelete: "cascade" }),
  storeId: int2("storeId").notNull().references(() => stores.id, { onDelete: "cascade" }),
  availableBalance: int2("availableBalance").default(0).notNull(),
  lockedBalance: int2("lockedBalance").default(0).notNull(),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [uniqueIndex2("business_wallet_store_unique").on(table.storeId)]);
var businessPaymentTransactions = mysqlTable2("business_payment_transactions", {
  id: int2("id").autoincrement().primaryKey(),
  publicId: varchar2("publicId", { length: 36 }).notNull().unique(),
  accountId: int2("accountId").notNull().references(() => businessAccounts.id, { onDelete: "cascade" }),
  storeId: int2("storeId").notNull().references(() => stores.id, { onDelete: "cascade" }),
  actorUserId: int2("actorUserId").notNull().references(() => users2.id),
  paymentMethodId: int2("paymentMethodId"),
  provider: mysqlEnum2("provider", ["portone", "danal", "bank"]).notNull(),
  transactionType: mysqlEnum2("transactionType", ["wallet_topup", "refund", "partner_payout"]).notNull(),
  orderId: varchar2("orderId", { length: 64 }).notNull().unique(),
  idempotencyKey: varchar2("idempotencyKey", { length: 36 }).notNull().unique(),
  providerTransactionId: varchar2("providerTransactionId", { length: 128 }).unique(),
  amount: int2("amount").notNull(),
  status: mysqlEnum2("status", ["pending", "succeeded", "failed"]).default("pending").notNull(),
  confirmedAt: timestamp2("confirmedAt"),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  updatedAt: timestamp2("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => [
  foreignKey({ name: "bpt_payment_method_fk", columns: [table.paymentMethodId], foreignColumns: [businessPaymentMethods.id] }).onDelete("set null"),
  index2("business_payment_tx_store_time_idx").on(table.storeId, table.createdAt),
  index2("business_payment_tx_status_idx").on(table.status, table.createdAt)
]);
var consumerAppNotifications = mysqlTable2("consumerAppNotifications", {
  publicId: varchar2("publicId", { length: 64 }).primaryKey(),
  userOpenId: varchar2("userOpenId", { length: 64 }).notNull(),
  audience: mysqlEnum2("audience", ["consumer", "merchant", "admin"]).default("consumer").notNull(),
  type: varchar2("type", { length: 96 }).notNull(),
  mandatory: boolean2("mandatory").notNull().default(false),
  title: varchar2("title", { length: 200 }).notNull(),
  body: text2("body").notNull(),
  referenceId: varchar2("referenceId", { length: 128 }),
  idempotencyKey: varchar2("idempotencyKey", { length: 128 }).notNull(),
  createdAt: timestamp2("createdAt").defaultNow().notNull(),
  readAt: timestamp2("readAt")
}, (table) => ({
  userCreatedIdx: index2("consumer_app_notifications_user_created_idx").on(table.audience, table.userOpenId, table.createdAt),
  userReadIdx: index2("consumer_app_notifications_user_read_idx").on(table.audience, table.userOpenId, table.readAt),
  userEventUnique: uniqueIndex2("consumer_app_notifications_user_event_unique").on(table.audience, table.userOpenId, table.idempotencyKey)
}));
var marketplaceListingFavorites = mysqlTable2("marketplaceListingFavorites", {
  id: int2("id").autoincrement().primaryKey(),
  userOpenId: varchar2("userOpenId", { length: 64 }).notNull(),
  listingId: varchar2("listingId", { length: 96 }).notNull(),
  createdAt: timestamp2("createdAt").defaultNow().notNull()
}, (table) => ({
  userListingUnique: uniqueIndex2("marketplace_listing_favorites_user_listing_uq").on(table.userOpenId, table.listingId),
  userCreatedIdx: index2("marketplace_listing_favorites_user_created_idx").on(table.userOpenId, table.createdAt)
}));

// drizzle/schema.ts
init_schema();
var membershipOrders = mysqlTable5("membership_orders", {
  id: int5("id").autoincrement().primaryKey(),
  subscriptionId: int5("subscriptionId").notNull(),
  userOpenId: varchar5("userOpenId", { length: 64 }).notNull(),
  paymentEnvironment: mysqlEnum5("paymentEnvironment", ["test", "live"]).notNull(),
  orderId: varchar5("orderId", { length: 50 }).notNull(),
  cycleKey: varchar5("cycleKey", { length: 40 }).notNull(),
  orderType: mysqlEnum5("orderType", ["INITIAL", "RENEWAL"]).notNull(),
  status: mysqlEnum5("status", ["PENDING", "PROCESSING", "SUCCEEDED", "FAILED", "UNKNOWN"]).notNull().default("PENDING"),
  amount: int5("amount").notNull(),
  transactionId: varchar5("transactionId", { length: 64 }),
  returnOrigin: varchar5("returnOrigin", { length: 512 }),
  createdAt: timestamp5("createdAt").defaultNow().notNull(),
  updatedAt: timestamp5("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => ({
  orderIdUnique: uniqueIndex5("membership_order_order_id_uq").on(table.orderId),
  subscriptionCycleUnique: uniqueIndex5("membership_order_cycle_uq").on(table.subscriptionId, table.cycleKey),
  pendingLookupIdx: index5("membership_order_pending_idx").on(table.paymentEnvironment, table.status, table.createdAt)
}));
var consumerRefundRequests = mysqlTable5("consumer_refund_requests", {
  id: int5("id").autoincrement().primaryKey(),
  publicId: varchar5("publicId", { length: 36 }).notNull(),
  userOpenId: varchar5("userOpenId", { length: 64 }).notNull(),
  paymentOrderId: int5("paymentOrderId").notNull().references(() => membershipOrders.id, { onDelete: "restrict" }),
  amountKrw: int5("amountKrw").notNull(),
  reason: text5("reason").notNull(),
  status: mysqlEnum5("status", ["pending", "approved", "rejected"]).notNull().default("pending"),
  idempotencyKey: varchar5("idempotencyKey", { length: 96 }).notNull(),
  reviewerOpenId: varchar5("reviewerOpenId", { length: 64 }),
  reviewedAt: timestamp5("reviewedAt"),
  decisionNote: text5("decisionNote"),
  createdAt: timestamp5("createdAt").defaultNow().notNull(),
  updatedAt: timestamp5("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => ({
  publicIdUnique: uniqueIndex5("consumer_refund_public_id_uq").on(table.publicId),
  paymentUnique: uniqueIndex5("consumer_refund_payment_uq").on(table.paymentOrderId),
  idempotencyUnique: uniqueIndex5("consumer_refund_idempotency_uq").on(table.userOpenId, table.idempotencyKey),
  statusCreatedIdx: index5("consumer_refund_status_created_idx").on(table.status, table.createdAt),
  userCreatedIdx: index5("consumer_refund_user_created_idx").on(table.userOpenId, table.createdAt)
}));
var consumerRefundRequestAudit = mysqlTable5("consumer_refund_request_audit", {
  id: int5("id").autoincrement().primaryKey(),
  requestId: int5("requestId").notNull().references(() => consumerRefundRequests.id, { onDelete: "restrict" }),
  actorOpenId: varchar5("actorOpenId", { length: 64 }).notNull(),
  action: mysqlEnum5("action", ["submitted", "approved", "rejected"]).notNull(),
  statusFrom: mysqlEnum5("statusFrom", ["pending", "approved", "rejected"]),
  statusTo: mysqlEnum5("statusTo", ["pending", "approved", "rejected"]).notNull(),
  createdAt: timestamp5("createdAt").defaultNow().notNull()
}, (table) => ({
  requestCreatedIdx: index5("consumer_refund_audit_request_created_idx").on(table.requestId, table.createdAt),
  actorCreatedIdx: index5("consumer_refund_audit_actor_created_idx").on(table.actorOpenId, table.createdAt)
}));
var membershipSchedules = mysqlTable5("membership_schedules", {
  id: int5("id").autoincrement().primaryKey(),
  paymentEnvironment: mysqlEnum5("paymentEnvironment", ["test", "live"]).notNull(),
  taskUid: varchar5("taskUid", { length: 128 }).notNull(),
  createdAt: timestamp5("createdAt").defaultNow().notNull(),
  updatedAt: timestamp5("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => ({
  environmentUnique: uniqueIndex5("membership_schedule_environment_uq").on(table.paymentEnvironment),
  taskUidUnique: uniqueIndex5("membership_schedule_task_uid_uq").on(table.taskUid)
}));
var consumerIdentityChallenges = mysqlTable5("consumer_identity_challenges", {
  identityVerificationId: varchar5("identityVerificationId", { length: 128 }).primaryKey(),
  challengeTokenHash: varchar5("challengeTokenHash", { length: 64 }).notNull(),
  consumerOrigin: varchar5("consumerOrigin", { length: 512 }).notNull(),
  phoneNumberConsentPolicyVersion: varchar5("phoneNumberConsentPolicyVersion", { length: 32 }),
  phoneNumberConsentAcceptedAt: timestamp5("phoneNumberConsentAcceptedAt"),
  status: mysqlEnum5("status", ["PENDING", "VERIFIED", "FAILED", "EXPIRED"]).notNull().default("PENDING"),
  completedOpenId: varchar5("completedOpenId", { length: 64 }),
  failureCode: varchar5("failureCode", { length: 64 }),
  expiresAt: timestamp5("expiresAt").notNull(),
  usedAt: timestamp5("usedAt"),
  createdAt: timestamp5("createdAt").defaultNow().notNull()
}, (table) => ({
  challengeTokenUnique: uniqueIndex5("consumer_identity_challenge_token_uq").on(table.challengeTokenHash),
  statusExpiryIdx: index5("consumer_identity_challenge_status_exp_idx").on(table.status, table.expiresAt)
}));
var consumerProfiles3 = mysqlTable5("consumer_onboarding_profiles", {
  userOpenId: varchar5("userOpenId", { length: 64 }).primaryKey(),
  nickname: varchar5("nickname", { length: 40 }).notNull(),
  regionCode: varchar5("regionCode", { length: 16 }).notNull(),
  regionName: varchar5("regionName", { length: 128 }).notNull(),
  profileCompletedAt: timestamp5("profileCompletedAt"),
  createdAt: timestamp5("createdAt").defaultNow().notNull(),
  updatedAt: timestamp5("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => ({
  nicknameIdx: index5("consumer_profile_nickname_idx").on(table.nickname)
}));
var consumerReferralCodes = mysqlTable5("consumer_referral_codes", {
  id: int5("id").autoincrement().primaryKey(),
  code: varchar5("code", { length: 32 }).notNull(),
  partnerOpenId: varchar5("partnerOpenId", { length: 64 }),
  partnerLabel: varchar5("partnerLabel", { length: 96 }).notNull(),
  status: mysqlEnum5("status", ["ACTIVE", "DISABLED"]).notNull().default("ACTIVE"),
  expiresAt: timestamp5("expiresAt"),
  createdByOpenId: varchar5("createdByOpenId", { length: 64 }).notNull(),
  createdAt: timestamp5("createdAt").defaultNow().notNull(),
  updatedAt: timestamp5("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => ({
  codeUnique: uniqueIndex5("consumer_referral_code_uq").on(table.code),
  partnerIdx: index5("consumer_referral_partner_idx").on(table.partnerOpenId, table.status)
}));
var consumerReferralAttributions = mysqlTable5("consumer_referral_attributions", {
  id: int5("id").autoincrement().primaryKey(),
  consumerOpenId: varchar5("consumerOpenId", { length: 64 }).notNull(),
  referralCodeId: int5("referralCodeId").notNull(),
  referralCode: varchar5("referralCode", { length: 32 }).notNull(),
  partnerOpenId: varchar5("partnerOpenId", { length: 64 }),
  createdAt: timestamp5("createdAt").defaultNow().notNull()
}, (table) => ({
  consumerUnique: uniqueIndex5("consumer_referral_consumer_uq").on(table.consumerOpenId),
  codeIdx: index5("consumer_referral_attribution_code_idx").on(table.referralCodeId, table.createdAt)
}));
var consumerMembershipConsents = mysqlTable5("consumer_membership_consents", {
  id: int5("id").autoincrement().primaryKey(),
  userOpenId: varchar5("userOpenId", { length: 64 }).notNull(),
  decision: mysqlEnum5("decision", ["ACCEPTED", "DECLINED", "REVOKED"]).notNull(),
  policyVersion: varchar5("policyVersion", { length: 32 }).notNull(),
  amount: int5("amount").notNull(),
  currency: varchar5("currency", { length: 3 }).notNull().default("KRW"),
  billingInterval: varchar5("billingInterval", { length: 16 }).notNull().default("MONTHLY"),
  autoRenewal: boolean5("autoRenewal").notNull().default(true),
  source: mysqlEnum5("source", ["PROFILE_SETUP", "MEMBERSHIP_SETTINGS"]).notNull(),
  decidedAt: timestamp5("decidedAt").defaultNow().notNull()
}, (table) => ({
  userConsentIdx: index5("consumer_membership_consent_user_idx").on(table.userOpenId, table.id)
}));
var stagingRuntimeMarkers = mysqlTable5("staging_runtime_markers", {
  id: int5("id").autoincrement().primaryKey(),
  environment: varchar5("environment", { length: 32 }).notNull(),
  databaseName: varchar5("databaseName", { length: 128 }).notNull(),
  enabled: boolean5("enabled").notNull().default(false),
  createdAt: timestamp5("createdAt").defaultNow().notNull(),
  updatedAt: timestamp5("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => ({ environmentUnique: uniqueIndex5("staging_runtime_environment_uq").on(table.environment) }));
var legacyStagingTestAccounts = mysqlTable5("staging_test_accounts", {
  id: int5("id").autoincrement().primaryKey(),
  alias: varchar5("alias", { length: 64 }).notNull(),
  userOpenId: varchar5("userOpenId", { length: 64 }).notNull(),
  audience: mysqlEnum5("audience", ["consumer", "business", "admin"]).notNull(),
  persona: mysqlEnum5("persona", ["consumer_adult", "consumer_minor", "business_owner", "admin"]).notNull(),
  allowedHost: varchar5("allowedHost", { length: 255 }).notNull(),
  passwordHash: varchar5("passwordHash", { length: 255 }).notNull(),
  active: boolean5("active").notNull().default(true),
  createdAt: timestamp5("createdAt").defaultNow().notNull(),
  updatedAt: timestamp5("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => ({
  aliasUnique: uniqueIndex5("staging_test_account_alias_uq").on(table.alias),
  userUnique: uniqueIndex5("staging_test_account_user_uq").on(table.userOpenId),
  audienceHostIdx: index5("staging_test_account_audience_host_idx").on(table.audience, table.allowedHost, table.active)
}));
var stagingFixtureBatches = mysqlTable5("staging_fixture_batches", {
  id: int5("id").autoincrement().primaryKey(),
  version: varchar5("version", { length: 40 }).notNull(),
  recordCount: int5("recordCount").notNull(),
  createdAt: timestamp5("createdAt").defaultNow().notNull()
}, (table) => ({ versionUnique: uniqueIndex5("staging_fixture_batch_version_uq").on(table.version) }));
var stagingFixtureRegistry = mysqlTable5("staging_fixture_registry", {
  fixtureKey: varchar5("fixtureKey", { length: 96 }).primaryKey(),
  recordType: mysqlEnum5("recordType", ["coupon", "popup_ad", "meetup", "marketplace_listing", "marketplace_chat", "payment_scenario"]).notNull(),
  recordId: varchar5("recordId", { length: 96 }).notNull(),
  regionCode: varchar5("regionCode", { length: 20 }),
  imagePath: varchar5("imagePath", { length: 512 }),
  thumbnailPath: varchar5("thumbnailPath", { length: 512 }),
  createdAt: timestamp5("createdAt").defaultNow().notNull()
}, (table) => ({ typeIdx: index5("staging_fixture_registry_type_idx").on(table.recordType, table.createdAt) }));
var stagingPopupAds = mysqlTable5("staging_popup_ads", {
  id: int5("id").autoincrement().primaryKey(),
  fixtureKey: varchar5("fixtureKey", { length: 96 }).notNull().unique(),
  title: varchar5("title", { length: 160 }).notNull(),
  description: text5("description").notNull(),
  audience: mysqlEnum5("audience", ["consumer", "merchant"]).notNull(),
  regionCode: varchar5("regionCode", { length: 20 }).notNull(),
  imagePath: varchar5("imagePath", { length: 512 }).notNull(),
  thumbnailPath: varchar5("thumbnailPath", { length: 512 }).notNull(),
  enabled: boolean5("enabled").notNull().default(true),
  startsAt: timestamp5("startsAt").notNull(),
  endsAt: timestamp5("endsAt").notNull(),
  createdAt: timestamp5("createdAt").defaultNow().notNull(),
  updatedAt: timestamp5("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => ({ audienceRegionIdx: index5("staging_popup_ads_audience_region_idx").on(table.audience, table.regionCode, table.enabled) }));
var stagingMeetups = mysqlTable5("staging_meetups", {
  id: int5("id").autoincrement().primaryKey(),
  fixtureKey: varchar5("fixtureKey", { length: 96 }).notNull().unique(),
  title: varchar5("title", { length: 160 }).notNull(),
  category: varchar5("category", { length: 80 }).notNull(),
  description: text5("description").notNull(),
  regionCode: varchar5("regionCode", { length: 20 }).notNull(),
  regionLabel: varchar5("regionLabel", { length: 160 }).notNull(),
  hostOpenId: varchar5("hostOpenId", { length: 64 }).notNull(),
  imagePath: varchar5("imagePath", { length: 512 }).notNull(),
  thumbnailPath: varchar5("thumbnailPath", { length: 512 }).notNull(),
  startsAt: timestamp5("startsAt").notNull(),
  endsAt: timestamp5("endsAt").notNull(),
  maxParticipants: int5("maxParticipants").notNull().default(12),
  status: mysqlEnum5("status", ["open", "closed", "cancelled"]).notNull().default("open"),
  createdAt: timestamp5("createdAt").defaultNow().notNull(),
  updatedAt: timestamp5("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => ({ regionStatusIdx: index5("staging_meetups_region_status_idx").on(table.regionCode, table.status, table.startsAt) }));
var stagingPaymentScenarios = mysqlTable5("staging_payment_scenarios", {
  id: int5("id").autoincrement().primaryKey(),
  fixtureKey: varchar5("fixtureKey", { length: 96 }).notNull().unique(),
  userOpenId: varchar5("userOpenId", { length: 64 }).notNull(),
  scenario: varchar5("scenario", { length: 48 }).notNull(),
  regionCode: varchar5("regionCode", { length: 20 }).notNull(),
  paymentEnvironment: mysqlEnum5("paymentEnvironment", ["test", "live"]).notNull().default("test"),
  amountKrw: int5("amountKrw").notNull().default(0),
  status: varchar5("status", { length: 40 }).notNull(),
  dueAt: timestamp5("dueAt"),
  metadata: json4("metadata").$type().notNull(),
  createdAt: timestamp5("createdAt").defaultNow().notNull()
}, (table) => ({
  userScenarioIdx: index5("staging_payment_scenarios_user_idx").on(table.userOpenId, table.scenario),
  regionStatusIdx: index5("staging_payment_scenarios_region_idx").on(table.regionCode, table.status)
}));
var stagingMeetupParticipants = mysqlTable5("staging_meetup_participants", {
  id: int5("id").autoincrement().primaryKey(),
  meetupId: int5("meetupId").notNull(),
  userOpenId: varchar5("userOpenId", { length: 64 }).notNull(),
  status: mysqlEnum5("status", ["joined", "cancelled"]).notNull().default("joined"),
  createdAt: timestamp5("createdAt").defaultNow().notNull(),
  updatedAt: timestamp5("updatedAt").defaultNow().onUpdateNow().notNull()
}, (table) => ({
  meetupUserUnique: uniqueIndex5("staging_meetup_participant_user_uq").on(table.meetupId, table.userOpenId),
  meetupStatusIdx: index5("staging_meetup_participant_status_idx").on(table.meetupId, table.status)
}));

// server/staging/database-connection.ts
var STAGING_SHARED_DATABASE_NAME = "tkb_staging";
var STAGING_SHARED_DATABASE_HOST = "127.0.0.1";
var STAGING_SHARED_DATABASE_PORT = "4306";
var STAGING_MYSQL_POOL_LIMIT = 2;
function applyStagingDatabasePoolLimit(databaseUrl, env = process.env) {
  if (env.NODE_ENV !== "staging" || env.TINKERBELL_STAGING_AUTH_ENABLED !== "1" || env.TINKERBELL_STAGING_DATABASE_NAME !== STAGING_SHARED_DATABASE_NAME || env.DATABASE_URL !== databaseUrl) {
    return databaseUrl;
  }
  try {
    const url = new URL(databaseUrl);
    const databaseName = decodeURIComponent(url.pathname.replace(/^\/+/, ""));
    if (url.protocol !== "mysql:" || url.hostname !== STAGING_SHARED_DATABASE_HOST || url.port !== STAGING_SHARED_DATABASE_PORT || databaseName !== STAGING_SHARED_DATABASE_NAME) {
      return databaseUrl;
    }
    url.searchParams.set("connectionLimit", String(STAGING_MYSQL_POOL_LIMIT));
    return url.toString();
  } catch {
    return databaseUrl;
  }
}

// server/db.ts
var _db = null;
async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(applyStagingDatabasePoolLimit(process.env.DATABASE_URL));
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}
async function getUserByOpenId(openId) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return void 0;
  }
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : void 0;
}

// server/_core/km-admin-auth.ts
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// shared/staging-host-policy.ts
var STAGING_HOST_BY_AUDIENCE = {
  consumer: "stage.tkb.ai.kr",
  business: "stage-biz.tkb.ai.kr",
  admin: "km-staging.tkb.ai.kr"
};
function normalizeStagingHost(value) {
  if (typeof value !== "string") return null;
  const first = value.split(",")[0]?.trim().toLowerCase();
  if (!first || first.length > 255 || /[\s@/\\?#]/.test(first)) return null;
  try {
    const hostname = new URL(`https://${first}`).hostname.toLowerCase().replace(/\.$/, "");
    return Object.values(STAGING_HOST_BY_AUDIENCE).includes(hostname) ? hostname : null;
  } catch {
    return null;
  }
}
function singleHeaderValue(value) {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && value.length === 1 && typeof value[0] === "string") return value[0];
  return null;
}
function resolveTrustedStagingRequestHost(hostHeader, forwardedHostHeader) {
  const rawHost = singleHeaderValue(hostHeader);
  if (!rawHost || rawHost.includes(",")) return null;
  const host = normalizeStagingHost(rawHost);
  if (!host) return null;
  if (forwardedHostHeader === void 0 || forwardedHostHeader === null) return host;
  const rawForwardedHost = singleHeaderValue(forwardedHostHeader);
  if (!rawForwardedHost || rawForwardedHost.includes(",")) return null;
  const forwardedHost = normalizeStagingHost(rawForwardedHost);
  return forwardedHost === host ? host : null;
}
function stagingAudienceForHost(value) {
  const host = normalizeStagingHost(value);
  if (!host) return null;
  return Object.entries(STAGING_HOST_BY_AUDIENCE).find(([, allowedHost]) => allowedHost === host)?.[0] ?? null;
}

// server/_core/km-admin-auth.ts
var KM_ADMIN_SESSION_COOKIE = "km_admin_session";
var KM_ADMIN_SESSION_TTL_SECONDS = 30 * 60;
var KM_ADMIN_LOGIN_MAX_ATTEMPTS = 5;
var KM_ADMIN_LOGIN_WINDOW_MS = 15 * 60 * 1e3;
var SCRYPT_SALT_BYTES = 16;
var SCRYPT_KEY_BYTES = 64;
var loginAttempts = /* @__PURE__ */ new Map();
function getHeader(req, name) {
  const direct = req.get(name);
  if (typeof direct === "string") return direct;
  const value = req.headers[name.toLowerCase()];
  return typeof value === "string" ? value : void 0;
}
function getKMAdminAudienceHost(req) {
  const host = getHeader(req, "host");
  const forwardedHost = getHeader(req, "x-forwarded-host");
  const trustedHost = resolveTrustedStagingRequestHost(host, forwardedHost);
  if (!trustedHost || trustedHost !== STAGING_HOST_BY_AUDIENCE.admin) return null;
  if (stagingAudienceForHost(trustedHost) !== "admin") return null;
  return trustedHost;
}
function readKMAdminConfig(env = process.env) {
  const username = env.KM_ADMIN_USERNAME;
  const openId = env.KM_ADMIN_OPEN_ID;
  const verifier = env.KM_ADMIN_PASSWORD_SCRYPT;
  const sessionSecret = env.KM_ADMIN_SESSION_SECRET;
  const audienceHost = normalizeStagingHost(STAGING_HOST_BY_AUDIENCE.admin);
  if (typeof username !== "string" || !username || username.trim() !== username || username.length > 128) return null;
  if (typeof openId !== "string" || openId.trim() !== openId || openId.length < 3 || openId.length > 255 || /\s/.test(openId)) return null;
  if (typeof verifier !== "string" || !/^[0-9a-fA-F]{32}:[0-9a-fA-F]{128}$/.test(verifier)) return null;
  if (typeof sessionSecret !== "string" || sessionSecret.trim() !== sessionSecret || Buffer.byteLength(sessionSecret, "utf8") < 32) return null;
  if (!audienceHost || stagingAudienceForHost(audienceHost) !== "admin") return null;
  if (env.NODE_ENV === "staging" && (env.TINKERBELL_STAGING_AUTH_ENABLED !== "1" || audienceHost.endsWith(".invalid"))) return null;
  const [saltHex, digestHex] = verifier.split(":");
  const passwordSalt = Buffer.from(saltHex, "hex");
  const passwordDigest = Buffer.from(digestHex, "hex");
  if (passwordSalt.length !== SCRYPT_SALT_BYTES || passwordDigest.length !== SCRYPT_KEY_BYTES) return null;
  return { username, openId, passwordSalt, passwordDigest, sessionSecret, audienceHost };
}
function constantTimeStringEquals(left, right) {
  const leftDigest = createHash("sha256").update(left, "utf8").digest();
  const rightDigest = createHash("sha256").update(right, "utf8").digest();
  return timingSafeEqual(leftDigest, rightDigest) && left === right;
}
function deriveScrypt(password, salt) {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, SCRYPT_KEY_BYTES, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}
async function verifyKMAdminPassword(password, config) {
  if (typeof password !== "string" || password.length === 0 || Buffer.byteLength(password, "utf8") > 1024) return false;
  try {
    const actual = await deriveScrypt(password, config.passwordSalt);
    return timingSafeEqual(actual, config.passwordDigest);
  } catch {
    return false;
  }
}
function signSessionPayload(payload, secret) {
  return createHmac("sha256", secret).update(payload, "utf8").digest();
}
function createKMAdminSessionToken(openId, audienceHost, secret, nowMs = Date.now()) {
  const issuedAt = Math.floor(nowMs / 1e3);
  const claims = {
    v: 1,
    sub: openId,
    aud: audienceHost,
    iat: issuedAt,
    exp: issuedAt + KM_ADMIN_SESSION_TTL_SECONDS
  };
  const payload = Buffer.from(JSON.stringify(claims), "utf8").toString("base64url");
  const signature = signSessionPayload(payload, secret).toString("base64url");
  return `${payload}.${signature}`;
}
function verifyKMAdminSessionToken(token, config, audienceHost, nowMs = Date.now()) {
  if (typeof token !== "string" || token.length > 2048) return null;
  const parts = token.split(".");
  if (parts.length !== 2 || !/^[A-Za-z0-9_-]+$/.test(parts[0]) || !/^[A-Za-z0-9_-]{43}$/.test(parts[1])) return null;
  let claims;
  try {
    const payloadBytes = Buffer.from(parts[0], "base64url");
    const providedSignature = Buffer.from(parts[1], "base64url");
    if (payloadBytes.toString("base64url") !== parts[0] || providedSignature.toString("base64url") !== parts[1]) return null;
    const expectedSignature = signSessionPayload(parts[0], config.sessionSecret);
    if (providedSignature.length !== expectedSignature.length || !timingSafeEqual(providedSignature, expectedSignature)) return null;
    claims = JSON.parse(payloadBytes.toString("utf8"));
  } catch {
    return null;
  }
  if (!claims || typeof claims !== "object") return null;
  const candidate = claims;
  const now = Math.floor(nowMs / 1e3);
  if (candidate.v !== 1 || candidate.sub !== config.openId || candidate.aud !== audienceHost || audienceHost !== config.audienceHost) return null;
  if (!Number.isSafeInteger(candidate.iat) || !Number.isSafeInteger(candidate.exp)) return null;
  if (candidate.iat > now || candidate.exp <= now) return null;
  if (candidate.exp - candidate.iat !== KM_ADMIN_SESSION_TTL_SECONDS) return null;
  return candidate;
}
function getCookieValue(req) {
  const header = req.headers.cookie;
  if (typeof header !== "string") return null;
  const values = [];
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() === KM_ADMIN_SESSION_COOKIE) values.push(part.slice(separator + 1).trim());
  }
  return values.length === 1 && values[0] ? values[0] : null;
}
async function authenticateKMAdminRequest(req, nowMs = Date.now()) {
  const config = readKMAdminConfig();
  const audienceHost = getKMAdminAudienceHost(req);
  const token = getCookieValue(req);
  if (!config || !audienceHost || !token) return null;
  const claims = verifyKMAdminSessionToken(token, config, audienceHost, nowMs);
  if (!claims) return null;
  try {
    const user = await getUserByOpenId(config.openId);
    if (!user || user.openId !== config.openId || user.role !== "admin") return null;
    return user;
  } catch {
    return null;
  }
}
function isKMAdminSameOriginRequest(req) {
  if (getHeader(req, "sec-fetch-site")?.trim().toLowerCase() !== "same-origin") return false;
  const origin = getHeader(req, "origin")?.trim();
  const audienceHost = getKMAdminAudienceHost(req);
  if (!origin || !audienceHost) return false;
  try {
    const parsed = new URL(origin);
    return parsed.protocol === "https:" && parsed.origin === `https://${audienceHost}` && !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}
function clientRateLimitKey(req) {
  const address = req.ip || req.socket.remoteAddress || "unknown";
  return createHash("sha256").update(address, "utf8").digest("hex");
}
function reserveLoginAttempt(key, nowMs) {
  const current = loginAttempts.get(key);
  if (!current || current.resetAt <= nowMs) {
    if (loginAttempts.size >= 1e4) {
      for (const [entryKey, entry] of loginAttempts) {
        if (entry.resetAt <= nowMs) loginAttempts.delete(entryKey);
      }
      if (loginAttempts.size >= 1e4) return false;
    }
    loginAttempts.set(key, { attempts: 1, resetAt: nowMs + KM_ADMIN_LOGIN_WINDOW_MS });
    return true;
  }
  if (current.attempts >= KM_ADMIN_LOGIN_MAX_ATTEMPTS) return false;
  current.attempts += 1;
  return true;
}
function clearLoginAttempts(key) {
  loginAttempts.delete(key);
}
async function attemptKMAdminLogin(req, username, password, nowMs = Date.now()) {
  const config = readKMAdminConfig();
  const audienceHost = getKMAdminAudienceHost(req);
  if (!config || !audienceHost) return { token: null, rateLimited: false };
  const rateKey = clientRateLimitKey(req);
  if (!reserveLoginAttempt(rateKey, nowMs)) return { token: null, rateLimited: true };
  const usernameMatches = constantTimeStringEquals(username, config.username);
  const passwordMatches = await verifyKMAdminPassword(password, config);
  if (!usernameMatches || !passwordMatches) return { token: null, rateLimited: false };
  try {
    const user = await getUserByOpenId(config.openId);
    if (!user || user.openId !== config.openId || user.role !== "admin") return { token: null, rateLimited: false };
  } catch {
    return { token: null, rateLimited: false };
  }
  clearLoginAttempts(rateKey);
  return { token: createKMAdminSessionToken(config.openId, audienceHost, config.sessionSecret, nowMs), rateLimited: false };
}
function setKMAdminNoStore(res) {
  res.setHeader("Cache-Control", "no-store, private, max-age=0");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
}

// server/_core/km-admin-staging-router.ts
import { and as and13, count as count4, desc as desc9, eq as eq16, gt as gt3, isNotNull as isNotNull6, or as or4, sql as sql4 } from "drizzle-orm";
import { TRPCError as TRPCError15 } from "@trpc/server";
import { z as z10 } from "zod";

// merchant/server/admin-coupon-monitoring.ts
import { and as and3, asc, count, countDistinct, desc, eq as eq6, gte, inArray, isNotNull as isNotNull2 } from "drizzle-orm";
import { TRPCError as TRPCError6 } from "@trpc/server";
import { z as z2 } from "zod";

// shared/const.ts
var ONE_YEAR_MS = 1e3 * 60 * 60 * 24 * 365;
var UNAUTHED_ERR_MSG = "Please login (10001)";
var NOT_ADMIN_ERR_MSG = "You do not have required permission (10002)";

// server/_core/trpc.ts
import { eq as eq3 } from "drizzle-orm";
import { initTRPC, TRPCError as TRPCError2 } from "@trpc/server";
import superjson from "superjson";

// server/_core/staging-request-boundary.ts
import { TRPCError } from "@trpc/server";

// shared/staging-mode-policy.ts
var STAGING_TEST_MODES = [
  "consumer_minor",
  "business_general"
];
var AUDIENCE_BY_MODE = {
  consumer_minor: "consumer",
  business_general: "business"
};
function isStagingTestMode(value) {
  return typeof value === "string" && STAGING_TEST_MODES.includes(value);
}
function stagingModeAudience(mode) {
  return AUDIENCE_BY_MODE[mode];
}
function getStagingModeFromLoginMethod(value) {
  if (typeof value !== "string" || !value.startsWith("staging_mode_")) return null;
  const mode = value.slice("staging_mode_".length);
  return isStagingTestMode(mode) ? mode : null;
}
function stagingModeMatchesAudience(mode, audience) {
  return stagingModeAudience(mode) === audience;
}
function isBusinessStagingMode(mode) {
  return mode === "business_general";
}
function isAdultCouponAllowedByStagingMode(mode, adultRestricted) {
  return !adultRestricted || mode !== "business_general";
}

// server/staging/runtime.ts
import { and, eq as eq2, isNotNull } from "drizzle-orm";

// server/staging/config.ts
var STAGING_DATABASE_NAME_PATTERN = /(?:^|[-_])(?:test|testing|stage|staging)(?:$|[-_])/i;
var COUPON_MONITORING_DATABASE_NAME = "tkb_staging";
var COUPON_MONITORING_DATABASE_HOST = "127.0.0.1";
var COUPON_MONITORING_DATABASE_PORT = "4306";
function databaseNameFromUrl(value) {
  if (typeof value !== "string" || !value.trim()) return "";
  try {
    const pathname = new URL(value.trim()).pathname.replace(/^\/+/, "");
    return decodeURIComponent(pathname).trim();
  } catch {
    return "";
  }
}
function getConfiguredStagingDatabaseName(env = process.env) {
  return (env.TINKERBELL_STAGING_DATABASE_NAME ?? "").trim();
}
function isStagingAdminCouponMonitoringDatabaseTarget(env = process.env) {
  if (getConfiguredStagingDatabaseName(env) !== COUPON_MONITORING_DATABASE_NAME) return false;
  try {
    const url = new URL((env.DATABASE_URL ?? "").trim());
    return url.hostname === COUPON_MONITORING_DATABASE_HOST && url.port === COUPON_MONITORING_DATABASE_PORT && databaseNameFromUrl(env.DATABASE_URL) === COUPON_MONITORING_DATABASE_NAME;
  } catch {
    return false;
  }
}
function requiresStagingHostBoundary(env = process.env) {
  return (env.NODE_ENV === "production" || env.NODE_ENV === "staging") && env.TINKERBELL_STAGING_AUTH_ENABLED === "1";
}
function isStagingAuthEnvironmentEnabled(host, env = process.env) {
  const hostAudience = stagingAudienceForHost(host);
  const expectedDatabaseName = getConfiguredStagingDatabaseName(env);
  const actualDatabaseName = databaseNameFromUrl(env.DATABASE_URL);
  return requiresStagingHostBoundary(env) && (env.MANUS_JWT_SECRET ?? "").trim().length >= 32 && hostAudience !== null && expectedDatabaseName.length > 0 && expectedDatabaseName === actualDatabaseName && STAGING_DATABASE_NAME_PATTERN.test(actualDatabaseName);
}

// server/consumer-onboarding/staging-auth-policy.ts
function isNoPhoneStagingAuthEnabled(_nodeEnv, _optIn) {
  return _nodeEnv === "staging" && _optIn === "1";
}

// server/staging/phone-identity-policy.ts
var VERIFIED_MINOR_AGE_BANDS = /* @__PURE__ */ new Set(["UNDER_14", "14_18"]);
var VERIFIED_ADULT_AGE_BANDS = /* @__PURE__ */ new Set(["19_29", "30_39", "40_49", "50_59", "60_PLUS"]);
function isProviderVerifiedPhoneIdentity(identity) {
  return identity?.identitySource === "provider" && Boolean(identity.verifiedAt);
}
function isProviderVerifiedAdultPhoneIdentity(identity) {
  return isProviderVerifiedPhoneIdentity(identity) && VERIFIED_ADULT_AGE_BANDS.has(identity?.ageBand ?? "");
}
function isProviderVerifiedMinorPhoneIdentity(identity) {
  return isProviderVerifiedPhoneIdentity(identity) && VERIFIED_MINOR_AGE_BANDS.has(identity?.ageBand ?? "");
}

// server/staging/runtime.ts
async function hasActiveStagingDatabaseMarker(dbOverride) {
  const db = dbOverride ?? await getDb();
  const databaseName = getConfiguredStagingDatabaseName();
  if (!db || !databaseName) return false;
  try {
    const [marker] = await db.select({ enabled: stagingRuntimeMarkers.enabled }).from(stagingRuntimeMarkers).where(and(
      eq2(stagingRuntimeMarkers.environment, "external-staging"),
      eq2(stagingRuntimeMarkers.databaseName, databaseName),
      eq2(stagingRuntimeMarkers.enabled, true)
    )).limit(1);
    return Boolean(marker?.enabled);
  } catch {
    return false;
  }
}
async function isStagingRuntimeReadyForHost(host) {
  if (!isStagingAuthEnvironmentEnabled(host)) return false;
  return hasActiveStagingDatabaseMarker();
}
async function getStagingModeForRequest(openId, host) {
  if (!isNoPhoneStagingAuthEnabled(process.env.NODE_ENV, process.env.TINKERBELL_STAGING_NO_PHONE_AUTH_ENABLED)) return null;
  const audience = stagingAudienceForHost(host);
  const normalizedHost = normalizeStagingHost(host);
  const db = await getDb();
  const databaseName = getConfiguredStagingDatabaseName();
  if (!openId || !audience || audience === "admin" || !db || !databaseName || normalizedHost !== STAGING_HOST_BY_AUDIENCE[audience] || !isStagingAuthEnvironmentEnabled(host) || !await hasActiveStagingDatabaseMarker(db)) return null;
  const [user] = await db.select({ role: users.role, loginMethod: users.loginMethod }).from(users).where(eq2(users.openId, openId)).limit(1);
  if (!user || user.role !== "user") return null;
  const mode = getStagingModeFromLoginMethod(user.loginMethod);
  if (!mode || !stagingModeMatchesAudience(mode, audience)) return null;
  const [identity] = await db.select({ identitySource: consumerPhoneIdentities.identitySource }).from(consumerPhoneIdentities).where(and(
    eq2(consumerPhoneIdentities.userOpenId, openId),
    eq2(consumerPhoneIdentities.identitySource, "staging_test"),
    isNotNull(consumerPhoneIdentities.verifiedAt)
  )).limit(1);
  return identity ? mode : null;
}
async function isVerifiedPhoneIdentityAllowedForRequest(openId, host) {
  const audience = stagingAudienceForHost(host);
  const allowedHost = audience ? STAGING_HOST_BY_AUDIENCE[audience] : null;
  const normalizedHost = normalizeStagingHost(host);
  const db = await getDb();
  const databaseName = getConfiguredStagingDatabaseName();
  if (!audience || !allowedHost || normalizedHost !== allowedHost || !openId || !db || !databaseName) return false;
  if (!isStagingAuthEnvironmentEnabled(host) || !await hasActiveStagingDatabaseMarker(db)) return false;
  const [user] = await db.select({ role: users.role }).from(users).where(eq2(users.openId, openId)).limit(1);
  if (!user) return false;
  if (audience === "admin") return user.role === "admin";
  if (user.role !== "user") return false;
  const [identity] = await db.select({
    ageBand: consumerPhoneIdentities.ageBand,
    identitySource: consumerPhoneIdentities.identitySource,
    verifiedAt: consumerPhoneIdentities.verifiedAt
  }).from(consumerPhoneIdentities).where(and(
    eq2(consumerPhoneIdentities.userOpenId, openId),
    eq2(consumerPhoneIdentities.identitySource, "provider"),
    isNotNull(consumerPhoneIdentities.verifiedAt)
  )).limit(1);
  if (!isProviderVerifiedPhoneIdentity(identity)) return false;
  if (audience === "business" && isProviderVerifiedMinorPhoneIdentity(identity)) return false;
  return true;
}

// server/_core/staging-request-boundary.ts
var PUBLIC_COMMON_PATHS = /* @__PURE__ */ new Set(["auth.me", "auth.logout"]);
var KM_ADMIN_OWN_AUTH_PATHS = /* @__PURE__ */ new Set(["adminAuth.me", "adminAuth.login", "adminAuth.logout"]);
var ADMIN_ONLY_PATH_PREFIXES = ["adminBusiness.", "adminConsumerRefunds."];
var PUBLIC_PHONE_IDENTITY_PATHS = /* @__PURE__ */ new Set([
  "phoneIdentity.begin",
  "phoneIdentity.complete",
  "phoneIdentity.session",
  "phoneIdentity.stagingTestStatus",
  "phoneIdentity.enterStagingMode"
]);
function stagingUnavailable() {
  throw new TRPCError({ code: "NOT_FOUND", message: "Not Found" });
}
function trustedRequestHost(ctx) {
  const hostHeader = ctx.req.get?.("host") ?? ctx.req.headers?.host;
  const forwardedHostHeader = ctx.req.get?.("x-forwarded-host") ?? ctx.req.headers?.["x-forwarded-host"];
  return resolveTrustedStagingRequestHost(hostHeader, forwardedHostHeader);
}
async function hasAllowedApplicationIdentity(openId, host, audience) {
  if (await isVerifiedPhoneIdentityAllowedForRequest(openId, host)) return true;
  if (!isNoPhoneStagingAuthEnabled(process.env.NODE_ENV, process.env.TINKERBELL_STAGING_NO_PHONE_AUTH_ENABLED)) return false;
  const mode = await getStagingModeForRequest(openId, host);
  return Boolean(mode && stagingModeMatchesAudience(mode, audience));
}
async function assertStagingRequestIdentity(ctx, path) {
  const host = trustedRequestHost(ctx);
  const audience = stagingAudienceForHost(host);
  if (KM_ADMIN_OWN_AUTH_PATHS.has(path)) {
    if (!host || host !== STAGING_HOST_BY_AUDIENCE.admin || audience !== "admin") stagingUnavailable();
    ctx.res?.setHeader?.("Cache-Control", "no-store, private, max-age=0");
    ctx.res?.setHeader?.("Pragma", "no-cache");
    ctx.res?.setHeader?.("Expires", "0");
    return;
  }
  if (!audience) {
    if (requiresStagingHostBoundary()) stagingUnavailable();
    return;
  }
  if (ADMIN_ONLY_PATH_PREFIXES.some((prefix) => path.startsWith(prefix)) && audience !== "admin") stagingUnavailable();
  if (audience === "admin") {
    if (path === "auth.me" || path === "auth.logout" || PUBLIC_PHONE_IDENTITY_PATHS.has(path)) stagingUnavailable();
    if (ctx.kmAdminUser?.openId && ctx.kmAdminUser.role === "admin") return;
    throw new TRPCError({ code: "UNAUTHORIZED", message: "\uAD00\uB9AC\uC790 \uC790\uCCB4 \uB85C\uADF8\uC778\uC774 \uD544\uC694\uD569\uB2C8\uB2E4." });
  }
  if (PUBLIC_COMMON_PATHS.has(path)) {
    if (path === "auth.me" && ctx.user?.openId && !await hasAllowedApplicationIdentity(ctx.user.openId, host, audience)) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "\uD734\uB300\uD3F0 \uBCF8\uC778\uD655\uC778\uC774 \uD544\uC694\uD569\uB2C8\uB2E4."
      });
    }
    return;
  }
  if (PUBLIC_PHONE_IDENTITY_PATHS.has(path)) return;
  if (!ctx.user?.openId) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "\uD734\uB300\uD3F0 \uBCF8\uC778\uD655\uC778\uC744 \uC644\uB8CC\uD574 \uC8FC\uC138\uC694."
    });
  }
  if (!await hasAllowedApplicationIdentity(ctx.user.openId, host, audience)) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "\uC774 \uC571\uC5D0\uC11C \uC0AC\uC6A9\uD560 \uC218 \uC788\uB294 \uD734\uB300\uD3F0 \uBCF8\uC778\uD655\uC778 \uACC4\uC815\uC774 \uC544\uB2D9\uB2C8\uB2E4."
    });
  }
}

// server/_core/trpc.ts
var t = initTRPC.context().create({
  transformer: superjson
});
var router = t.router;
var stageHostBoundary = t.middleware(async ({ ctx, path, next }) => {
  await assertStagingRequestIdentity(ctx, path);
  return next();
});
var publicProcedure = t.procedure.use(stageHostBoundary);
var requireUser = t.middleware(async (opts) => {
  const { ctx, next } = opts;
  if (!ctx.user) throw new TRPCError2({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  return next({ ctx: { ...ctx, user: ctx.user } });
});
var requireConsumerPhone = t.middleware(async ({ ctx, next }) => {
  if (!ctx.user) throw new TRPCError2({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  const db = await getDb();
  if (!db) throw new TRPCError2({ code: "SERVICE_UNAVAILABLE", message: "\uC11C\uBE44\uC2A4 \uC815\uBCF4\uB97C \uBD88\uB7EC\uC62C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
  const verified = await db.select({ id: consumerPhoneIdentities.id }).from(consumerPhoneIdentities).where(eq3(consumerPhoneIdentities.userOpenId, ctx.user.openId)).limit(1);
  if (!verified.length) throw new TRPCError2({ code: "UNAUTHORIZED", message: "\uD734\uB300\uD3F0 \uBCF8\uC778\uC778\uC99D\uC774 \uD544\uC694\uD569\uB2C8\uB2E4." });
  return next({ ctx: { ...ctx, user: ctx.user } });
});
var requireCompletedConsumerProfile = t.middleware(async ({ ctx, next }) => {
  if (!ctx.user) throw new TRPCError2({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  const db = await getDb();
  if (!db) throw new TRPCError2({ code: "SERVICE_UNAVAILABLE", message: "\uC11C\uBE44\uC2A4 \uC815\uBCF4\uB97C \uBD88\uB7EC\uC62C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
  const [verified, profiles] = await Promise.all([
    db.select({ id: consumerPhoneIdentities.id }).from(consumerPhoneIdentities).where(eq3(consumerPhoneIdentities.userOpenId, ctx.user.openId)).limit(1),
    db.select({ profileCompletedAt: consumerProfiles3.profileCompletedAt }).from(consumerProfiles3).where(eq3(consumerProfiles3.userOpenId, ctx.user.openId)).limit(1)
  ]);
  if (!verified.length) throw new TRPCError2({ code: "UNAUTHORIZED", message: "\uD734\uB300\uD3F0 \uBCF8\uC778\uC778\uC99D\uC774 \uD544\uC694\uD569\uB2C8\uB2E4." });
  if (!profiles[0]?.profileCompletedAt) throw new TRPCError2({ code: "PRECONDITION_FAILED", message: "\uD504\uB85C\uD544 \uC124\uC815\uC744 \uC644\uB8CC\uD574 \uC8FC\uC138\uC694." });
  return next({ ctx: { ...ctx, user: ctx.user } });
});
var protectedProcedure = publicProcedure.use(requireUser);
var consumerPhoneProtectedProcedure = publicProcedure.use(requireConsumerPhone);
var consumerProfileCompleteProtectedProcedure = publicProcedure.use(requireCompletedConsumerProfile);
function isKMAdminAudienceRequest(req) {
  const readHeader = (name) => {
    const fromGetter = typeof req.get === "function" ? req.get(name) : void 0;
    const fromHeaders = req.headers?.[name.toLowerCase()];
    const value = fromGetter ?? fromHeaders;
    return typeof value === "string" ? value : void 0;
  };
  return stagingAudienceForHost(readHeader("host")) === "admin" || stagingAudienceForHost(readHeader("x-forwarded-host")) === "admin";
}
var adminProcedure = publicProcedure.use(
  t.middleware(async (opts) => {
    const { ctx, next } = opts;
    if (isKMAdminAudienceRequest(ctx.req)) {
      const config = readKMAdminConfig();
      const adminUser = ctx.kmAdminUser;
      if (!config || !adminUser || adminUser.openId !== config.openId || adminUser.role !== "admin") {
        throw new TRPCError2({ code: "UNAUTHORIZED", message: "\uAD00\uB9AC\uC790 \uC790\uCCB4 \uB85C\uADF8\uC778\uC774 \uD544\uC694\uD569\uB2C8\uB2E4." });
      }
      const method = ctx.req.method?.toUpperCase();
      if (!method || method !== "GET" && method !== "HEAD" && !isKMAdminSameOriginRequest(ctx.req)) {
        throw new TRPCError2({ code: "FORBIDDEN", message: "\uC694\uCCAD \uCD9C\uCC98\uB97C \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
      }
      return next({ ctx: { ...ctx, user: adminUser } });
    }
    const user = ctx.user;
    if (!user) throw new TRPCError2({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
    if (user.role !== "admin") throw new TRPCError2({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    return next({ ctx: { ...ctx, user } });
  })
);
function isSameOriginBrowserRequest(req) {
  const origin = req.get("origin")?.trim();
  const referer = req.get("referer")?.trim();
  if (req.get("sec-fetch-site") !== "same-origin") return false;
  if (!origin && !referer) return true;
  try {
    const forwardedHost = req.get("x-forwarded-host")?.split(",")[0]?.trim();
    const requestHost2 = req.get("host")?.split(",")[0]?.trim();
    const host = forwardedHost || requestHost2;
    const forwardedProto = req.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const protocol = (forwardedProto || req.protocol || "").replace(/:$/, "").toLowerCase();
    if (!host || protocol !== "http" && protocol !== "https") return false;
    const effectiveOrigin = new URL(`${protocol}://${host}`).origin;
    const acceptedOrigins = /* @__PURE__ */ new Set([effectiveOrigin]);
    const requestProtocol = (req.protocol || "").replace(/:$/, "").toLowerCase();
    const isLoopbackRequestHost = Boolean(requestHost2 && /^(?:127\.0\.0\.1|localhost)(?::\d+)?$/i.test(requestHost2));
    const isTrustedManusPreviewHost = Boolean(forwardedHost && [
      ".manuspre.computer",
      ".manus.computer",
      ".manus-asia.computer",
      ".manuscomputer.ai",
      ".manusvm.computer"
    ].some((suffix) => new URL(`https://${forwardedHost}`).hostname.toLowerCase().endsWith(suffix)));
    if (process.env.NODE_ENV === "development" && isLoopbackRequestHost && isTrustedManusPreviewHost && forwardedProto?.toLowerCase() === "https" && (requestProtocol === "http" || requestProtocol === "https")) {
      acceptedOrigins.add(new URL(`${requestProtocol}://${requestHost2}`).origin);
    }
    if (origin && !acceptedOrigins.has(new URL(origin).origin)) return false;
    if (referer && !acceptedOrigins.has(new URL(referer).origin)) return false;
    return true;
  } catch {
    return false;
  }
}
var adminOrPreviewProcedure = publicProcedure.use(
  t.middleware(async ({ ctx, next }) => {
    const sameOriginBrowserRequest = isSameOriginBrowserRequest(ctx.req);
    const authorized = process.env.NODE_ENV === "development" ? sameOriginBrowserRequest : ctx.user?.role === "admin" && sameOriginBrowserRequest;
    if (authorized) {
      return next({ ctx: { ...ctx, user: ctx.user } });
    }
    throw new TRPCError2({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
  })
);

// merchant/server/admin-staging-guard.ts
import { TRPCError as TRPCError4 } from "@trpc/server";

// merchant/server/business/withdrawal-request-policy.ts
import { TRPCError as TRPCError3 } from "@trpc/server";
import { z } from "zod";
var privateText = (label, max) => z.string().trim().min(1).max(max, `${label}\uC744(\uB97C) \uD655\uC778\uD574 \uC8FC\uC138\uC694.`);
var createWithdrawalRequestInputSchema = z.object({
  accountPublicId: z.string().uuid(),
  storePublicId: z.string().uuid().optional(),
  idempotencyKey: z.string().uuid(),
  amountKrw: z.number().int().safe().min(1e3).max(999999999),
  memo: privateText("\uC2E0\uCCAD \uBA54\uBAA8", 500)
});
var listWithdrawalRequestsInputSchema = z.object({
  accountPublicId: z.string().uuid(),
  storePublicId: z.string().uuid().optional(),
  limit: z.number().int().min(1).max(100).default(20)
});
var decideWithdrawalRequestInputSchema = z.object({
  publicId: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  decisionNote: z.string().trim().max(500).optional()
}).superRefine((input, context) => {
  if (input.decision === "rejected" && !input.decisionNote?.trim()) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["decisionNote"], message: "\uBC18\uB824 \uC0AC\uC720\uB97C \uC785\uB825\uD574 \uC8FC\uC138\uC694." });
  }
});
function assertNoRawPayoutData(text6, sensitiveValues = []) {
  const normalized = text6.replace(/\s+/g, "").toLocaleLowerCase();
  const containsKnownValue = sensitiveValues.some((value) => {
    const candidate = value?.replace(/\s+/g, "").toLocaleLowerCase();
    return Boolean(candidate && candidate.length >= 2 && normalized.includes(candidate));
  });
  if (containsKnownValue || /\d{8,20}/.test(text6.replace(/[\s-]/g, ""))) {
    throw new TRPCError3({ code: "BAD_REQUEST", message: "\uACC4\uC88C\uBC88\uD638\uB098 \uC608\uAE08\uC8FC \uC2E4\uBA85\uC740 \uBA54\uBAA8\uC5D0 \uC785\uB825\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
  }
}
function assertWithdrawalTransition(current, next) {
  if (current !== "pending") {
    throw new TRPCError3({ code: "CONFLICT", message: "\uC774\uBBF8 \uCC98\uB9AC\uB41C \uCD9C\uAE08 \uC2E0\uCCAD\uC785\uB2C8\uB2E4." });
  }
  if (next !== "approved" && next !== "rejected") {
    throw new TRPCError3({ code: "CONFLICT", message: "\uD5C8\uC6A9\uB418\uC9C0 \uC54A\uC740 \uCD9C\uAE08 \uC2E0\uCCAD \uC0C1\uD0DC\uC785\uB2C8\uB2E4." });
  }
}
function toAdminWithdrawalRequestView(source) {
  return {
    kind: "withdrawal",
    publicId: source.publicId,
    createdAt: source.createdAt,
    amountKrw: source.amountKrw,
    status: source.status,
    businessName: source.businessName,
    storeName: source.storeName,
    province: source.province,
    district: source.district,
    dong: source.dong,
    bankName: source.bankName,
    accountNumberLastFour: source.accountNumberLastFour,
    accountHolderMasked: source.accountHolderMasked,
    payoutMethodStatus: source.payoutMethodStatus,
    memo: source.memo,
    reviewedAt: source.reviewedAt,
    decisionNote: source.decisionNote
  };
}

// merchant/server/admin-staging-guard.ts
function requestHost(ctx) {
  const read = (name) => {
    return ctx.req.get?.(name) ?? ctx.req.headers?.[name.toLowerCase()] ?? ctx.req.headers?.[name];
  };
  return resolveTrustedStagingRequestHost(read("host"), read("x-forwarded-host"));
}
async function requireStagingAdminMonitoring(ctx) {
  const host = requestHost(ctx);
  if (process.env.NODE_ENV !== "staging" || !isStagingAdminCouponMonitoringDatabaseTarget() || stagingAudienceForHost(host) !== "admin" || !await isStagingRuntimeReadyForHost(host)) {
    throw new TRPCError4({ code: "NOT_FOUND", message: "Not Found" });
  }
  return host;
}

// merchant/server/business/access.ts
import { and as and2, eq as eq5 } from "drizzle-orm";
import { TRPCError as TRPCError5 } from "@trpc/server";

// merchant/server/db.ts
import { eq as eq4 } from "drizzle-orm";
import { drizzle as drizzle2 } from "drizzle-orm/mysql2";
var _db2 = null;
async function getDb2() {
  if (!_db2 && process.env.DATABASE_URL) {
    try {
      _db2 = drizzle2(applyStagingDatabasePoolLimit(process.env.DATABASE_URL));
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db2 = null;
    }
  }
  return _db2;
}

// merchant/server/business/permissions.ts
function storeRoleAllows(role, action) {
  if (action === "read") return true;
  if (action === "write") return role === "manager" || role === "operator";
  return role === "manager";
}

// merchant/server/business/access.ts
async function requireDatabase() {
  const db = await getDb2();
  if (!db) throw new TRPCError5({ code: "SERVICE_UNAVAILABLE", message: "\uB370\uC774\uD130\uBCA0\uC774\uC2A4 \uC5F0\uACB0\uC744 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
  return db;
}
async function requireStoreAccess(userId, storePublicId, action = "read") {
  const db = await requireDatabase();
  const [store] = await db.select().from(stores).where(eq5(stores.publicId, storePublicId)).limit(1);
  if (!store) throw new TRPCError5({ code: "NOT_FOUND", message: "\uB9E4\uC7A5\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
  const [account] = await db.select().from(businessAccounts).where(eq5(businessAccounts.id, store.accountId)).limit(1);
  if (!account) throw new TRPCError5({ code: "NOT_FOUND", message: "\uC0AC\uC5C5\uC790 \uACC4\uC815\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
  const [accountMember] = await db.select().from(businessAccountMembers).where(and2(
    eq5(businessAccountMembers.accountId, account.id),
    eq5(businessAccountMembers.userId, userId)
  )).limit(1);
  const [storeMember] = await db.select().from(storeMembers).where(and2(
    eq5(storeMembers.storeId, store.id),
    eq5(storeMembers.userId, userId)
  )).limit(1);
  const isAccountAdmin = accountMember?.role === "owner" || accountMember?.role === "admin";
  if (!isAccountAdmin && !storeMember) {
    throw new TRPCError5({ code: "FORBIDDEN", message: "\uC774 \uB9E4\uC7A5\uC5D0 \uC811\uADFC\uD560 \uAD8C\uD55C\uC774 \uC5C6\uC2B5\uB2C8\uB2E4." });
  }
  const accountRole = accountMember?.role ?? "viewer";
  const storeRole = storeMember?.role ?? null;
  const canManageStore = isAccountAdmin || storeRole !== null && storeRoleAllows(storeRole, "manage");
  const canWriteStore = isAccountAdmin || storeRole !== null && storeRoleAllows(storeRole, "write");
  if (action === "manage" && !canManageStore) {
    throw new TRPCError5({ code: "FORBIDDEN", message: "\uB9E4\uC7A5 \uAD00\uB9AC\uC790 \uAD8C\uD55C\uC774 \uD544\uC694\uD569\uB2C8\uB2E4." });
  }
  if (action === "write" && !canWriteStore) {
    throw new TRPCError5({ code: "FORBIDDEN", message: "\uB9E4\uC7A5 \uBCC0\uACBD \uAD8C\uD55C\uC774 \uC5C6\uC2B5\uB2C8\uB2E4." });
  }
  return {
    db,
    storeId: store.id,
    storePublicId: store.publicId,
    accountId: account.id,
    accountPublicId: account.publicId,
    accountRole,
    storeRole,
    canManageStore,
    canWriteStore,
    verificationStatus: account.verificationStatus
  };
}
async function requireCouponStoreAccess(userId, storePublicId, action = "read", verifiedKmAdminBridge = false) {
  if (!verifiedKmAdminBridge) return requireStoreAccess(userId, storePublicId, action);
  const db = await requireDatabase();
  const [actor] = await db.select({ role: users2.role }).from(users2).where(eq5(users2.id, userId)).limit(1);
  if (actor?.role !== "admin") throw new TRPCError5({ code: "FORBIDDEN", message: "\uAD00\uB9AC\uC790 \uCFE0\uD3F0 \uAD8C\uD55C\uC774 \uC5C6\uC2B5\uB2C8\uB2E4." });
  const [scope] = await db.select({
    storeId: stores.id,
    storePublicId: stores.publicId,
    accountId: businessAccounts.id,
    accountPublicId: businessAccounts.publicId,
    verificationStatus: businessAccounts.verificationStatus
  }).from(stores).innerJoin(businessAccounts, eq5(stores.accountId, businessAccounts.id)).where(eq5(stores.publicId, storePublicId)).limit(1);
  if (!scope) throw new TRPCError5({ code: "NOT_FOUND", message: "\uB9E4\uC7A5\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
  return {
    db,
    ...scope,
    accountRole: "admin",
    storeRole: null,
    canManageStore: true,
    canWriteStore: true
  };
}

// merchant/server/business/audit.ts
async function writeAuditEvent(db, actorUserId, accountId, storeId, action, entityType, entityId, metadata) {
  await db.insert(businessAuditEvents).values({
    accountId,
    storeId,
    actorUserId,
    action,
    entityType,
    entityId,
    metadata: metadata ?? null
  });
}

// merchant/server/business/security.ts
import {
  createHmac as createHmac2,
  createCipheriv,
  createDecipheriv,
  createHash as createHash2,
  hkdfSync,
  randomBytes as randomBytes2,
  randomUUID,
  scrypt as scryptCallback,
  timingSafeEqual as timingSafeEqual2
} from "node:crypto";
import { promisify } from "node:util";

// shared/store-pin-policy.ts
var STORE_PIN_PATTERN = /^[A-Za-z0-9]{4}$/;
var STORE_PIN_FORMAT_MESSAGE = "\uB9E4\uC7A5 PIN\uC740 \uC601\uBB38\uC790\uC640 \uC22B\uC790\uB97C \uC11E\uAC70\uB098 \uD55C \uC885\uB958\uB9CC \uC0AC\uC6A9\uD574 \uC815\uD655\uD788 4\uC790\uB85C \uC785\uB825\uD574 \uC8FC\uC138\uC694.";
var STORE_PIN_REQUIRED_MESSAGE = "\uCFE0\uD3F0 \uBC1C\uD589 \uC804 \uC774 \uB9E4\uC7A5\uC758 PIN\uC744 \uC124\uC815\uD574 \uC8FC\uC138\uC694. \uC601\uBB38\uC790\uC640 \uC22B\uC790\uB294 \uC11E\uAC70\uB098 \uD55C \uC885\uB958\uB9CC \uC0AC\uC6A9\uD574 \uC815\uD655\uD788 4\uC790\uB85C \uB9CC\uB4E4 \uC218 \uC788\uC2B5\uB2C8\uB2E4.";
var STORE_PIN_RESET_REQUIRED_MESSAGE = "\uAE30\uC874 PIN \uD615\uC2DD\uC744 \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uCFE0\uD3F0 \uBC1C\uD589 \uC804\uC5D0 \uC601\uBB38\uC790\xB7\uC22B\uC790 4\uC790 PIN\uC73C\uB85C \uC7AC\uC124\uC815\uD574 \uC8FC\uC138\uC694.";
function isStorePinValid(pin) {
  return STORE_PIN_PATTERN.test(pin);
}
function normalizeStorePin(pin) {
  return pin.replace(/[a-z]/g, (letter) => letter.toUpperCase());
}

// merchant/server/business/security.ts
var scrypt2 = promisify(scryptCallback);
var PIN_LENGTH_BYTES = 32;
var FIELD_ENCRYPTION_VERSION = "v1";
var SCRYPT_N = 16384;
var SCRYPT_R = 8;
var SCRYPT_P = 1;
var SCRYPT_MAXMEM = 64 * 1024 * 1024;
function fieldEncryptionKey() {
  const master = process.env.TINKERBELL_DATA_ENCRYPTION_KEY || process.env.MANUS_JWT_SECRET;
  if (!master) throw new Error("Field encryption is unavailable: configure a stable server secret");
  return Buffer.from(
    hkdfSync(
      "sha256",
      Buffer.from(master, "utf8"),
      Buffer.from("tinkerbell-business-fields-v1", "utf8"),
      Buffer.from("PII encryption key", "utf8"),
      32
    )
  );
}
function decryptField(encoded) {
  if (!encoded) return null;
  const [version, ivText, tagText, ciphertextText, extra] = encoded.split(".");
  if (version !== FIELD_ENCRYPTION_VERSION || !ivText || !tagText || ciphertextText === void 0 || extra !== void 0) {
    throw new Error("Unsupported encrypted field format");
  }
  const iv = Buffer.from(ivText, "base64url");
  const tag = Buffer.from(tagText, "base64url");
  const ciphertext = Buffer.from(ciphertextText, "base64url");
  if (iv.length !== 12 || tag.length !== 16) throw new Error("Invalid encrypted field envelope");
  const decipher = createDecipheriv("aes-256-gcm", fieldEncryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}
var CURRENT_PIN_HASH_VERSION = "scrypt4a";
function isCurrentStorePinHash(storedHash) {
  return storedHash.startsWith(`${CURRENT_PIN_HASH_VERSION}$`);
}
async function hashPin(pin) {
  if (!isStorePinValid(pin)) throw new Error("PIN must contain exactly four ASCII letters or digits");
  const normalizedPin = normalizeStorePin(pin);
  const salt = randomBytes2(16);
  const digest = await scrypt2(normalizedPin, salt, PIN_LENGTH_BYTES, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: SCRYPT_MAXMEM
  });
  return `${CURRENT_PIN_HASH_VERSION}$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString("base64url")}$${digest.toString("base64url")}`;
}
async function verifyPin(pin, storedHash) {
  const [algorithm, nText, rText, pText, saltText, digestText, extra] = storedHash.split("$");
  const isCurrentFormat = algorithm === CURRENT_PIN_HASH_VERSION;
  const isLegacyNumericFormat = algorithm === "scrypt" && /^\d{4}$/.test(pin);
  if (!isCurrentFormat && !isLegacyNumericFormat || isCurrentFormat && !isStorePinValid(pin) || !nText || !rText || !pText || !saltText || !digestText || extra !== void 0) return false;
  const N = Number(nText);
  const r = Number(rText);
  const p = Number(pText);
  if (N !== SCRYPT_N || r !== SCRYPT_R || p !== SCRYPT_P) return false;
  const salt = Buffer.from(saltText, "base64url");
  const expected = Buffer.from(digestText, "base64url");
  if (salt.length !== 16 || expected.length !== PIN_LENGTH_BYTES) return false;
  const candidate = isCurrentFormat ? normalizeStorePin(pin) : pin;
  const actual = await scrypt2(candidate, salt, PIN_LENGTH_BYTES, { N, r, p, maxmem: SCRYPT_MAXMEM });
  return timingSafeEqual2(actual, expected);
}
function stableValue(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableValue).join(",")}]`;
  const record = value;
  return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableValue(record[key])}`).join(",")}}`;
}
function hashRequestPayload(value) {
  return createHash2("sha256").update(stableValue(value)).digest("hex");
}
function newPublicId() {
  return randomUUID();
}

// merchant/server/coupon-monitoring-policy.ts
var PROVIDER_AGE_BANDS = ["UNDER_14", "14_18", "19_29", "30_39", "40_49", "50_59", "60_PLUS"];
var ADULT_AGE_BANDS = ["19_29", "30_39", "40_49", "50_59", "60_PLUS"];
function isProviderVerifiedIdentity(identity) {
  return identity?.identitySource === "provider" && PROVIDER_AGE_BANDS.includes(identity.ageBand) && (identity.gender === "MALE" || identity.gender === "FEMALE" || identity.gender === "OTHER");
}
function isVerifiedAdultProviderIdentity(identity) {
  return isProviderVerifiedIdentity(identity) && ADULT_AGE_BANDS.includes(identity.ageBand);
}
function projectVerifiedOwnerDemographics(identity) {
  if (!isProviderVerifiedIdentity(identity)) return null;
  return { ageBand: identity.ageBand, gender: identity.gender };
}
function projectVerifiedAdultDemographics(identity) {
  if (!isVerifiedAdultProviderIdentity(identity)) return null;
  return { ageBand: identity.ageBand, gender: identity.gender };
}
function maskMerchantPhone(phone) {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return "\uC804\uD654\uBC88\uD638 \uBE44\uACF5\uAC1C";
  const prefixLength = digits.startsWith("02") ? 2 : 3;
  return `${digits.slice(0, prefixLength)}-****-${digits.slice(-4)}`;
}
function projectMerchantOwnerDisplay(identity, phone) {
  const demographics = projectVerifiedOwnerDemographics(identity);
  return {
    ownerAgeBand: demographics?.ageBand ?? null,
    ownerGender: demographics?.gender ?? null,
    ownerPhoneMasked: maskMerchantPhone(phone),
    contactAvailable: Boolean(phone)
  };
}
function projectCouponMonitoringActivityRow(row, owner) {
  const safeRow = Object.fromEntries(
    Object.entries(row).filter(([key]) => key !== "storePublicId")
  );
  return {
    ...safeRow,
    ownerAgeBand: owner?.ownerAgeBand ?? null,
    ownerGender: owner?.ownerGender ?? null,
    ownerPhoneMasked: owner?.ownerPhoneMasked ?? null
  };
}
function dedupeAdultVerificationRows(rows) {
  const seen = /* @__PURE__ */ new Set();
  const projected = [];
  for (const row of rows) {
    if (seen.has(row.userOpenId)) continue;
    const demographics = projectVerifiedAdultDemographics(row);
    if (!demographics) continue;
    seen.add(row.userOpenId);
    projected.push({
      eventType: "adult_verified",
      verifiedAt: row.verifiedAt,
      storeName: row.storeName,
      businessName: row.businessName,
      storePublicId: row.storePublicId,
      couponTitle: row.couponTitle,
      province: row.province,
      district: row.district,
      dong: row.dong
    });
  }
  return projected;
}

// server/mock/admin-phone-access.ts
function isSuperAdminPhoneViewer(user, allowlist = process.env.TINKERBELL_SUPER_ADMIN_OPEN_IDS ?? "") {
  if (!user || user.role !== "admin" || !user.openId.trim()) return false;
  const allowedOpenIds = new Set(allowlist.split(/[\s,]+/).map((value) => value.trim()).filter(Boolean));
  return allowedOpenIds.has(user.openId);
}

// merchant/server/admin-coupon-monitoring.ts
var adultAgeBands = ["19_29", "30_39", "40_49", "50_59", "60_PLUS"];
var regionFilter = z2.object({
  province: z2.string().trim().max(80).optional(),
  district: z2.string().trim().max(80).optional(),
  dong: z2.string().trim().max(100).optional()
}).superRefine((value, context) => {
  if (value.district && !value.province) context.addIssue({ code: z2.ZodIssueCode.custom, path: ["province"], message: "\uC2DC\xB7\uB3C4 \uC120\uD0DD\uC774 \uD544\uC694\uD569\uB2C8\uB2E4." });
  if (value.dong && !value.district) context.addIssue({ code: z2.ZodIssueCode.custom, path: ["district"], message: "\uC2DC\xB7\uAD70\xB7\uAD6C \uC120\uD0DD\uC774 \uD544\uC694\uD569\uB2C8\uB2E4." });
});
var merchantInput = regionFilter.safeExtend({ limit: z2.number().int().min(1).max(300).default(200) });
function regionConditions(input) {
  const conditions = [];
  if (input.province) conditions.push(eq6(stores.province, input.province));
  if (input.district) conditions.push(eq6(stores.district, input.district));
  if (input.dong) conditions.push(eq6(stores.dong, input.dong));
  return conditions;
}
function seoulDayStart(now = /* @__PURE__ */ new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(now);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day) throw new Error("Could not determine the Seoul calendar day");
  return /* @__PURE__ */ new Date(`${year}-${month}-${day}T00:00:00+09:00`);
}
function identityJoinCondition() {
  return and3(
    eq6(consumerPhoneIdentities2.userOpenId, users2.openId),
    eq6(consumerPhoneIdentities2.identitySource, "provider"),
    inArray(consumerPhoneIdentities2.ageBand, [...adultAgeBands])
  );
}
async function distinctAdultVerificationRows(db, input, since) {
  const rows = await db.select({
    userOpenId: consumerPhoneIdentities2.userOpenId,
    ageBand: consumerPhoneIdentities2.ageBand,
    gender: consumerPhoneIdentities2.gender,
    identitySource: consumerPhoneIdentities2.identitySource,
    verifiedAt: consumerPhoneIdentities2.verifiedAt,
    storeName: stores.name,
    businessName: businessAccounts.businessName,
    storePublicId: stores.publicId,
    couponTitle: coupons.title,
    province: stores.province,
    district: stores.district,
    dong: stores.dong
  }).from(consumerPhoneIdentities2).innerJoin(users2, eq6(consumerPhoneIdentities2.userOpenId, users2.openId)).innerJoin(couponClaims, eq6(couponClaims.consumerUserId, users2.id)).innerJoin(coupons, eq6(couponClaims.couponId, coupons.id)).innerJoin(stores, eq6(couponClaims.storeId, stores.id)).innerJoin(businessAccounts, eq6(stores.accountId, businessAccounts.id)).where(and3(
    eq6(consumerPhoneIdentities2.identitySource, "provider"),
    inArray(consumerPhoneIdentities2.ageBand, [...adultAgeBands]),
    gte(consumerPhoneIdentities2.verifiedAt, since),
    ...regionConditions(input)
  )).orderBy(desc(consumerPhoneIdentities2.verifiedAt), desc(couponClaims.createdAt)).limit(500);
  return dedupeAdultVerificationRows(rows);
}
async function countAdultVerifications(db, input, since) {
  const rows = await db.select({ total: countDistinct(consumerPhoneIdentities2.userOpenId) }).from(consumerPhoneIdentities2).innerJoin(users2, eq6(consumerPhoneIdentities2.userOpenId, users2.openId)).innerJoin(couponClaims, eq6(couponClaims.consumerUserId, users2.id)).innerJoin(stores, eq6(couponClaims.storeId, stores.id)).where(and3(
    eq6(consumerPhoneIdentities2.identitySource, "provider"),
    inArray(consumerPhoneIdentities2.ageBand, [...adultAgeBands]),
    gte(consumerPhoneIdentities2.verifiedAt, since),
    ...regionConditions(input)
  ));
  return numberFromCount(rows);
}
function numberFromCount(rows) {
  return Number(rows[0]?.total ?? 0);
}
async function ownerDisplayByStorePublicIds(db, storePublicIds) {
  if (storePublicIds.length === 0) return /* @__PURE__ */ new Map();
  const storeRows = await db.select({
    storePublicId: stores.publicId,
    accountId: businessAccounts.id,
    ownerPhoneCiphertext: businessAccounts.phoneCiphertext
  }).from(stores).innerJoin(businessAccounts, eq6(stores.accountId, businessAccounts.id)).where(inArray(stores.publicId, storePublicIds));
  const accountIds = [...new Set(storeRows.map((row) => row.accountId))];
  const ownerRows = accountIds.length ? await db.select({
    accountId: businessAccountMembers.accountId,
    creatorUserId: businessAccounts.createdByUserId,
    memberUserId: users2.id,
    ageBand: consumerPhoneIdentities2.ageBand,
    gender: consumerPhoneIdentities2.gender,
    identitySource: consumerPhoneIdentities2.identitySource
  }).from(businessAccountMembers).innerJoin(businessAccounts, eq6(businessAccountMembers.accountId, businessAccounts.id)).innerJoin(users2, eq6(businessAccountMembers.userId, users2.id)).leftJoin(consumerPhoneIdentities2, and3(
    eq6(consumerPhoneIdentities2.userOpenId, users2.openId),
    eq6(consumerPhoneIdentities2.identitySource, "provider")
  )).where(and3(inArray(businessAccountMembers.accountId, accountIds), eq6(businessAccountMembers.role, "owner"))).orderBy(asc(businessAccountMembers.createdAt), asc(businessAccountMembers.id)).limit(1e3) : [];
  const ownerByAccountId = /* @__PURE__ */ new Map();
  for (const row of ownerRows) {
    const current = ownerByAccountId.get(row.accountId);
    if (!current || row.memberUserId === row.creatorUserId) ownerByAccountId.set(row.accountId, row);
  }
  return new Map(storeRows.map((row) => [
    row.storePublicId,
    projectMerchantOwnerDisplay(ownerByAccountId.get(row.accountId), decryptField(row.ownerPhoneCiphertext))
  ]));
}
var adminCouponMonitoringRouter = router({
  regions: adminProcedure.query(async ({ ctx }) => {
    await requireStagingAdminMonitoring(ctx);
    const db = await requireDatabase();
    return db.selectDistinct({ province: stores.province, district: stores.district, dong: stores.dong }).from(stores).orderBy(asc(stores.province), asc(stores.district), asc(stores.dong)).limit(5e3);
  }),
  phoneAccess: adminProcedure.query(async ({ ctx }) => {
    await requireStagingAdminMonitoring(ctx);
    return { canRevealOwnerPhone: isSuperAdminPhoneViewer(ctx.user, process.env.TINKERBELL_SUPER_ADMIN_OPEN_IDS) };
  }),
  summary: adminProcedure.input(regionFilter).query(async ({ ctx, input }) => {
    await requireStagingAdminMonitoring(ctx);
    const db = await requireDatabase();
    const since = seoulDayStart();
    const conditions = regionConditions(input);
    const [published, claims, redemptions, adultVerifications] = await Promise.all([
      db.select({ total: count() }).from(coupons).innerJoin(stores, eq6(coupons.storeId, stores.id)).where(and3(isNotNull2(coupons.liveAt), gte(coupons.liveAt, since), ...conditions)),
      db.select({ total: count() }).from(couponClaims).innerJoin(stores, eq6(couponClaims.storeId, stores.id)).where(and3(gte(couponClaims.createdAt, since), ...conditions)),
      db.select({ total: count() }).from(couponRedemptions).innerJoin(stores, eq6(couponRedemptions.storeId, stores.id)).where(and3(gte(couponRedemptions.createdAt, since), ...conditions)),
      countAdultVerifications(db, input, since)
    ]);
    return {
      publishedToday: numberFromCount(published),
      claimsToday: numberFromCount(claims),
      redemptionsToday: numberFromCount(redemptions),
      adultVerificationsToday: adultVerifications,
      asOf: /* @__PURE__ */ new Date()
    };
  }),
  activity: adminProcedure.input(regionFilter).query(async ({ ctx, input }) => {
    await requireStagingAdminMonitoring(ctx);
    const db = await requireDatabase();
    const conditions = regionConditions(input);
    const [publishedRows, claimRows, redemptionRows, adultRows] = await Promise.all([
      db.select({
        storeName: stores.name,
        businessName: businessAccounts.businessName,
        storePublicId: stores.publicId,
        couponTitle: coupons.title,
        province: stores.province,
        district: stores.district,
        dong: stores.dong,
        occurredAt: coupons.liveAt,
        createdAt: coupons.createdAt
      }).from(coupons).innerJoin(stores, eq6(coupons.storeId, stores.id)).innerJoin(businessAccounts, eq6(stores.accountId, businessAccounts.id)).where(and3(isNotNull2(coupons.liveAt), ...conditions)).orderBy(desc(coupons.liveAt)).limit(100),
      db.select({
        storeName: stores.name,
        businessName: businessAccounts.businessName,
        storePublicId: stores.publicId,
        couponTitle: coupons.title,
        province: stores.province,
        district: stores.district,
        dong: stores.dong,
        occurredAt: couponClaims.createdAt,
        claimStatus: couponClaims.status,
        ageBand: consumerPhoneIdentities2.ageBand,
        gender: consumerPhoneIdentities2.gender,
        identitySource: consumerPhoneIdentities2.identitySource
      }).from(couponClaims).innerJoin(coupons, eq6(couponClaims.couponId, coupons.id)).innerJoin(stores, eq6(couponClaims.storeId, stores.id)).innerJoin(businessAccounts, eq6(stores.accountId, businessAccounts.id)).leftJoin(users2, eq6(couponClaims.consumerUserId, users2.id)).leftJoin(consumerPhoneIdentities2, identityJoinCondition()).where(and3(...conditions)).orderBy(desc(couponClaims.createdAt)).limit(100),
      db.select({
        storeName: stores.name,
        businessName: businessAccounts.businessName,
        storePublicId: stores.publicId,
        couponTitle: coupons.title,
        province: stores.province,
        district: stores.district,
        dong: stores.dong,
        occurredAt: couponRedemptions.createdAt,
        claimStatus: couponClaims.status,
        ageBand: consumerPhoneIdentities2.ageBand,
        gender: consumerPhoneIdentities2.gender,
        identitySource: consumerPhoneIdentities2.identitySource
      }).from(couponRedemptions).innerJoin(couponClaims, eq6(couponRedemptions.claimId, couponClaims.id)).innerJoin(coupons, eq6(couponRedemptions.couponId, coupons.id)).innerJoin(stores, eq6(couponRedemptions.storeId, stores.id)).innerJoin(businessAccounts, eq6(stores.accountId, businessAccounts.id)).innerJoin(users2, eq6(couponClaims.consumerUserId, users2.id)).leftJoin(consumerPhoneIdentities2, identityJoinCondition()).where(and3(...conditions)).orderBy(desc(couponRedemptions.createdAt)).limit(100),
      distinctAdultVerificationRows(db, input, seoulDayStart())
    ]);
    const events = [
      ...publishedRows.map((row) => ({
        eventType: "coupon_published",
        storeName: row.storeName,
        businessName: row.businessName,
        storePublicId: row.storePublicId,
        couponTitle: row.couponTitle,
        province: row.province,
        district: row.district,
        dong: row.dong,
        occurredAt: row.occurredAt ?? row.createdAt,
        claimStatus: null,
        adultVerified: false
      })),
      ...claimRows.map((row) => ({
        eventType: "claim",
        storeName: row.storeName,
        businessName: row.businessName,
        storePublicId: row.storePublicId,
        couponTitle: row.couponTitle,
        province: row.province,
        district: row.district,
        dong: row.dong,
        occurredAt: row.occurredAt,
        claimStatus: row.claimStatus,
        adultVerified: isVerifiedAdultProviderIdentity(row) && Boolean(row.identitySource === "provider")
      })),
      ...redemptionRows.map((row) => ({
        eventType: "redeem",
        storeName: row.storeName,
        businessName: row.businessName,
        storePublicId: row.storePublicId,
        couponTitle: row.couponTitle,
        province: row.province,
        district: row.district,
        dong: row.dong,
        occurredAt: row.occurredAt,
        claimStatus: row.claimStatus,
        adultVerified: isVerifiedAdultProviderIdentity(row) && Boolean(row.identitySource === "provider")
      })),
      ...adultRows.map((row) => ({
        eventType: "adult_verified",
        storeName: row.storeName,
        businessName: row.businessName,
        storePublicId: row.storePublicId,
        couponTitle: row.couponTitle,
        province: row.province,
        district: row.district,
        dong: row.dong,
        occurredAt: row.verifiedAt,
        claimStatus: null,
        adultVerified: true
      }))
    ].sort((left, right) => right.occurredAt.getTime() - left.occurredAt.getTime()).slice(0, 200);
    const ownerDisplays = await ownerDisplayByStorePublicIds(db, [...new Set(events.map((event) => event.storePublicId))]);
    const enrichedEvents = events.map((event) => projectCouponMonitoringActivityRow(event, ownerDisplays.get(event.storePublicId)));
    return { events: enrichedEvents, asOf: /* @__PURE__ */ new Date() };
  }),
  merchants: adminProcedure.input(merchantInput).query(async ({ ctx, input }) => {
    await requireStagingAdminMonitoring(ctx);
    const db = await requireDatabase();
    const conditions = regionConditions(input);
    const storeRows = await db.select({
      storePublicId: stores.publicId,
      storeName: stores.name,
      businessName: businessAccounts.businessName,
      accountId: businessAccounts.id,
      accountPublicId: businessAccounts.publicId,
      accountCreatorUserId: businessAccounts.createdByUserId,
      ownerPhoneCiphertext: businessAccounts.phoneCiphertext,
      province: stores.province,
      district: stores.district,
      dong: stores.dong
    }).from(stores).innerJoin(businessAccounts, eq6(stores.accountId, businessAccounts.id)).where(conditions.length ? and3(...conditions) : void 0).orderBy(asc(stores.name), asc(stores.publicId)).limit(input.limit);
    const accountIds = [...new Set(storeRows.map((row) => row.accountId))];
    const ownerRows = accountIds.length ? await db.select({
      accountId: businessAccountMembers.accountId,
      creatorUserId: businessAccounts.createdByUserId,
      memberUserId: users2.id,
      ageBand: consumerPhoneIdentities2.ageBand,
      gender: consumerPhoneIdentities2.gender,
      identitySource: consumerPhoneIdentities2.identitySource
    }).from(businessAccountMembers).innerJoin(businessAccounts, eq6(businessAccountMembers.accountId, businessAccounts.id)).innerJoin(users2, eq6(businessAccountMembers.userId, users2.id)).leftJoin(consumerPhoneIdentities2, and3(
      eq6(consumerPhoneIdentities2.userOpenId, users2.openId),
      eq6(consumerPhoneIdentities2.identitySource, "provider")
    )).where(and3(inArray(businessAccountMembers.accountId, accountIds), eq6(businessAccountMembers.role, "owner"))).orderBy(asc(businessAccountMembers.createdAt), asc(businessAccountMembers.id)).limit(1e3) : [];
    const ownerByAccountId = /* @__PURE__ */ new Map();
    for (const row of ownerRows) {
      const current = ownerByAccountId.get(row.accountId);
      if (!current || row.memberUserId === row.creatorUserId) ownerByAccountId.set(row.accountId, row);
    }
    return storeRows.map((row) => {
      const owner = ownerByAccountId.get(row.accountId);
      const demographics = projectOwnerIdentity(owner);
      const phone = decryptField(row.ownerPhoneCiphertext);
      return {
        storePublicId: row.storePublicId,
        storeName: row.storeName,
        businessName: row.businessName,
        province: row.province,
        district: row.district,
        dong: row.dong,
        ownerAgeBand: demographics?.ageBand ?? null,
        ownerGender: demographics?.gender ?? null,
        ownerPhoneMasked: maskMerchantPhone(phone),
        contactAvailable: Boolean(phone)
      };
    });
  }),
  revealOwnerPhone: adminProcedure.input(z2.object({ storePublicId: z2.string().uuid() })).mutation(async ({ ctx, input }) => {
    await requireStagingAdminMonitoring(ctx);
    if (!isSuperAdminPhoneViewer(ctx.user, process.env.TINKERBELL_SUPER_ADMIN_OPEN_IDS)) {
      throw new TRPCError6({ code: "FORBIDDEN", message: "\uCD5C\uACE0\uAD00\uB9AC\uC790 \uC5F0\uB77D\uCC98 \uBCF4\uAE30 \uAD8C\uD55C\uC774 \uC5C6\uC2B5\uB2C8\uB2E4." });
    }
    const db = await requireDatabase();
    const [row] = await db.select({
      storeId: stores.id,
      storePublicId: stores.publicId,
      storeName: stores.name,
      accountId: businessAccounts.id,
      accountPublicId: businessAccounts.publicId,
      phoneCiphertext: businessAccounts.phoneCiphertext
    }).from(stores).innerJoin(businessAccounts, eq6(stores.accountId, businessAccounts.id)).where(eq6(stores.publicId, input.storePublicId)).limit(1);
    if (!row) throw new TRPCError6({ code: "NOT_FOUND", message: "\uAC00\uB9F9\uC810\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
    const phone = decryptField(row.phoneCiphertext);
    if (!phone) throw new TRPCError6({ code: "NOT_FOUND", message: "\uC6D0\uBB38 \uC5F0\uB77D\uCC98\uAC00 \uB4F1\uB85D\uB418\uC5B4 \uC788\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." });
    await writeAuditEvent(
      db,
      ctx.user.id,
      row.accountId,
      row.storeId,
      "admin.coupon_monitoring.owner_phone_viewed",
      "business_account",
      row.accountPublicId,
      { storePublicId: row.storePublicId, field: "owner_phone" }
    );
    return { storePublicId: row.storePublicId, phone };
  })
});
function projectOwnerIdentity(identity) {
  return projectVerifiedOwnerDemographics(identity);
}

// merchant/server/admin-tax-settlement.ts
import { and as and4, asc as asc2, eq as eq7, gte as gte2, isNotNull as isNotNull3, lt } from "drizzle-orm";
import { z as z3 } from "zod";

// merchant/server/admin-tax-settlement-model.ts
function seoulKeyFor(period, date3) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date3);
  const part = (type) => parts.find((value) => value.type === type)?.value;
  const year = part("year");
  const month = part("month");
  const day = part("day");
  if (!year || !month || !day) throw new Error("KST \uAE30\uC900 \uAE30\uAC04\uC744 \uACC4\uC0B0\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
  if (period === "year") return year;
  if (period === "month") return `${year}-${month}`;
  return `${year}-${month}-${day}`;
}
function parsePeriodKey(period, key) {
  const pattern = period === "day" ? /^(\d{4})-(\d{2})-(\d{2})$/ : period === "month" ? /^(\d{4})-(\d{2})$/ : /^(\d{4})$/;
  const match = pattern.exec(key);
  if (!match) throw new Error(`\uC798\uBABB\uB41C ${period} \uAE30\uAC04 \uD0A4\uC785\uB2C8\uB2E4.`);
  const year = Number(match[1]);
  const month = match[2] ? Number(match[2]) : 1;
  const day = match[3] ? Number(match[3]) : 1;
  if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1) {
    throw new Error(`\uC798\uBABB\uB41C ${period} \uAE30\uAC04 \uD0A4\uC785\uB2C8\uB2E4.`);
  }
  const date3 = new Date(Date.UTC(year, month - 1, day));
  if (date3.getUTCFullYear() !== year || date3.getUTCMonth() !== month - 1 || date3.getUTCDate() !== day) {
    throw new Error(`\uC798\uBABB\uB41C ${period} \uAE30\uAC04 \uD0A4\uC785\uB2C8\uB2E4.`);
  }
  return { year, month, day };
}
function getSeoulPeriodWindow(period, selectedKey, now = /* @__PURE__ */ new Date()) {
  const key = selectedKey ?? seoulKeyFor(period, now);
  const { year, month, day } = parsePeriodKey(period, key);
  const startText = period === "year" ? `${key}-01-01T00:00:00+09:00` : period === "month" ? `${key}-01T00:00:00+09:00` : `${key}T00:00:00+09:00`;
  const start = new Date(startText);
  const end = period === "day" ? new Date(Date.UTC(year, month - 1, day + 1) - 9 * 60 * 60 * 1e3) : period === "month" ? new Date(Date.UTC(year, month, 1) - 9 * 60 * 60 * 1e3) : new Date(Date.UTC(year + 1, 0, 1) - 9 * 60 * 60 * 1e3);
  return { period, key, start, end };
}
function maskRepresentativeName(name) {
  const normalized = name?.trim().replace(/\s+/g, "");
  if (!normalized) return null;
  const chars = Array.from(normalized);
  if (chars.length === 1) return "*";
  if (chars.length === 2) return `${chars[0]}*`;
  return `${chars[0]}${"*".repeat(chars.length - 2)}${chars[chars.length - 1]}`;
}
function safeKrwInteger(value) {
  if (typeof value === "number") return Number.isSafeInteger(value) && value >= 0 ? value : null;
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
}
function safeAdd(left, right) {
  if (left === null || right === null) return null;
  const sum = left + right;
  return Number.isSafeInteger(sum) ? sum : null;
}
function aggregateSourceAmounts(rows, capped) {
  const accumulators = /* @__PURE__ */ new Map();
  let totalAmount = 0;
  let totalCount = 0;
  let invalidAmount = false;
  for (const row of rows) {
    const current = accumulators.get(row.storePublicId) ?? { amount: 0, count: 0 };
    const amount = safeKrwInteger(row.amount);
    if (amount === null) {
      current.amount = null;
      invalidAmount = true;
    } else {
      current.amount = safeAdd(current.amount, amount);
      if (current.amount === null) invalidAmount = true;
    }
    current.count = current.count === null ? null : safeAdd(current.count, 1);
    totalAmount = safeAdd(totalAmount, amount);
    totalCount = safeAdd(totalCount, 1);
    if (totalAmount === null || totalCount === null) invalidAmount = true;
    accumulators.set(row.storePublicId, current);
  }
  const byStore = /* @__PURE__ */ new Map();
  for (const [storePublicId, aggregate] of accumulators) {
    byStore.set(storePublicId, {
      amountKrw: capped ? null : aggregate.amount,
      count: capped ? null : aggregate.count
    });
  }
  return {
    byStore,
    total: {
      amountKrw: capped || invalidAmount ? null : totalAmount,
      count: capped ? null : totalCount
    },
    partial: capped
  };
}
var TAX_SETTLEMENT_UNAVAILABLE_MEASURES = {
  grossSalesKrw: {
    status: "unavailable",
    value: null,
    reason: "\uC2E4\uACB0\uC81C \uB9E4\uCD9C \uC6D0\uC7A5\uC774 \uC5C6\uC5B4 \uC0B0\uCD9C\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4."
  },
  platformFeeRevenueKrw: {
    status: "unavailable",
    value: null,
    reason: "\uB9E4\uCD9C \uAE30\uBC18 \uD50C\uB7AB\uD3FC \uC218\uC218\uB8CC \uC6D0\uC7A5\uC774 \uC5C6\uC5B4 \uC0B0\uCD9C\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4."
  },
  vatKrw: {
    status: "unavailable",
    value: null,
    reason: "\uBD80\uAC00\uC138 \uACFC\uC138\uD45C\uC900 \uBC0F \uC138\uC561 \uADFC\uAC70\uAC00 \uC5C6\uC5B4 \uC0B0\uCD9C\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4."
  },
  expectedMerchantSettlementKrw: {
    status: "unavailable",
    value: null,
    reason: "\uAC00\uB9F9\uC810 \uC6D4 \uC9C0\uAE09\uC608\uC815\uC561 \uB610\uB294 \uC815\uC0B0 \uC2E4\uD589 \uC6D0\uC7A5\uC774 \uC5C6\uC5B4 \uC0B0\uCD9C\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4."
  },
  taxInvoiceStatus: {
    status: "unknown",
    value: null,
    reason: "\uC138\uAE08\uACC4\uC0B0\uC11C \uBC1C\uD589 \uC6D0\uC7A5 \uBC0F provider \uC0C1\uD0DC\uAC00 \uC5C6\uC5B4 \uBC1C\uD589 \uC5EC\uBD80\uB97C \uD310\uB2E8\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4."
  },
  taxEvidenceStatus: {
    status: "unavailable",
    value: null,
    reason: "\uC138\uBB34 \uC99D\uBE59 \uC6D0\uCC9C\uC774 \uC5C6\uC5B4 \uC0C1\uD0DC\uB97C \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4."
  }
};

// merchant/server/admin-tax-settlement.ts
var SOURCE_ROW_CAP = 2e3;
var inputSchema = z3.object({
  period: z3.enum(["day", "month", "year"]).default("month"),
  periodKey: z3.string().trim().max(10).optional(),
  province: z3.string().trim().max(80).optional(),
  district: z3.string().trim().max(80).optional(),
  dong: z3.string().trim().max(100).optional(),
  search: z3.string().trim().max(120).optional()
}).superRefine((value, context) => {
  if (value.district && !value.province) {
    context.addIssue({ code: z3.ZodIssueCode.custom, path: ["province"], message: "\uC2DC\xB7\uB3C4 \uC120\uD0DD\uC774 \uD544\uC694\uD569\uB2C8\uB2E4." });
  }
  if (value.dong && !value.district) {
    context.addIssue({ code: z3.ZodIssueCode.custom, path: ["district"], message: "\uC2DC\xB7\uAD70\xB7\uAD6C \uC120\uD0DD\uC774 \uD544\uC694\uD569\uB2C8\uB2E4." });
  }
  if (value.periodKey) {
    try {
      getSeoulPeriodWindow(value.period, value.periodKey);
    } catch {
      context.addIssue({ code: z3.ZodIssueCode.custom, path: ["periodKey"], message: "\uAE30\uAC04 \uD615\uC2DD\uC5D0 \uB9DE\uB294 \uC720\uD6A8\uD55C \uAE30\uAC04 \uD0A4\uB97C \uC785\uB825\uD558\uC138\uC694." });
    }
  }
});
function regionConditions2(input) {
  const conditions = [];
  if (input.province) conditions.push(eq7(stores.province, input.province));
  if (input.district) conditions.push(eq7(stores.district, input.district));
  if (input.dong) conditions.push(eq7(stores.dong, input.dong));
  return conditions;
}
function matchesSearch(row, search) {
  const needle = search.trim().toLocaleLowerCase("ko-KR");
  if (!needle) return true;
  return [
    row.businessName,
    row.storeName,
    row.province,
    row.district,
    row.dong,
    row.representativeNameMasked ?? "",
    row.representativePhoneMasked ?? ""
  ].some((value) => value.toLocaleLowerCase("ko-KR").includes(needle));
}
function sourceRowsNotBeyondCap(rows) {
  return rows.slice(0, SOURCE_ROW_CAP);
}
function sumStoreSourceAmounts(rows, sourceByStore) {
  let amountKrw = 0;
  let count5 = 0;
  for (const row of rows) {
    const source = sourceByStore.get(row.storePublicId);
    if (!source) continue;
    if (source.amountKrw === null) amountKrw = null;
    else if (amountKrw !== null) {
      const next = amountKrw + source.amountKrw;
      amountKrw = Number.isSafeInteger(next) ? next : null;
    }
    if (source.count === null) count5 = null;
    else if (count5 !== null) {
      const next = count5 + source.count;
      count5 = Number.isSafeInteger(next) ? next : null;
    }
  }
  return { amountKrw, count: count5 };
}
var adminTaxSettlementRouter = router({
  report: adminProcedure.input(inputSchema).query(async ({ ctx, input }) => {
    await requireStagingAdminMonitoring(ctx);
    const db = await requireDatabase();
    const period = input.period;
    const window = getSeoulPeriodWindow(period, input.periodKey);
    const regions = regionConditions2(input);
    const [topupSource, couponSettlementSource] = await Promise.all([
      db.select({
        storePublicId: stores.publicId,
        storeName: stores.name,
        businessName: businessAccounts.businessName,
        province: stores.province,
        district: stores.district,
        dong: stores.dong,
        representativeNameCiphertext: businessAccounts.representativeNameCiphertext,
        amount: businessPaymentTransactions.amount
      }).from(businessPaymentTransactions).innerJoin(stores, eq7(businessPaymentTransactions.storeId, stores.id)).innerJoin(businessAccounts, eq7(stores.accountId, businessAccounts.id)).where(and4(
        eq7(businessPaymentTransactions.transactionType, "wallet_topup"),
        eq7(businessPaymentTransactions.status, "succeeded"),
        isNotNull3(businessPaymentTransactions.providerTransactionId),
        isNotNull3(businessPaymentTransactions.confirmedAt),
        gte2(businessPaymentTransactions.confirmedAt, window.start),
        lt(businessPaymentTransactions.confirmedAt, window.end),
        ...regions
      )).orderBy(asc2(stores.publicId), asc2(businessPaymentTransactions.confirmedAt), asc2(businessPaymentTransactions.id)).limit(SOURCE_ROW_CAP + 1),
      db.select({
        storePublicId: stores.publicId,
        storeName: stores.name,
        businessName: businessAccounts.businessName,
        province: stores.province,
        district: stores.district,
        dong: stores.dong,
        representativeNameCiphertext: businessAccounts.representativeNameCiphertext,
        amount: businessCouponWalletLedger.amount
      }).from(businessCouponWalletLedger).innerJoin(stores, eq7(businessCouponWalletLedger.storeId, stores.id)).innerJoin(businessAccounts, eq7(stores.accountId, businessAccounts.id)).where(and4(
        eq7(businessCouponWalletLedger.entryType, "settlement"),
        gte2(businessCouponWalletLedger.createdAt, window.start),
        lt(businessCouponWalletLedger.createdAt, window.end),
        ...regions
      )).orderBy(asc2(stores.publicId), asc2(businessCouponWalletLedger.createdAt), asc2(businessCouponWalletLedger.id)).limit(SOURCE_ROW_CAP + 1)
    ]);
    const topupCapped = topupSource.length > SOURCE_ROW_CAP;
    const couponSettlementCapped = couponSettlementSource.length > SOURCE_ROW_CAP;
    const partial = topupCapped || couponSettlementCapped;
    const topupRows = sourceRowsNotBeyondCap(topupSource);
    const couponSettlementRows = sourceRowsNotBeyondCap(couponSettlementSource);
    const topups = aggregateSourceAmounts(topupRows, topupCapped);
    const couponSettlements = aggregateSourceAmounts(couponSettlementRows, couponSettlementCapped);
    const storeByPublicId = /* @__PURE__ */ new Map();
    for (const row of [...topupRows, ...couponSettlementRows]) {
      if (!storeByPublicId.has(row.storePublicId)) storeByPublicId.set(row.storePublicId, row);
    }
    const storeRows = [...storeByPublicId.values()].sort((left, right) => left.storeName.localeCompare(right.storeName, "ko-KR") || left.storePublicId.localeCompare(right.storePublicId));
    const ownerDisplays = await ownerDisplayByStorePublicIds(db, storeRows.map((row) => row.storePublicId));
    const projectedRows = storeRows.map((row) => {
      const ownerDisplay = ownerDisplays.get(row.storePublicId);
      const topup = topups.byStore.get(row.storePublicId) ?? (topupCapped ? { amountKrw: null, count: null } : { amountKrw: 0, count: 0 });
      const couponSettlement = couponSettlements.byStore.get(row.storePublicId) ?? (couponSettlementCapped ? { amountKrw: null, count: null } : { amountKrw: 0, count: 0 });
      return {
        storePublicId: row.storePublicId,
        businessName: row.businessName,
        storeName: row.storeName,
        province: row.province,
        district: row.district,
        dong: row.dong,
        representativeNameMasked: maskRepresentativeName(decryptField(row.representativeNameCiphertext)),
        representativePhoneMasked: ownerDisplay?.ownerPhoneMasked ?? null,
        walletTopupAmountKrw: topup.amountKrw,
        walletTopupCount: topup.count,
        couponWalletSettlementDeductionKrw: couponSettlement.amountKrw,
        couponWalletSettlementDeductionCount: couponSettlement.count,
        couponWalletSettlementCount: couponSettlement.count,
        grossSalesKrw: null,
        platformFeeRevenueKrw: null,
        vatKrw: null,
        expectedMerchantSettlementKrw: null,
        taxInvoiceStatus: "unknown",
        taxEvidenceStatus: "unavailable",
        unavailableMeasures: TAX_SETTLEMENT_UNAVAILABLE_MEASURES
      };
    }).filter((row) => matchesSearch(row, input.search ?? ""));
    const filteredTopups = sumStoreSourceAmounts(projectedRows, topups.byStore);
    const filteredCouponSettlements = sumStoreSourceAmounts(projectedRows, couponSettlements.byStore);
    const summary = partial ? {
      storeCount: null,
      walletTopupAmountKrw: null,
      walletTopupCount: null,
      couponWalletSettlementDeductionKrw: null,
      couponWalletSettlementDeductionCount: null,
      couponWalletSettlementCount: null,
      grossSalesKrw: null,
      platformFeeRevenueKrw: null,
      vatKrw: null,
      expectedMerchantSettlementKrw: null,
      unavailableMeasures: TAX_SETTLEMENT_UNAVAILABLE_MEASURES
    } : {
      storeCount: projectedRows.length,
      walletTopupAmountKrw: filteredTopups.amountKrw,
      walletTopupCount: filteredTopups.count,
      couponWalletSettlementDeductionKrw: filteredCouponSettlements.amountKrw,
      couponWalletSettlementDeductionCount: filteredCouponSettlements.count,
      couponWalletSettlementCount: filteredCouponSettlements.count,
      grossSalesKrw: null,
      platformFeeRevenueKrw: null,
      vatKrw: null,
      expectedMerchantSettlementKrw: null,
      unavailableMeasures: TAX_SETTLEMENT_UNAVAILABLE_MEASURES
    };
    return {
      period: { granularity: period, key: window.key, start: window.start, end: window.end },
      periodGranularity: period,
      periodKey: window.key,
      start: window.start,
      end: window.end,
      timezone: "Asia/Seoul",
      rows: projectedRows,
      rowCount: projectedRows.length,
      summary,
      partial,
      provenance: {
        walletTopup: "business_payment_transactions: transactionType=wallet_topup, status=succeeded, providerTransactionId IS NOT NULL, confirmedAt IS NOT NULL; period filtered by confirmedAt in [start,end). Staging merchant wallet top-ups only; not gross sales or merchant receivables.",
        couponWalletSettlementDeduction: "business_coupon_wallet_ledger: entryType=settlement; period filtered by createdAt in [start,end). Coupon wallet settlement deductions only; not cash sales, platform fee revenue, or merchant payable.",
        periods: "Both date axes use Asia/Seoul calendar boundaries; start inclusive and end exclusive."
      },
      unavailableMeasures: TAX_SETTLEMENT_UNAVAILABLE_MEASURES,
      coverage: {
        unavailableReason: "\uC2E4\uACB0\uC81C \uB9E4\uCD9C\xB7\uB9E4\uCD9C \uAE30\uBC18 \uC218\uC218\uB8CC\xB7\uBD80\uAC00\uC138\xB7\uAC00\uB9F9\uC810 \uC9C0\uAE09\uC608\uC815\uC561 \uBC0F \uC138\uAE08\uACC4\uC0B0\uC11C \uBC1C\uD589 \uC6D0\uC7A5\uC774 \uD655\uC778\uB418\uC9C0 \uC54A\uC544 \uD574\uB2F9 \uC0C1\uD0DC\uB97C \uC0B0\uCD9C\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4."
      },
      cap: {
        perSourceRows: SOURCE_ROW_CAP,
        sourceRowsCapped: { walletTopup: topupCapped, couponWalletSettlementDeduction: couponSettlementCapped }
      }
    };
  })
});

// merchant/server/admin-transaction-ledger.ts
import { and as and5, asc as asc3, desc as desc2, eq as eq8, gte as gte3, inArray as inArray2, isNotNull as isNotNull4, isNull, lte, or } from "drizzle-orm";
import { z as z4 } from "zod";

// merchant/server/admin-transaction-ledger-model.ts
function projectWalletMovementBalances(movements, currentBalances) {
  const movementsByStore = /* @__PURE__ */ new Map();
  for (const movement of movements) {
    const current = movementsByStore.get(movement.storePublicId) ?? [];
    current.push(movement);
    movementsByStore.set(movement.storePublicId, current);
  }
  const projections = /* @__PURE__ */ new Map();
  for (const [storePublicId, storeMovements] of movementsByStore) {
    const snapshot = currentBalances.get(storePublicId);
    if (!snapshot) {
      for (const movement of storeMovements) projections.set(movement.eventKey, null);
      continue;
    }
    let running = { ...snapshot };
    storeMovements.sort((left, right) => right.occurredAt.getTime() - left.occurredAt.getTime());
    for (let index6 = 0; index6 < storeMovements.length; ) {
      const timestamp6 = storeMovements[index6].occurredAt.getTime();
      let end = index6 + 1;
      while (end < storeMovements.length && storeMovements[end].occurredAt.getTime() === timestamp6) end += 1;
      const group = storeMovements.slice(index6, end);
      if (group.length === 1) {
        const movement = group[0];
        const after = { ...running };
        const before = {
          available: after.available - movement.availableDelta,
          locked: after.locked - movement.lockedDelta
        };
        projections.set(movement.eventKey, { before, after });
        running = before;
      } else {
        let availableDelta = 0;
        let lockedDelta = 0;
        for (const movement of group) {
          availableDelta += movement.availableDelta;
          lockedDelta += movement.lockedDelta;
          projections.set(movement.eventKey, null);
        }
        running = {
          available: running.available - availableDelta,
          locked: running.locked - lockedDelta
        };
      }
      index6 = end;
    }
  }
  return projections;
}

// merchant/server/admin-transaction-ledger.ts
var ledgerCategories = ["charge", "use", "refund", "fee"];
var ledgerInput = z4.object({
  province: z4.string().trim().max(80).optional(),
  district: z4.string().trim().max(80).optional(),
  dong: z4.string().trim().max(100).optional(),
  search: z4.string().trim().max(120).optional(),
  category: z4.enum(ledgerCategories).optional(),
  days: z4.union([z4.literal(30), z4.literal(90)]).default(30),
  limit: z4.number().int().min(1).max(200).default(100)
}).superRefine((value, context) => {
  if (value.district && !value.province) context.addIssue({ code: z4.ZodIssueCode.custom, path: ["province"], message: "\uC2DC\xB7\uB3C4 \uC120\uD0DD\uC774 \uD544\uC694\uD569\uB2C8\uB2E4." });
  if (value.dong && !value.district) context.addIssue({ code: z4.ZodIssueCode.custom, path: ["district"], message: "\uC2DC\xB7\uAD70\xB7\uAD6C \uC120\uD0DD\uC774 \uD544\uC694\uD569\uB2C8\uB2E4." });
});
var SOURCE_ROW_CAP2 = 5e3;
function regionConditions3(input) {
  const conditions = [];
  if (input.province) conditions.push(eq8(stores.province, input.province));
  if (input.district) conditions.push(eq8(stores.district, input.district));
  if (input.dong) conditions.push(eq8(stores.dong, input.dong));
  return conditions;
}
function matchesSearch2(row, search) {
  const needle = search.trim().toLocaleLowerCase("ko-KR");
  if (!needle) return true;
  return [
    row.businessName,
    row.storeName,
    row.province,
    row.district,
    row.dong,
    row.couponTitle ?? "",
    row.reference ?? "",
    row.eventLabel,
    row.status ?? "",
    row.provider ?? ""
  ].some((value) => value.toLocaleLowerCase("ko-KR").includes(needle));
}
function eventBase(row) {
  return {
    storePublicId: row.storePublicId,
    storeName: row.storeName,
    businessName: row.businessName,
    province: row.province,
    district: row.district,
    dong: row.dong,
    couponTitle: row.couponTitle ?? null
  };
}
var adminTransactionLedgerRouter = router({
  list: adminProcedure.input(ledgerInput).query(async ({ ctx, input }) => {
    await requireStagingAdminMonitoring(ctx);
    const db = await requireDatabase();
    const now = /* @__PURE__ */ new Date();
    const from = new Date(now.getTime() - input.days * 24 * 60 * 60 * 1e3);
    const regions = regionConditions3(input);
    const paymentOccurredInWindow = or(
      and5(isNotNull4(businessPaymentTransactions.confirmedAt), gte3(businessPaymentTransactions.confirmedAt, from), lte(businessPaymentTransactions.confirmedAt, now)),
      and5(isNull(businessPaymentTransactions.confirmedAt), gte3(businessPaymentTransactions.createdAt, from), lte(businessPaymentTransactions.createdAt, now))
    );
    const eventCap = SOURCE_ROW_CAP2 + 1;
    const [paymentSource, walletLedgerSource, claimSource, redemptionSource, publishedSource, walletSource] = await Promise.all([
      db.select({
        id: businessPaymentTransactions.id,
        orderId: businessPaymentTransactions.orderId,
        provider: businessPaymentTransactions.provider,
        transactionType: businessPaymentTransactions.transactionType,
        amount: businessPaymentTransactions.amount,
        status: businessPaymentTransactions.status,
        confirmedAt: businessPaymentTransactions.confirmedAt,
        createdAt: businessPaymentTransactions.createdAt,
        storePublicId: stores.publicId,
        storeName: stores.name,
        businessName: businessAccounts.businessName,
        province: stores.province,
        district: stores.district,
        dong: stores.dong
      }).from(businessPaymentTransactions).innerJoin(stores, eq8(businessPaymentTransactions.storeId, stores.id)).innerJoin(businessAccounts, eq8(stores.accountId, businessAccounts.id)).where(and5(inArray2(businessPaymentTransactions.transactionType, ["wallet_topup", "refund", "partner_payout"]), paymentOccurredInWindow, ...regions)).orderBy(desc2(businessPaymentTransactions.confirmedAt), desc2(businessPaymentTransactions.createdAt), desc2(businessPaymentTransactions.id)).limit(eventCap),
      db.select({
        id: businessCouponWalletLedger.id,
        publicId: businessCouponWalletLedger.publicId,
        entryType: businessCouponWalletLedger.entryType,
        amount: businessCouponWalletLedger.amount,
        availableDelta: businessCouponWalletLedger.availableDelta,
        lockedDelta: businessCouponWalletLedger.lockedDelta,
        createdAt: businessCouponWalletLedger.createdAt,
        couponPublicId: coupons.publicId,
        couponTitle: coupons.title,
        storePublicId: stores.publicId,
        storeName: stores.name,
        businessName: businessAccounts.businessName,
        province: stores.province,
        district: stores.district,
        dong: stores.dong
      }).from(businessCouponWalletLedger).innerJoin(coupons, eq8(businessCouponWalletLedger.couponId, coupons.id)).innerJoin(stores, eq8(businessCouponWalletLedger.storeId, stores.id)).innerJoin(businessAccounts, eq8(stores.accountId, businessAccounts.id)).where(and5(gte3(businessCouponWalletLedger.createdAt, from), lte(businessCouponWalletLedger.createdAt, now), ...regions)).orderBy(desc2(businessCouponWalletLedger.createdAt), desc2(businessCouponWalletLedger.id)).limit(eventCap),
      db.select({
        id: couponClaims.id,
        status: couponClaims.status,
        occurredAt: couponClaims.createdAt,
        couponPublicId: coupons.publicId,
        couponTitle: coupons.title,
        storePublicId: stores.publicId,
        storeName: stores.name,
        businessName: businessAccounts.businessName,
        province: stores.province,
        district: stores.district,
        dong: stores.dong
      }).from(couponClaims).innerJoin(coupons, eq8(couponClaims.couponId, coupons.id)).innerJoin(stores, eq8(couponClaims.storeId, stores.id)).innerJoin(businessAccounts, eq8(stores.accountId, businessAccounts.id)).where(and5(gte3(couponClaims.createdAt, from), lte(couponClaims.createdAt, now), ...regions)).orderBy(desc2(couponClaims.createdAt), desc2(couponClaims.id)).limit(eventCap),
      db.select({
        id: couponRedemptions.id,
        benefitAmount: couponRedemptions.benefitAmount,
        occurredAt: couponRedemptions.createdAt,
        couponPublicId: coupons.publicId,
        couponTitle: coupons.title,
        storePublicId: stores.publicId,
        storeName: stores.name,
        businessName: businessAccounts.businessName,
        province: stores.province,
        district: stores.district,
        dong: stores.dong
      }).from(couponRedemptions).innerJoin(coupons, eq8(couponRedemptions.couponId, coupons.id)).innerJoin(stores, eq8(couponRedemptions.storeId, stores.id)).innerJoin(businessAccounts, eq8(stores.accountId, businessAccounts.id)).where(and5(gte3(couponRedemptions.createdAt, from), lte(couponRedemptions.createdAt, now), ...regions)).orderBy(desc2(couponRedemptions.createdAt), desc2(couponRedemptions.id)).limit(eventCap),
      db.select({
        id: coupons.id,
        couponPublicId: coupons.publicId,
        couponTitle: coupons.title,
        occurredAt: coupons.liveAt,
        createdAt: coupons.createdAt,
        storePublicId: stores.publicId,
        storeName: stores.name,
        businessName: businessAccounts.businessName,
        province: stores.province,
        district: stores.district,
        dong: stores.dong
      }).from(coupons).innerJoin(stores, eq8(coupons.storeId, stores.id)).innerJoin(businessAccounts, eq8(stores.accountId, businessAccounts.id)).where(and5(isNotNull4(coupons.liveAt), gte3(coupons.liveAt, from), lte(coupons.liveAt, now), ...regions)).orderBy(desc2(coupons.liveAt), desc2(coupons.id)).limit(eventCap),
      db.select({
        storePublicId: stores.publicId,
        availableBalance: businessWalletBalances.availableBalance,
        lockedBalance: businessWalletBalances.lockedBalance
      }).from(stores).innerJoin(businessAccounts, eq8(stores.accountId, businessAccounts.id)).leftJoin(businessWalletBalances, eq8(businessWalletBalances.storeId, stores.id)).where(regions.length ? and5(...regions) : void 0).orderBy(asc3(stores.publicId)).limit(eventCap)
    ]);
    const sourceRows = [paymentSource, walletLedgerSource, claimSource, redemptionSource, publishedSource];
    const sourceCapped = sourceRows.some((rows2) => rows2.length > SOURCE_ROW_CAP2);
    const walletCapped = walletSource.length > SOURCE_ROW_CAP2;
    const paymentRows = paymentSource.slice(0, SOURCE_ROW_CAP2);
    const walletLedgerRows = walletLedgerSource.slice(0, SOURCE_ROW_CAP2);
    const claimRows = claimSource.slice(0, SOURCE_ROW_CAP2);
    const redemptionRows = redemptionSource.slice(0, SOURCE_ROW_CAP2);
    const publishedRows = publishedSource.slice(0, SOURCE_ROW_CAP2);
    const walletRows = walletSource.slice(0, SOURCE_ROW_CAP2);
    const invalidConfirmedTopup = paymentRows.some((row) => row.transactionType === "wallet_topup" && row.status === "succeeded" && !row.confirmedAt);
    const balancesComplete = !sourceCapped && !walletCapped && !invalidConfirmedTopup;
    const currentBalances = /* @__PURE__ */ new Map();
    for (const row of walletRows) {
      if (row.availableBalance == null || row.lockedBalance == null) continue;
      currentBalances.set(row.storePublicId, {
        available: Number(row.availableBalance),
        locked: Number(row.lockedBalance)
      });
    }
    const movements = [
      ...paymentRows.flatMap((row) => row.transactionType === "wallet_topup" && row.status === "succeeded" && row.confirmedAt ? [{ storePublicId: row.storePublicId, eventKey: `payment:${row.id}`, occurredAt: row.confirmedAt, availableDelta: Number(row.amount), lockedDelta: 0 }] : []),
      ...walletLedgerRows.map((row) => ({
        storePublicId: row.storePublicId,
        eventKey: `wallet:${row.id}`,
        occurredAt: row.createdAt,
        availableDelta: Number(row.availableDelta),
        lockedDelta: Number(row.lockedDelta)
      }))
    ];
    const projectedBalances = balancesComplete ? projectWalletMovementBalances(movements, currentBalances) : /* @__PURE__ */ new Map();
    const events = [
      ...paymentRows.map((row) => {
        const isTopup = row.transactionType === "wallet_topup";
        const isRefund = row.transactionType === "refund";
        const isPayout = row.transactionType === "partner_payout";
        const eventType = isTopup ? "wallet_topup" : isRefund ? "pg_refund" : "partner_payout";
        const eventLabel = isTopup ? "PG \uC608\uCE58\uAE08 \uCDA9\uC804" : isRefund ? "PG \uD658\uBD88 \uAE30\uB85D" : "\uD30C\uD2B8\uB108 \uC9C0\uAE09 \uAE30\uB85D";
        const category = isTopup ? "charge" : isRefund ? "refund" : "other";
        const occurredAt = row.confirmedAt ?? row.createdAt;
        const internalKey = isTopup && row.status === "succeeded" && row.confirmedAt ? `payment:${row.id}` : null;
        const balance = internalKey && balancesComplete ? projectedBalances.get(internalKey) ?? null : null;
        const balanceNote = balance ? null : isTopup && row.status !== "succeeded" ? "\uACB0\uC81C \uBBF8\uC2B9\uC778 \uB610\uB294 \uC2E4\uD328 \xB7 \uC9C0\uAC11 \uC794\uC561 \uBBF8\uBC18\uC601" : isRefund ? "PG \uD658\uBD88 \uB0B4\uC5ED\uC740 \uC9C0\uAC11 \uC794\uC561\uACFC \uBCC4\uB3C4 \xB7 \uC5F0\uB3D9\uB41C \uC9C0\uAC11 \uBCC0\uB3D9 \uC5C6\uC74C" : isPayout ? "\uD30C\uD2B8\uB108 \uC9C0\uAE09\uC758 \uC9C0\uAC11 \uBCC0\uB3D9 \uACBD\uB85C \uBBF8\uD655\uC778" : !balancesComplete ? "\uC6D0\uCC9C \uAE30\uB85D \uC0C1\uD55C \uB610\uB294 \uB204\uB77D \uAC00\uB2A5\uC131 \xB7 \uC804\uD6C4 \uC794\uC561 \uC0B0\uCD9C \uBCF4\uB958" : "\uC794\uC561 \uC2A4\uB0C5\uC0F7 \uB610\uB294 \uAC70\uB798 \uC21C\uC11C \uD655\uC778 \uBD88\uAC00";
        return {
          ...eventBase(row),
          internalKey,
          occurredAt,
          category,
          eventType,
          eventLabel,
          status: row.status,
          provider: row.provider,
          amountKrw: Number(row.amount),
          amountKind: "cash",
          referenceType: "\uC8FC\uBB38\uBC88\uD638",
          reference: row.orderId,
          balanceBefore: balance?.before ?? null,
          balanceAfter: balance?.after ?? null,
          balanceNote
        };
      }),
      ...walletLedgerRows.map((row) => {
        const eventLabel = row.entryType === "hold" ? "\uCFE0\uD3F0 \uC608\uCE58\uAE08 \uBCF4\uB958" : row.entryType === "settlement" ? "\uCFE0\uD3F0 \uC0AC\uC6A9 \uC218\uC218\uB8CC \uCC28\uAC10" : "\uBBF8\uC0AC\uC6A9 \uC608\uCE58\uAE08 \uD574\uC81C";
        const category = row.entryType === "settlement" ? "fee" : "use";
        const internalKey = `wallet:${row.id}`;
        const balance = balancesComplete ? projectedBalances.get(internalKey) ?? null : null;
        return {
          ...eventBase(row),
          internalKey,
          occurredAt: row.createdAt,
          category,
          eventType: `wallet_${row.entryType}`,
          eventLabel,
          status: "recorded",
          provider: null,
          amountKrw: Number(row.amount),
          amountKind: row.entryType === "settlement" ? "cash" : "wallet_transfer",
          referenceType: "\uCFE0\uD3F0 ID",
          reference: row.couponPublicId,
          balanceBefore: balance?.before ?? null,
          balanceAfter: balance?.after ?? null,
          balanceNote: balance ? null : !balancesComplete ? "\uC6D0\uCC9C \uAE30\uB85D \uC0C1\uD55C \uB610\uB294 \uB204\uB77D \uAC00\uB2A5\uC131 \xB7 \uC804\uD6C4 \uC794\uC561 \uC0B0\uCD9C \uBCF4\uB958" : "\uD604\uC7AC \uC794\uC561 \uC2A4\uB0C5\uC0F7 \uB610\uB294 \uAC19\uC740 \uC2DC\uAC01 \uAC70\uB798 \uC21C\uC11C \uD655\uC778 \uBD88\uAC00"
        };
      }),
      ...claimRows.map((row) => ({
        ...eventBase(row),
        internalKey: null,
        occurredAt: row.occurredAt,
        category: "use",
        eventType: "coupon_claim",
        eventLabel: "\uCFE0\uD3F0 Claim",
        status: row.status,
        provider: null,
        amountKrw: null,
        amountKind: "none",
        referenceType: "\uCFE0\uD3F0 ID",
        reference: row.couponPublicId,
        balanceBefore: null,
        balanceAfter: null,
        balanceNote: "\uBE44\uAE08\uC804 Claim \uC774\uBCA4\uD2B8 \xB7 \uC9C0\uAC11 \uC794\uC561 \uBCC0\uB3D9 \uC5C6\uC74C"
      })),
      ...redemptionRows.map((row) => ({
        ...eventBase(row),
        internalKey: null,
        occurredAt: row.occurredAt,
        category: "use",
        eventType: "coupon_redeem",
        eventLabel: "\uCFE0\uD3F0 Redeem",
        status: "redeemed",
        provider: null,
        amountKrw: Number(row.benefitAmount),
        amountKind: "coupon_benefit",
        referenceType: "\uCFE0\uD3F0 ID",
        reference: row.couponPublicId,
        balanceBefore: null,
        balanceAfter: null,
        balanceNote: "\uD560\uC778 \uD61C\uD0DD\uC561 \uD45C\uC2DC \xB7 \uD604\uAE08/\uC608\uCE58\uAE08 \uC794\uC561 \uBCC0\uB3D9\uACFC \uBCC4\uB3C4"
      })),
      ...publishedRows.map((row) => ({
        ...eventBase(row),
        internalKey: null,
        occurredAt: row.occurredAt ?? row.createdAt,
        category: "use",
        eventType: "coupon_published",
        eventLabel: "\uCFE0\uD3F0 \uBC1C\uD589",
        status: "published",
        provider: null,
        amountKrw: null,
        amountKind: "none",
        referenceType: "\uCFE0\uD3F0 ID",
        reference: row.couponPublicId,
        balanceBefore: null,
        balanceAfter: null,
        balanceNote: "\uBE44\uAE08\uC804 \uBC1C\uD589 \uC774\uBCA4\uD2B8 \xB7 \uC9C0\uAC11 \uC794\uC561 \uBCC0\uB3D9 \uC5C6\uC74C"
      }))
    ];
    const filtered = events.filter((row) => !input.category || row.category === input.category).filter((row) => matchesSearch2(row, input.search ?? "")).sort((left, right) => right.occurredAt.getTime() - left.occurredAt.getTime());
    const visibleRows = filtered.slice(0, input.limit);
    const ownerDisplays = await ownerDisplayByStorePublicIds(db, [...new Set(visibleRows.map((row) => row.storePublicId))]);
    const rows = visibleRows.map((row) => {
      const { internalKey, storePublicId, ...displayRow } = row;
      const balance = internalKey && balancesComplete ? projectedBalances.get(internalKey) ?? null : null;
      const balanceNote = balance ? null : displayRow.balanceNote ?? (!balancesComplete ? "\uC6D0\uCC9C \uAE30\uB85D \uC0C1\uD55C \uB610\uB294 \uB204\uB77D \uAC00\uB2A5\uC131 \xB7 \uC804\uD6C4 \uC794\uC561 \uC0B0\uCD9C \uBCF4\uB958" : "\uD604\uC7AC \uC794\uC561 \uC2A4\uB0C5\uC0F7 \uB610\uB294 \uAC19\uC740 \uC2DC\uAC01 \uAC70\uB798 \uC21C\uC11C \uD655\uC778 \uBD88\uAC00");
      return projectCouponMonitoringActivityRow({
        ...displayRow,
        storePublicId,
        balanceBefore: balance?.before ?? displayRow.balanceBefore,
        balanceAfter: balance?.after ?? displayRow.balanceAfter,
        balanceNote
      }, ownerDisplays.get(storePublicId));
    });
    const summaryComplete = !walletCapped;
    const summary = summaryComplete ? walletRows.reduce((totals, row) => ({
      storeCount: totals.storeCount + 1,
      availableBalance: totals.availableBalance + Number(row.availableBalance ?? 0),
      lockedBalance: totals.lockedBalance + Number(row.lockedBalance ?? 0)
    }), { storeCount: 0, availableBalance: 0, lockedBalance: 0 }) : null;
    return {
      rows,
      total: filtered.length,
      limit: input.limit,
      days: input.days,
      asOf: now,
      partial: sourceCapped || walletCapped,
      summary,
      coverage: {
        persistedSources: ["PG/\uC608\uCE58\uAE08 \uACB0\uC81C \uC2DC\uB3C4", "\uCFE0\uD3F0 Claim", "\uCFE0\uD3F0 Redeem", "\uCFE0\uD3F0 \uBC1C\uD589", "\uCFE0\uD3F0 \uC9C0\uAC11 hold/settlement/release"],
        pgRefunds: "business_payment_transactions rows only; refund writer not present in this repository",
        partnerPayouts: "persisted rows are shown as other; writer and wallet effect are not verified",
        trialVisitCharges: "schema exists; no writer found in this repository, so not queried or included",
        balanceHistory: balancesComplete ? "current wallet snapshot reversed through persisted successful top-ups and coupon wallet deltas; same-timestamp movements remain unresolved" : "source cap or incomplete confirmed payment prevents exact historical balances"
      }
    };
  })
});

// merchant/server/admin-withdrawal-approvals.ts
import { and as and6, asc as asc4, desc as desc3, eq as eq9 } from "drizzle-orm";
import { TRPCError as TRPCError7 } from "@trpc/server";
import { z as z5 } from "zod";
var listInput = z5.object({
  status: z5.enum(["pending", "approved", "rejected"]).optional(),
  limit: z5.number().int().min(1).max(500).default(200)
}).optional();
var adminWithdrawalApprovalsRouter = router({
  list: adminProcedure.input(listInput).query(async ({ ctx, input }) => {
    await requireStagingAdminMonitoring(ctx);
    const db = await requireDatabase();
    const conditions = input?.status ? [eq9(businessWithdrawalRequests.status, input.status)] : [];
    const rows = await db.select({
      publicId: businessWithdrawalRequests.publicId,
      createdAt: businessWithdrawalRequests.createdAt,
      amountKrw: businessWithdrawalRequests.amountKrw,
      status: businessWithdrawalRequests.status,
      businessName: businessAccounts.businessName,
      storeName: stores.name,
      province: stores.province,
      district: stores.district,
      dong: stores.dong,
      bankName: businessWithdrawalRequests.bankName,
      accountNumberLastFour: businessWithdrawalRequests.accountNumberLastFour,
      accountHolderMasked: businessWithdrawalRequests.accountHolderMasked,
      payoutMethodStatus: businessPaymentMethods.status,
      memo: businessWithdrawalRequests.memo,
      reviewedAt: businessWithdrawalRequests.reviewedAt,
      decisionNote: businessWithdrawalRequests.decisionNote
    }).from(businessWithdrawalRequests).innerJoin(businessAccounts, eq9(businessWithdrawalRequests.accountId, businessAccounts.id)).innerJoin(stores, eq9(businessWithdrawalRequests.storeId, stores.id)).leftJoin(businessPaymentMethods, eq9(businessWithdrawalRequests.payoutMethodId, businessPaymentMethods.id)).where(conditions.length ? and6(...conditions) : void 0).orderBy(input?.status === "pending" ? asc4(businessWithdrawalRequests.createdAt) : desc3(businessWithdrawalRequests.createdAt)).limit(input?.limit ?? 200);
    return {
      items: rows.map((row) => toAdminWithdrawalRequestView({
        ...row,
        payoutMethodStatus: row.payoutMethodStatus === "pending" || row.payoutMethodStatus === "active" ? row.payoutMethodStatus : null
      })),
      asOf: /* @__PURE__ */ new Date()
    };
  }),
  decide: adminProcedure.input(decideWithdrawalRequestInputSchema).mutation(async ({ ctx, input }) => {
    await requireStagingAdminMonitoring(ctx);
    const db = await requireDatabase();
    return db.transaction(async (tx) => {
      const [request] = await tx.select().from(businessWithdrawalRequests).where(eq9(businessWithdrawalRequests.publicId, input.publicId)).limit(1).for("update");
      if (!request) throw new TRPCError7({ code: "NOT_FOUND", message: "\uCD9C\uAE08 \uC2E0\uCCAD\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
      assertWithdrawalTransition(request.status, input.decision);
      if (input.decisionNote?.trim()) {
        const [method] = await tx.select({ encryptedDetails: businessPaymentMethods.encryptedDetails }).from(businessPaymentMethods).where(and6(
          eq9(businessPaymentMethods.id, request.payoutMethodId),
          eq9(businessPaymentMethods.accountId, request.accountId),
          eq9(businessPaymentMethods.storeId, request.storeId)
        )).limit(1);
        if (method) {
          let details;
          try {
            const decoded = decryptField(method.encryptedDetails);
            details = decoded ? JSON.parse(decoded) : {};
          } catch {
            throw new TRPCError7({ code: "SERVICE_UNAVAILABLE", message: "\uC800\uC7A5\uB41C \uACC4\uC88C \uC815\uBCF4\uB97C \uC548\uC804\uD558\uAC8C \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
          }
          assertNoRawPayoutData(input.decisionNote, [
            typeof details.accountNumber === "string" ? details.accountNumber : null,
            typeof details.accountHolderName === "string" ? details.accountHolderName : null
          ]);
        } else {
          assertNoRawPayoutData(input.decisionNote);
        }
      }
      const reviewedAt = /* @__PURE__ */ new Date();
      const decisionNote = input.decisionNote?.trim() || null;
      const result = input.decision;
      const [updateResult] = await tx.update(businessWithdrawalRequests).set({
        status: result,
        reviewedByUserId: ctx.user.id,
        reviewedAt,
        decisionNote,
        updatedAt: reviewedAt
      }).where(and6(
        eq9(businessWithdrawalRequests.id, request.id),
        eq9(businessWithdrawalRequests.status, "pending")
      ));
      if (updateResult.affectedRows !== 1) {
        throw new TRPCError7({ code: "CONFLICT", message: "\uCD9C\uAE08 \uC2E0\uCCAD \uC0C1\uD0DC\uAC00 \uC774\uBBF8 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4." });
      }
      await writeAuditEvent(
        tx,
        ctx.user.id,
        request.accountId,
        request.storeId,
        `payment.withdrawal_${result}`,
        "business_withdrawal_request",
        request.publicId,
        {
          amountKrw: request.amountKrw,
          status: result
        }
      );
      return { publicId: request.publicId, status: result, reviewedAt };
    });
  })
});

// merchant/server/admin-member-directory.ts
import { and as and7, countDistinct as countDistinct2, desc as desc4, eq as eq10, inArray as inArray3 } from "drizzle-orm";
import { z as z6 } from "zod";
var listInput2 = z6.object({ limit: z6.number().int().min(1).max(500).default(200) }).optional();
function memberType(ageBand, isSubscribed) {
  if (isSubscribed) return "subscription";
  if (ageBand === "UNDER_14" || ageBand === "14_18") return "student";
  return "general";
}
var adminMemberDirectoryRouter = router({
  consumers: adminProcedure.input(listInput2).query(async ({ ctx, input }) => {
    await requireStagingAdminMonitoring(ctx);
    const db = await requireDatabase();
    const rows = await db.select({
      memberId: users.id,
      name: users.name,
      userOpenId: users.openId,
      nickname: consumerProfiles3.nickname,
      regionName: consumerProfiles3.regionName,
      ageBand: consumerPhoneIdentities.ageBand,
      identitySource: consumerPhoneIdentities.identitySource,
      verifiedAt: consumerPhoneIdentities.verifiedAt,
      joinedAt: consumerPhoneIdentities.createdAt
    }).from(consumerPhoneIdentities).innerJoin(users, eq10(users.openId, consumerPhoneIdentities.userOpenId)).leftJoin(consumerProfiles3, eq10(consumerProfiles3.userOpenId, consumerPhoneIdentities.userOpenId)).orderBy(desc4(consumerPhoneIdentities.createdAt)).limit(input?.limit ?? 200);
    const userOpenIds = [...new Set(rows.map((row) => row.userOpenId))];
    const activeSubscriptions = userOpenIds.length ? await db.select({ userOpenId: membershipSubscriptions.userOpenId }).from(membershipSubscriptions).where(and7(
      eq10(membershipSubscriptions.paymentEnvironment, "test"),
      eq10(membershipSubscriptions.status, "ACTIVE"),
      inArray3(membershipSubscriptions.userOpenId, userOpenIds)
    )) : [];
    const subscribedUsers = new Set(activeSubscriptions.map((row) => row.userOpenId));
    return rows.map((row) => ({
      memberNumber: `C-${String(row.memberId).padStart(6, "0")}`,
      name: row.nickname?.trim() || row.name?.trim() || "\uC774\uB984 \uBBF8\uB4F1\uB85D",
      regionName: row.regionName?.trim() || null,
      memberType: memberType(row.ageBand, subscribedUsers.has(row.userOpenId)),
      phoneVerified: isProviderVerifiedPhoneIdentity({ identitySource: row.identitySource, verifiedAt: row.verifiedAt }),
      identitySource: row.identitySource,
      joinedAt: row.joinedAt
    }));
  }),
  businesses: adminProcedure.input(listInput2).query(async ({ ctx, input }) => {
    await requireStagingAdminMonitoring(ctx);
    const db = await requireDatabase();
    const rows = await db.select({
      accountId: businessAccounts.id,
      accountPublicId: businessAccounts.publicId,
      businessName: businessAccounts.businessName,
      verificationStatus: businessAccounts.verificationStatus,
      createdAt: businessAccounts.createdAt,
      storeCount: countDistinct2(stores.id),
      memberCount: countDistinct2(businessAccountMembers.userId)
    }).from(businessAccounts).leftJoin(stores, eq10(stores.accountId, businessAccounts.id)).leftJoin(businessAccountMembers, eq10(businessAccountMembers.accountId, businessAccounts.id)).groupBy(
      businessAccounts.id,
      businessAccounts.publicId,
      businessAccounts.businessName,
      businessAccounts.verificationStatus,
      businessAccounts.createdAt
    ).orderBy(desc4(businessAccounts.createdAt)).limit(input?.limit ?? 200);
    const accountIds = rows.map((row) => row.accountId);
    const owners = accountIds.length ? await db.select({ accountId: businessAccountMembers.accountId, loginMethod: users.loginMethod }).from(businessAccountMembers).innerJoin(users, eq10(users.id, businessAccountMembers.userId)).where(and7(inArray3(businessAccountMembers.accountId, accountIds), eq10(businessAccountMembers.role, "owner"))) : [];
    const stagingTestAccounts = new Set(owners.filter((row) => {
      const mode = getStagingModeFromLoginMethod(row.loginMethod);
      return mode !== null && isBusinessStagingMode(mode);
    }).map((row) => row.accountId));
    return rows.map((row) => ({
      accountPublicId: row.accountPublicId,
      businessName: row.businessName,
      verificationStatus: row.verificationStatus,
      isStagingTest: stagingTestAccounts.has(row.accountId),
      storeCount: Number(row.storeCount),
      memberCount: Number(row.memberCount),
      joinedAt: row.createdAt
    }));
  })
});

// merchant/server/admin-charge-management.ts
import { and as and8, desc as desc5, eq as eq11, gte as gte4, isNotNull as isNotNull5, isNull as isNull2, lt as lt2, or as or2, sql } from "drizzle-orm";
import { z as z7 } from "zod";

// packages/region-picker/src/admin-regions.ts
var adminRegions = [{ "code": "5115061500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uAC15\uB0A8\uB3D9" }, { "code": "5115034000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uAC15\uB3D9\uBA74" }, { "code": "5115066500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uACBD\uD3EC\uB3D9" }, { "code": "5115055000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uAD501\uB3D9" }, { "code": "5115056000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uAD502\uB3D9" }, { "code": "5115033000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uAD6C\uC815\uBA74" }, { "code": "5115060000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uB0B4\uACE1\uB3D9" }, { "code": "5115036000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uC0AC\uCC9C\uBA74" }, { "code": "5115064500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uC131\uB355\uB3D9" }, { "code": "5115031000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uC131\uC0B0\uBA74" }, { "code": "5115059000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uC1A1\uC815\uB3D9" }, { "code": "5115037000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uC5F0\uACE1\uBA74" }, { "code": "5115035000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uC625\uACC4\uBA74" }, { "code": "5115054000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uC625\uCC9C\uB3D9" }, { "code": "5115032000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uC655\uC0B0\uBA74" }, { "code": "5115025000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uC8FC\uBB38\uC9C4\uC74D" }, { "code": "5115052000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "5115058000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uCD08\uB2F9\uB3D9" }, { "code": "5115057100", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uD3EC\uB0A81\uB3D9" }, { "code": "5115057200", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uD3EC\uB0A82\uB3D9" }, { "code": "5115051000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAC15\uB989\uC2DC", "dong": "\uD64D\uC81C\uB3D9" }, { "code": "5182025000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uAC04\uC131\uC74D" }, { "code": "5182025300", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uAC70\uC9C4\uC74D" }, { "code": "5182034000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uC218\uB3D9\uBA74" }, { "code": "5182032000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uC8FD\uC655\uBA74" }, { "code": "5182033000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uD1A0\uC131\uBA74" }, { "code": "5182031000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uD604\uB0B4\uBA74" }, { "code": "5117055000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB3D9\uD574\uC2DC", "dong": "\uB3D9\uD638\uB3D9" }, { "code": "5117063000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB3D9\uD574\uC2DC", "dong": "\uB9DD\uC0C1\uB3D9" }, { "code": "5117059000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB3D9\uD574\uC2DC", "dong": "\uBB35\uD638\uB3D9" }, { "code": "5117057000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB3D9\uD574\uC2DC", "dong": "\uBC1C\uD55C\uB3D9" }, { "code": "5117054000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB3D9\uD574\uC2DC", "dong": "\uBD80\uACE1\uB3D9" }, { "code": "5117053000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB3D9\uD574\uC2DC", "dong": "\uBD81\uC0BC\uB3D9" }, { "code": "5117060000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB3D9\uD574\uC2DC", "dong": "\uBD81\uD3C9\uB3D9" }, { "code": "5117065000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB3D9\uD574\uC2DC", "dong": "\uC0BC\uD654\uB3D9" }, { "code": "5117052000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB3D9\uD574\uC2DC", "dong": "\uC1A1\uC815\uB3D9" }, { "code": "5117051000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB3D9\uD574\uC2DC", "dong": "\uCC9C\uACE1\uB3D9" }, { "code": "5123035000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC0BC\uCC99\uC2DC", "dong": "\uAC00\uACE1\uBA74" }, { "code": "5123053000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC0BC\uCC99\uC2DC", "dong": "\uAD50\uB3D9" }, { "code": "5123031000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC0BC\uCC99\uC2DC", "dong": "\uADFC\uB355\uBA74" }, { "code": "5123051000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC0BC\uCC99\uC2DC", "dong": "\uB0A8\uC591\uB3D9" }, { "code": "5123033000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC0BC\uCC99\uC2DC", "dong": "\uB178\uACE1\uBA74" }, { "code": "5123025000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC0BC\uCC99\uC2DC", "dong": "\uB3C4\uACC4\uC74D" }, { "code": "5123034000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC0BC\uCC99\uC2DC", "dong": "\uBBF8\uB85C\uBA74" }, { "code": "5123057000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC0BC\uCC99\uC2DC", "dong": "\uC131\uB0B4\uB3D9" }, { "code": "5123036000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC0BC\uCC99\uC2DC", "dong": "\uC2E0\uAE30\uBA74" }, { "code": "5123025300", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC0BC\uCC99\uC2DC", "dong": "\uC6D0\uB355\uC74D" }, { "code": "5123025400", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC0BC\uCC99\uC2DC", "dong": "\uC6D0\uB355\uC74D\uC784\uC6D0\uCD9C\uC7A5\uC18C" }, { "code": "5123054000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC0BC\uCC99\uC2DC", "dong": "\uC815\uB77C\uB3D9" }, { "code": "5123032000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC0BC\uCC99\uC2DC", "dong": "\uD558\uC7A5\uBA74" }, { "code": "5121056000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC18D\uCD08\uC2DC", "dong": "\uAD50\uB3D9" }, { "code": "5121054000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC18D\uCD08\uC2DC", "dong": "\uAE08\uD638\uB3D9" }, { "code": "5121057000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC18D\uCD08\uC2DC", "dong": "\uB178\uD559\uB3D9" }, { "code": "5121060000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC18D\uCD08\uC2DC", "dong": "\uB300\uD3EC\uB3D9" }, { "code": "5121052000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC18D\uCD08\uC2DC", "dong": "\uB3D9\uBA85\uB3D9" }, { "code": "5121051000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC18D\uCD08\uC2DC", "dong": "\uC601\uB791\uB3D9" }, { "code": "5121058000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC18D\uCD08\uC2DC", "dong": "\uC870\uC591\uB3D9" }, { "code": "5121059000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC18D\uCD08\uC2DC", "dong": "\uCCAD\uD638\uB3D9" }, { "code": "5180031500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC591\uAD6C\uAD70", "dong": "\uAD6D\uD1A0\uC815\uC911\uC559\uBA74" }, { "code": "5180032000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC591\uAD6C\uAD70", "dong": "\uB3D9\uBA74" }, { "code": "5180033000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC591\uAD6C\uAD70", "dong": "\uBC29\uC0B0\uBA74" }, { "code": "5180025000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC591\uAD6C\uAD70", "dong": "\uC591\uAD6C\uC74D" }, { "code": "5180034000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC591\uAD6C\uAD70", "dong": "\uD574\uC548\uBA74" }, { "code": "5183035000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC591\uC591\uAD70", "dong": "\uAC15\uD604\uBA74" }, { "code": "5183031000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC591\uC591\uAD70", "dong": "\uC11C\uBA74" }, { "code": "5183032000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC591\uC591\uAD70", "dong": "\uC190\uC591\uBA74" }, { "code": "5183025000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC591\uC591\uAD70", "dong": "\uC591\uC591\uC74D" }, { "code": "5183034000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC591\uC591\uAD70", "dong": "\uD604\uB0A8\uBA74" }, { "code": "5183033000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC591\uC591\uAD70", "dong": "\uD604\uBD81\uBA74" }, { "code": "5175032500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC601\uC6D4\uAD70", "dong": "\uAE40\uC0BF\uAC13\uBA74" }, { "code": "5175034000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC601\uC6D4\uAD70", "dong": "\uB0A8\uBA74" }, { "code": "5175038000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC601\uC6D4\uAD70", "dong": "\uBB34\uB989\uB3C4\uC6D0\uBA74" }, { "code": "5175033000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC601\uC6D4\uAD70", "dong": "\uBD81\uBA74" }, { "code": "5175031200", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC601\uC6D4\uAD70", "dong": "\uC0B0\uC194\uBA74" }, { "code": "5175025300", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC601\uC6D4\uAD70", "dong": "\uC0C1\uB3D9\uC74D" }, { "code": "5175025000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC601\uC6D4\uAD70", "dong": "\uC601\uC6D4\uC74D" }, { "code": "5175036000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC601\uC6D4\uAD70", "dong": "\uC8FC\uCC9C\uBA74" }, { "code": "5175035500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC601\uC6D4\uAD70", "dong": "\uD55C\uBC18\uB3C4\uBA74" }, { "code": "5175035900", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC601\uC6D4\uAD70", "dong": "\uD55C\uBC18\uB3C4\uBA74\uC30D\uC6A9\uCD9C\uC7A5\uC18C" }, { "code": "5113053000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uAC1C\uC6B4\uB3D9" }, { "code": "5113036000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uADC0\uB798\uBA74" }, { "code": "5113059000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uB2E8\uACC4\uB3D9" }, { "code": "5113055000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uB2E8\uAD6C\uB3D9" }, { "code": "5113054100", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uBA85\uB95C1\uB3D9" }, { "code": "5113054200", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uBA85\uB95C2\uB3D9" }, { "code": "5113066000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uBB34\uC2E4\uB3D9" }, { "code": "5113025000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uBB38\uB9C9\uC74D" }, { "code": "5113067500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uBC18\uACE1\uAD00\uC124\uB3D9" }, { "code": "5113063500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uBD09\uC0B0\uB3D9" }, { "code": "5113035000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uBD80\uB860\uBA74" }, { "code": "5113031000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uC18C\uCD08\uBA74" }, { "code": "5113039000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uC2E0\uB9BC\uBA74" }, { "code": "5113060000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uC6B0\uC0B0\uB3D9" }, { "code": "5113052000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uC6D0\uC778\uB3D9" }, { "code": "5113056000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uC77C\uC0B0\uB3D9" }, { "code": "5113051500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "5113033000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uC9C0\uC815\uBA74" }, { "code": "5113061000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uD0DC\uC7A51\uB3D9" }, { "code": "5113062000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uD0DC\uC7A52\uB3D9" }, { "code": "5113038000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uD310\uBD80\uBA74" }, { "code": "5113057500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uD559\uC131\uB3D9" }, { "code": "5113065000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uD589\uAD6C\uB3D9" }, { "code": "5113032000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uD638\uC800\uBA74" }, { "code": "5113037000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC6D0\uC8FC\uC2DC", "dong": "\uD765\uC5C5\uBA74" }, { "code": "5181033000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC778\uC81C\uAD70", "dong": "\uAE30\uB9B0\uBA74" }, { "code": "5181031000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC778\uC81C\uAD70", "dong": "\uB0A8\uBA74" }, { "code": "5181032000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC778\uC81C\uAD70", "dong": "\uBD81\uBA74" }, { "code": "5181035000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC778\uC81C\uAD70", "dong": "\uC0C1\uB0A8\uBA74" }, { "code": "5181034000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC778\uC81C\uAD70", "dong": "\uC11C\uD654\uBA74" }, { "code": "5181025000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC778\uC81C\uAD70", "dong": "\uC778\uC81C\uC74D" }, { "code": "5181025100", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC778\uC81C\uAD70", "dong": "\uC778\uC81C\uC74D\uADC0\uB454\uCD9C\uC7A5\uC18C" }, { "code": "5177025300", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC120\uAD70", "dong": "\uACE0\uD55C\uC74D" }, { "code": "5177032000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC120\uAD70", "dong": "\uB0A8\uBA74" }, { "code": "5177034000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC120\uAD70", "dong": "\uBD81\uD3C9\uBA74" }, { "code": "5177025600", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC120\uAD70", "dong": "\uC0AC\uBD81\uC74D" }, { "code": "5177025900", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC120\uAD70", "dong": "\uC2E0\uB3D9\uC74D" }, { "code": "5177026000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC120\uAD70", "dong": "\uC2E0\uB3D9\uC74D\uD568\uBC31\uCD9C\uC7A5\uC18C" }, { "code": "5177037000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC120\uAD70", "dong": "\uC5EC\uB7C9\uBA74" }, { "code": "5177035000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC120\uAD70", "dong": "\uC784\uACC4\uBA74" }, { "code": "5177025000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC120\uAD70", "dong": "\uC815\uC120\uC74D" }, { "code": "5177036000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC120\uAD70", "dong": "\uD654\uC554\uBA74" }, { "code": "5178025600", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCCA0\uC6D0\uAD70", "dong": "\uAC08\uB9D0\uC74D" }, { "code": "5178032000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCCA0\uC6D0\uAD70", "dong": "\uADFC\uB0A8\uBA74" }, { "code": "5178034000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCCA0\uC6D0\uAD70", "dong": "\uADFC\uB3D9\uBA74" }, { "code": "5178033000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCCA0\uC6D0\uAD70", "dong": "\uADFC\uBD81\uBA74" }, { "code": "5178025300", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCCA0\uC6D0\uAD70", "dong": "\uAE40\uD654\uC74D" }, { "code": "5178025900", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCCA0\uC6D0\uAD70", "dong": "\uB3D9\uC1A1\uC74D" }, { "code": "5178031000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCCA0\uC6D0\uAD70", "dong": "\uC11C\uBA74" }, { "code": "5178031500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCCA0\uC6D0\uAD70", "dong": "\uC11C\uBA74\uC640\uC218\uCD9C\uC7A5\uC18C" }, { "code": "5178036000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCCA0\uC6D0\uAD70", "dong": "\uC6D0\uB0A8\uBA74" }, { "code": "5178035000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCCA0\uC6D0\uAD70", "dong": "\uC6D0\uB3D9\uBA74" }, { "code": "5178037000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCCA0\uC6D0\uAD70", "dong": "\uC784\uB0A8\uBA74" }, { "code": "5178025000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCCA0\uC6D0\uAD70", "dong": "\uCCA0\uC6D0\uC74D" }, { "code": "5111067500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uAC15\uB0A8\uB3D9" }, { "code": "5111052000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uAD50\uB3D9" }, { "code": "5111057000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uADFC\uD654\uB3D9" }, { "code": "5111034000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uB0A8\uBA74" }, { "code": "5111040000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uB0A8\uC0B0\uBA74" }, { "code": "5111039000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uB3D9\uB0B4\uBA74" }, { "code": "5111031000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uB3D9\uBA74" }, { "code": "5111032000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uB3D9\uC0B0\uBA74" }, { "code": "5111038000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uBD81\uC0B0\uBA74" }, { "code": "5111036000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uC0AC\uBD81\uBA74" }, { "code": "5111035000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uC11C\uBA74" }, { "code": "5111065000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uC11D\uC0AC\uB3D9" }, { "code": "5111058000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uC18C\uC591\uB3D9" }, { "code": "5111033000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uC2E0\uB3D9\uBA74" }, { "code": "5111025000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uC2E0\uBD81\uC74D" }, { "code": "5111070500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uC2E0\uC0AC\uC6B0\uB3D9" }, { "code": "5111054500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uC57D\uC0AC\uBA85\uB3D9" }, { "code": "5111053000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uC870\uC6B4\uB3D9" }, { "code": "5111066000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uD1F4\uACC4\uB3D9" }, { "code": "5111062000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uD6A8\uC7901\uB3D9" }, { "code": "5111063000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uD6A8\uC7902\uB3D9" }, { "code": "5111064000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uD6A8\uC7903\uB3D9" }, { "code": "5111060000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uD6C4\uD3C91\uB3D9" }, { "code": "5111061000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uD6C4\uD3C92\uB3D9" }, { "code": "5111061100", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uCD98\uCC9C\uC2DC", "dong": "\uD6C4\uD3C93\uB3D9" }, { "code": "5119060500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD0DC\uBC31\uC2DC", "dong": "\uAD6C\uBB38\uC18C\uB3D9" }, { "code": "5119058500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD0DC\uBC31\uC2DC", "dong": "\uBB38\uACE1\uC18C\uB3C4\uB3D9" }, { "code": "5119053500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD0DC\uBC31\uC2DC", "dong": "\uC0BC\uC218\uB3D9" }, { "code": "5119054000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD0DC\uBC31\uC2DC", "dong": "\uC0C1\uC7A5\uB3D9" }, { "code": "5119059500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD0DC\uBC31\uC2DC", "dong": "\uC7A5\uC131\uB3D9" }, { "code": "5119061500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD0DC\uBC31\uC2DC", "dong": "\uCCA0\uC554\uB3D9" }, { "code": "5119052500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD0DC\uBC31\uC2DC", "dong": "\uD669\uC5F0\uB3D9" }, { "code": "5119051500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD0DC\uBC31\uC2DC", "dong": "\uD669\uC9C0\uB3D9" }, { "code": "5176038000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD3C9\uCC3D\uAD70", "dong": "\uB300\uAD00\uB839\uBA74" }, { "code": "5176033000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD3C9\uCC3D\uAD70", "dong": "\uB300\uD654\uBA74" }, { "code": "5176031000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD3C9\uCC3D\uAD70", "dong": "\uBBF8\uD0C4\uBA74" }, { "code": "5176032000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD3C9\uCC3D\uAD70", "dong": "\uBC29\uB9BC\uBA74" }, { "code": "5176032500", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD3C9\uCC3D\uAD70", "dong": "\uBC29\uB9BC\uBA74\uACC4\uCD0C\uCD9C\uC7A5\uC18C" }, { "code": "5176034000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD3C9\uCC3D\uAD70", "dong": "\uBD09\uD3C9\uBA74" }, { "code": "5176035000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD3C9\uCC3D\uAD70", "dong": "\uC6A9\uD3C9\uBA74" }, { "code": "5176036000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD3C9\uCC3D\uAD70", "dong": "\uC9C4\uBD80\uBA74" }, { "code": "5176025000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD3C9\uCC3D\uAD70", "dong": "\uD3C9\uCC3D\uC74D" }, { "code": "5172036000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD64D\uCC9C\uAD70", "dong": "\uB0A8\uBA74" }, { "code": "5172039000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD64D\uCC9C\uAD70", "dong": "\uB0B4\uBA74" }, { "code": "5172033000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD64D\uCC9C\uAD70", "dong": "\uB0B4\uCD0C\uBA74" }, { "code": "5172032000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD64D\uCC9C\uAD70", "dong": "\uB450\uCD0C\uBA74" }, { "code": "5172038000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD64D\uCC9C\uAD70", "dong": "\uBD81\uBC29\uBA74" }, { "code": "5172037000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD64D\uCC9C\uAD70", "dong": "\uC11C\uBA74" }, { "code": "5172034000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD64D\uCC9C\uAD70", "dong": "\uC11C\uC11D\uBA74" }, { "code": "5172035200", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD64D\uCC9C\uAD70", "dong": "\uC601\uADC0\uBBF8\uBA74" }, { "code": "5172025000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD64D\uCC9C\uAD70", "dong": "\uD64D\uCC9C\uC74D" }, { "code": "5172031000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD64D\uCC9C\uAD70", "dong": "\uD654\uCD0C\uBA74" }, { "code": "5179031000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD654\uCC9C\uAD70", "dong": "\uAC04\uB3D9\uBA74" }, { "code": "5179034000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD654\uCC9C\uAD70", "dong": "\uC0AC\uB0B4\uBA74" }, { "code": "5179033000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD654\uCC9C\uAD70", "dong": "\uC0C1\uC11C\uBA74" }, { "code": "5179032000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD654\uCC9C\uAD70", "dong": "\uD558\uB0A8\uBA74" }, { "code": "5179025000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD654\uCC9C\uAD70", "dong": "\uD654\uCC9C\uC74D" }, { "code": "5173034000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD6A1\uC131\uAD70", "dong": "\uAC11\uCC9C\uBA74" }, { "code": "5173038000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD6A1\uC131\uAD70", "dong": "\uAC15\uB9BC\uBA74" }, { "code": "5173036000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD6A1\uC131\uAD70", "dong": "\uACF5\uADFC\uBA74" }, { "code": "5173033000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD6A1\uC131\uAD70", "dong": "\uB454\uB0B4\uBA74" }, { "code": "5173037000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD6A1\uC131\uAD70", "dong": "\uC11C\uC6D0\uBA74" }, { "code": "5173032000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD6A1\uC131\uAD70", "dong": "\uC548\uD765\uBA74" }, { "code": "5173031000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD6A1\uC131\uAD70", "dong": "\uC6B0\uCC9C\uBA74" }, { "code": "5173035000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD6A1\uC131\uAD70", "dong": "\uCCAD\uC77C\uBA74" }, { "code": "5173025000", "province": "\uAC15\uC6D0\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uD6A1\uC131\uAD70", "dong": "\uD6A1\uC131\uC74D" }, { "code": "4182025000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAC00\uD3C9\uAD70", "dong": "\uAC00\uD3C9\uC74D" }, { "code": "4182035000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAC00\uD3C9\uAD70", "dong": "\uBD81\uBA74" }, { "code": "4182033000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAC00\uD3C9\uAD70", "dong": "\uC0C1\uBA74" }, { "code": "4182031000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAC00\uD3C9\uAD70", "dong": "\uC124\uC545\uBA74" }, { "code": "4182034500", "province": "\uACBD\uAE30\uB3C4", "district": "\uAC00\uD3C9\uAD70", "dong": "\uC870\uC885\uBA74" }, { "code": "4182032500", "province": "\uACBD\uAE30\uB3C4", "district": "\uAC00\uD3C9\uAD70", "dong": "\uCCAD\uD3C9\uBA74" }, { "code": "4128159000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uACE0\uC591\uB3D9" }, { "code": "4128160000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uAD00\uC0B0\uB3D9" }, { "code": "4128161000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uB2A5\uACE1\uB3D9" }, { "code": "4128167000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uB300\uB355\uB3D9" }, { "code": "4128157600", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uC0BC\uC1A11\uB3D9" }, { "code": "4128157700", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uC0BC\uC1A12\uB3D9" }, { "code": "4128154000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uC131\uC0AC1\uB3D9" }, { "code": "4128155000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uC131\uC0AC2\uB3D9" }, { "code": "4128152000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uC6D0\uC2E0\uB3D9" }, { "code": "4128151000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uC8FC\uAD50\uB3D9" }, { "code": "4128158000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uCC3D\uB989\uB3D9" }, { "code": "4128164000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uD589\uC2E01\uB3D9" }, { "code": "4128165000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uD589\uC2E02\uB3D9" }, { "code": "4128165500", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uD589\uC2E03\uB3D9" }, { "code": "4128165600", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uD589\uC2E04\uB3D9" }, { "code": "4128163000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uD589\uC8FC\uB3D9" }, { "code": "4128166000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uD654\uC804\uB3D9" }, { "code": "4128162100", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uD654\uC8151\uB3D9" }, { "code": "4128162200", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uD654\uC8152\uB3D9" }, { "code": "4128156000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uD6A8\uC790\uB3D9" }, { "code": "4128153000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uB355\uC591\uAD6C", "dong": "\uD765\uB3C4\uB3D9" }, { "code": "4128560000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uB3D9\uAD6C", "dong": "\uACE0\uBD09\uB3D9" }, { "code": "4128556000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uB3D9\uAD6C", "dong": "\uB9C8\uB4501\uB3D9" }, { "code": "4128557000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uB3D9\uAD6C", "dong": "\uB9C8\uB4502\uB3D9" }, { "code": "4128555100", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uB3D9\uAD6C", "dong": "\uBC31\uC11D1\uB3D9" }, { "code": "4128555200", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uB3D9\uAD6C", "dong": "\uBC31\uC11D2\uB3D9" }, { "code": "4128551000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uB3D9\uAD6C", "dong": "\uC2DD\uC0AC\uB3D9" }, { "code": "4128558000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uB3D9\uAD6C", "dong": "\uC7A5\uD56D1\uB3D9" }, { "code": "4128559000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uB3D9\uAD6C", "dong": "\uC7A5\uD56D2\uB3D9" }, { "code": "4128553000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uB3D9\uAD6C", "dong": "\uC815\uBC1C\uC0B0\uB3D9" }, { "code": "4128552500", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uB3D9\uAD6C", "dong": "\uC911\uC0B01\uB3D9" }, { "code": "4128552600", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uB3D9\uAD6C", "dong": "\uC911\uC0B02\uB3D9" }, { "code": "4128554000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uB3D9\uAD6C", "dong": "\uD48D\uC0B0\uB3D9" }, { "code": "4128761000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uC11C\uAD6C", "dong": "\uAC00\uC88C\uB3D9" }, { "code": "4128757000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uC11C\uAD6C", "dong": "\uB300\uD654\uB3D9" }, { "code": "4128760000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uC11C\uAD6C", "dong": "\uB355\uC774\uB3D9" }, { "code": "4128758000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uC11C\uAD6C", "dong": "\uC1A1\uD3EC\uB3D9" }, { "code": "4128751000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uC11C\uAD6C", "dong": "\uC77C\uC0B01\uB3D9" }, { "code": "4128752000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uC11C\uAD6C", "dong": "\uC77C\uC0B02\uB3D9" }, { "code": "4128753000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uC11C\uAD6C", "dong": "\uC77C\uC0B03\uB3D9" }, { "code": "4128755000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uC11C\uAD6C", "dong": "\uC8FC\uC5FD1\uB3D9" }, { "code": "4128756000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uC11C\uAD6C", "dong": "\uC8FC\uC5FD2\uB3D9" }, { "code": "4128754500", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uC11C\uAD6C", "dong": "\uD0C4\uD6041\uB3D9" }, { "code": "4128754600", "province": "\uACBD\uAE30\uB3C4", "district": "\uACE0\uC591\uC2DC \uC77C\uC0B0\uC11C\uAD6C", "dong": "\uD0C4\uD6042\uB3D9" }, { "code": "4129052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACFC\uCC9C\uC2DC", "dong": "\uAC08\uD604\uB3D9" }, { "code": "4129055000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACFC\uCC9C\uC2DC", "dong": "\uACFC\uCC9C\uB3D9" }, { "code": "4129056000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACFC\uCC9C\uC2DC", "dong": "\uBB38\uC6D0\uB3D9" }, { "code": "4129053000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACFC\uCC9C\uC2DC", "dong": "\uBCC4\uC591\uB3D9" }, { "code": "4129054000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACFC\uCC9C\uC2DC", "dong": "\uBD80\uB9BC\uB3D9" }, { "code": "4129051500", "province": "\uACBD\uAE30\uB3C4", "district": "\uACFC\uCC9C\uC2DC", "dong": "\uC6D0\uBB38\uB3D9" }, { "code": "4129051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uACFC\uCC9C\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "4121051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uAD11\uBA851\uB3D9" }, { "code": "4121052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uAD11\uBA852\uB3D9" }, { "code": "4121054000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uAD11\uBA853\uB3D9" }, { "code": "4121055000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uAD11\uBA854\uB3D9" }, { "code": "4121056000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uAD11\uBA855\uB3D9" }, { "code": "4121057000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uAD11\uBA856\uB3D9" }, { "code": "4121058000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uAD11\uBA857\uB3D9" }, { "code": "4121064000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uC18C\uD5581\uB3D9" }, { "code": "4121065000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uC18C\uD5582\uB3D9" }, { "code": "4121065500", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uC77C\uC9C1\uB3D9" }, { "code": "4121059000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uCCA0\uC0B01\uB3D9" }, { "code": "4121060000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uCCA0\uC0B02\uB3D9" }, { "code": "4121061000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uCCA0\uC0B03\uB3D9" }, { "code": "4121062000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uCCA0\uC0B04\uB3D9" }, { "code": "4121063100", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uD558\uC5481\uB3D9" }, { "code": "4121063200", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uD558\uC5482\uB3D9" }, { "code": "4121063300", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uD558\uC5483\uB3D9" }, { "code": "4121063400", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uD558\uC5484\uB3D9" }, { "code": "4121066000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uBA85\uC2DC", "dong": "\uD559\uC628\uB3D9" }, { "code": "4161051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uC8FC\uC2DC", "dong": "\uACBD\uC548\uB3D9" }, { "code": "4161025900", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uC8FC\uC2DC", "dong": "\uACE4\uC9C0\uC554\uC74D" }, { "code": "4161056000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uC8FC\uC2DC", "dong": "\uAD11\uB0A81\uB3D9" }, { "code": "4161057000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uC8FC\uC2DC", "dong": "\uAD11\uB0A82\uB3D9" }, { "code": "4161035000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uC8FC\uC2DC", "dong": "\uB0A8\uC885\uBA74" }, { "code": "4161037000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uC8FC\uC2DC", "dong": "\uB0A8\uD55C\uC0B0\uC131\uBA74" }, { "code": "4161061000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uC8FC\uC2DC", "dong": "\uB2A5\uD3C9\uB3D9" }, { "code": "4161033000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uC8FC\uC2DC", "dong": "\uB3C4\uCC99\uBA74" }, { "code": "4161052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uC8FC\uC2DC", "dong": "\uC1A1\uC815\uB3D9" }, { "code": "4161060000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uC8FC\uC2DC", "dong": "\uC2E0\uD604\uB3D9" }, { "code": "4161054000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uC8FC\uC2DC", "dong": "\uC30D\uB839\uB3D9" }, { "code": "4161058000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uC8FC\uC2DC", "dong": "\uC624\uD3EC1\uB3D9" }, { "code": "4161059000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uC8FC\uC2DC", "dong": "\uC624\uD3EC2\uB3D9" }, { "code": "4161025300", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uC8FC\uC2DC", "dong": "\uCD08\uC6D4\uC74D" }, { "code": "4161055000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uC8FC\uC2DC", "dong": "\uD0C4\uBC8C\uB3D9" }, { "code": "4161034000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD11\uC8FC\uC2DC", "dong": "\uD1F4\uCD0C\uBA74" }, { "code": "4131051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD6C\uB9AC\uC2DC", "dong": "\uAC08\uB9E4\uB3D9" }, { "code": "4131054100", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD6C\uB9AC\uC2DC", "dong": "\uAD50\uBB381\uB3D9" }, { "code": "4131054200", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD6C\uB9AC\uC2DC", "dong": "\uAD50\uBB382\uB3D9" }, { "code": "4131052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD6C\uB9AC\uC2DC", "dong": "\uB3D9\uAD6C\uB3D9" }, { "code": "4131057000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD6C\uB9AC\uC2DC", "dong": "\uC218\uD0DD1\uB3D9" }, { "code": "4131058000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD6C\uB9AC\uC2DC", "dong": "\uC218\uD0DD2\uB3D9" }, { "code": "4131059000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD6C\uB9AC\uC2DC", "dong": "\uC218\uD0DD3\uB3D9" }, { "code": "4131053000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD6C\uB9AC\uC2DC", "dong": "\uC778\uCC3D\uB3D9" }, { "code": "4141062000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD70\uD3EC\uC2DC", "dong": "\uAD11\uC815\uB3D9" }, { "code": "4141051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD70\uD3EC\uC2DC", "dong": "\uAD70\uD3EC1\uB3D9" }, { "code": "4141052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD70\uD3EC\uC2DC", "dong": "\uAD70\uD3EC2\uB3D9" }, { "code": "4141060000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD70\uD3EC\uC2DC", "dong": "\uAD81\uB0B4\uB3D9" }, { "code": "4141056000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD70\uD3EC\uC2DC", "dong": "\uAE08\uC815\uB3D9" }, { "code": "4141061000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD70\uD3EC\uC2DC", "dong": "\uB300\uC57C\uB3D9" }, { "code": "4141054000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD70\uD3EC\uC2DC", "dong": "\uC0B0\uBCF81\uB3D9" }, { "code": "4141055000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD70\uD3EC\uC2DC", "dong": "\uC0B0\uBCF82\uB3D9" }, { "code": "4141063000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD70\uD3EC\uC2DC", "dong": "\uC1A1\uBD80\uB3D9" }, { "code": "4141059000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD70\uD3EC\uC2DC", "dong": "\uC218\uB9AC\uB3D9" }, { "code": "4141058000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD70\uD3EC\uC2DC", "dong": "\uC624\uAE08\uB3D9" }, { "code": "4141057000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAD70\uD3EC\uC2DC", "dong": "\uC7AC\uAD81\uB3D9" }, { "code": "4157025300", "province": "\uACBD\uAE30\uB3C4", "district": "\uAE40\uD3EC\uC2DC", "dong": "\uACE0\uCD0C\uC74D" }, { "code": "4157057000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAE40\uD3EC\uC2DC", "dong": "\uAD6C\uB798\uB3D9" }, { "code": "4157051500", "province": "\uACBD\uAE30\uB3C4", "district": "\uAE40\uD3EC\uC2DC", "dong": "\uAE40\uD3EC\uBCF8\uB3D9" }, { "code": "4157034000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAE40\uD3EC\uC2DC", "dong": "\uB300\uACF6\uBA74" }, { "code": "4157057500", "province": "\uACBD\uAE30\uB3C4", "district": "\uAE40\uD3EC\uC2DC", "dong": "\uB9C8\uC0B0\uB3D9" }, { "code": "4157054000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAE40\uD3EC\uC2DC", "dong": "\uC0AC\uC6B0\uB3D9" }, { "code": "4157025600", "province": "\uACBD\uAE30\uB3C4", "district": "\uAE40\uD3EC\uC2DC", "dong": "\uC591\uCD0C\uC74D" }, { "code": "4157058000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAE40\uD3EC\uC2DC", "dong": "\uC6B4\uC591\uB3D9" }, { "code": "4157035000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAE40\uD3EC\uC2DC", "dong": "\uC6D4\uACF6\uBA74" }, { "code": "4157056000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAE40\uD3EC\uC2DC", "dong": "\uC7A5\uAE30\uB3D9" }, { "code": "4157052500", "province": "\uACBD\uAE30\uB3C4", "district": "\uAE40\uD3EC\uC2DC", "dong": "\uC7A5\uAE30\uBCF8\uB3D9" }, { "code": "4157025000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAE40\uD3EC\uC2DC", "dong": "\uD1B5\uC9C4\uC74D" }, { "code": "4157055000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAE40\uD3EC\uC2DC", "dong": "\uD48D\uBB34\uB3D9" }, { "code": "4157036000", "province": "\uACBD\uAE30\uB3C4", "district": "\uAE40\uD3EC\uC2DC", "dong": "\uD558\uC131\uBA74" }, { "code": "4136053000", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uAE08\uACE1\uB3D9" }, { "code": "4136054500", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uB2E4\uC0B01\uB3D9" }, { "code": "4136056500", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uB2E4\uC0B02\uB3D9" }, { "code": "4136057000", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uBCC4\uB0B4\uB3D9" }, { "code": "4136031000", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uBCC4\uB0B4\uBA74" }, { "code": "4136034000", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uC218\uB3D9\uBA74" }, { "code": "4136054000", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uC591\uC815\uB3D9" }, { "code": "4136026200", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uC624\uB0A8\uC74D" }, { "code": "4136025000", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uC640\uBD80\uC74D" }, { "code": "4136036000", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uC870\uC548\uBA74" }, { "code": "4136025900", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uC9C4\uAC74\uC74D" }, { "code": "4136025300", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uC9C4\uC811\uC74D" }, { "code": "4136026500", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uD1F4\uACC4\uC6D0\uC74D" }, { "code": "4136052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uD3C9\uB0B4\uB3D9" }, { "code": "4136051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uD638\uD3C9\uB3D9" }, { "code": "4136025600", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uD654\uB3C4\uC74D" }, { "code": "4136025800", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uD654\uB3C4\uC74D\uB0A8\uBD80\uCD9C\uC7A5\uC18C" }, { "code": "4136025700", "province": "\uACBD\uAE30\uB3C4", "district": "\uB0A8\uC591\uC8FC\uC2DC", "dong": "\uD654\uB3C4\uC74D\uB3D9\uBD80\uCD9C\uC7A5\uC18C" }, { "code": "4125055000", "province": "\uACBD\uAE30\uB3C4", "district": "\uB3D9\uB450\uCC9C\uC2DC", "dong": "\uBCF4\uC0B0\uB3D9" }, { "code": "4125056500", "province": "\uACBD\uAE30\uB3C4", "district": "\uB3D9\uB450\uCC9C\uC2DC", "dong": "\uBD88\uD604\uB3D9" }, { "code": "4125060000", "province": "\uACBD\uAE30\uB3C4", "district": "\uB3D9\uB450\uCC9C\uC2DC", "dong": "\uC0C1\uD328\uB3D9" }, { "code": "4125051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uB3D9\uB450\uCC9C\uC2DC", "dong": "\uC0DD\uC5F01\uB3D9" }, { "code": "4125052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uB3D9\uB450\uCC9C\uC2DC", "dong": "\uC0DD\uC5F02\uB3D9" }, { "code": "4125058000", "province": "\uACBD\uAE30\uB3C4", "district": "\uB3D9\uB450\uCC9C\uC2DC", "dong": "\uC18C\uC694\uB3D9" }, { "code": "4125056600", "province": "\uACBD\uAE30\uB3C4", "district": "\uB3D9\uB450\uCC9C\uC2DC", "dong": "\uC1A1\uB0B4\uB3D9" }, { "code": "4125053500", "province": "\uACBD\uAE30\uB3C4", "district": "\uB3D9\uB450\uCC9C\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "4119457000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC18C\uC0AC\uAD6C", "dong": "\uAD34\uC548\uB3D9" }, { "code": "4119455000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC18C\uC0AC\uAD6C", "dong": "\uBC94\uBC15\uB3D9" }, { "code": "4119454000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC18C\uC0AC\uAD6C", "dong": "\uC18C\uC0AC\uBCF81\uB3D9" }, { "code": "4119453000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC18C\uC0AC\uAD6C", "dong": "\uC18C\uC0AC\uBCF8\uB3D9" }, { "code": "4119459000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC18C\uC0AC\uAD6C", "dong": "\uC1A1\uB0B41\uB3D9" }, { "code": "4119460000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC18C\uC0AC\uAD6C", "dong": "\uC1A1\uB0B42\uB3D9" }, { "code": "4119451000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC18C\uC0AC\uAD6C", "dong": "\uC2EC\uACE1\uBCF81\uB3D9" }, { "code": "4119452000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC18C\uC0AC\uAD6C", "dong": "\uC2EC\uACE1\uBCF8\uB3D9" }, { "code": "4119458000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC18C\uC0AC\uAD6C", "dong": "\uC5ED\uACE13\uB3D9" }, { "code": "4119456000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC18C\uC0AC\uAD6C", "dong": "\uC625\uAE38\uB3D9" }, { "code": "4119655000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC624\uC815\uAD6C", "dong": "\uACE0\uAC151\uB3D9" }, { "code": "4119654000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC624\uC815\uAD6C", "dong": "\uACE0\uAC15\uBCF8\uB3D9" }, { "code": "4119651000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC624\uC815\uAD6C", "dong": "\uC131\uACE1\uB3D9" }, { "code": "4119657000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC624\uC815\uAD6C", "dong": "\uC2E0\uD765\uB3D9" }, { "code": "4119656000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC624\uC815\uAD6C", "dong": "\uC624\uC815\uB3D9" }, { "code": "4119652000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC624\uC815\uAD6C", "dong": "\uC6D0\uC8851\uB3D9" }, { "code": "4119653000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC624\uC815\uAD6C", "dong": "\uC6D0\uC8852\uB3D9" }, { "code": "4119260000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uB3C4\uB2F9\uB3D9" }, { "code": "4119268000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC0C11\uB3D9" }, { "code": "4119269000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC0C12\uB3D9" }, { "code": "4119270000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC0C13\uB3D9" }, { "code": "4119267000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC0C1\uB3D9" }, { "code": "4119256000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC18C\uC0AC\uB3D9" }, { "code": "4119251000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC2EC\uACE11\uB3D9" }, { "code": "4119252000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC2EC\uACE12\uB3D9" }, { "code": "4119253000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC2EC\uACE13\uB3D9" }, { "code": "4119261000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC57D\uB300\uB3D9" }, { "code": "4119257000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC5ED\uACE11\uB3D9" }, { "code": "4119258000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC5ED\uACE12\uB3D9" }, { "code": "4119254000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC6D0\uBBF81\uB3D9" }, { "code": "4119255000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC6D0\uBBF82\uB3D9" }, { "code": "4119263000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC9111\uB3D9" }, { "code": "4119264000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC9112\uB3D9" }, { "code": "4119265000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC9113\uB3D9" }, { "code": "4119266000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC9114\uB3D9" }, { "code": "4119262000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uC911\uB3D9" }, { "code": "4119259000", "province": "\uACBD\uAE30\uB3C4", "district": "\uBD80\uCC9C\uC2DC \uC6D0\uBBF8\uAD6C", "dong": "\uCD98\uC758\uB3D9" }, { "code": "4113566500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uAD6C\uBBF81\uB3D9" }, { "code": "4113567000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uAD6C\uBBF8\uB3D9" }, { "code": "4113566200", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uAE08\uACE1\uB3D9" }, { "code": "4113565700", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uBC31\uD604\uB3D9" }, { "code": "4113551000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uBD84\uB2F9\uB3D9" }, { "code": "4113565500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uC0BC\uD3C9\uB3D9" }, { "code": "4113558000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uC11C\uD6041\uB3D9" }, { "code": "4113559000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uC11C\uD6042\uB3D9" }, { "code": "4113552000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uC218\uB0B41\uB3D9" }, { "code": "4113553000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uC218\uB0B42\uB3D9" }, { "code": "4113554000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uC218\uB0B43\uB3D9" }, { "code": "4113562000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uC57C\uD0D11\uB3D9" }, { "code": "4113563000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uC57C\uD0D12\uB3D9" }, { "code": "4113564000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uC57C\uD0D13\uB3D9" }, { "code": "4113568000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uC6B4\uC911\uB3D9" }, { "code": "4113560000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uC774\uB9E41\uB3D9" }, { "code": "4113561000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uC774\uB9E42\uB3D9" }, { "code": "4113555000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uC815\uC7901\uB3D9" }, { "code": "4113556000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uC815\uC7902\uB3D9" }, { "code": "4113557000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uC815\uC7903\uB3D9" }, { "code": "4113554500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uC815\uC790\uB3D9" }, { "code": "4113565000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uBD84\uB2F9\uAD6C", "dong": "\uD310\uAD50\uB3D9" }, { "code": "4113164000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uACE0\uB4F1\uB3D9" }, { "code": "4113159000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uB2E8\uB300\uB3D9" }, { "code": "4113162000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uBCF5\uC815\uB3D9" }, { "code": "4113160000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uC0B0\uC131\uB3D9" }, { "code": "4113157000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uC218\uC9C41\uB3D9" }, { "code": "4113158000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uC218\uC9C42\uB3D9" }, { "code": "4113165000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uC2DC\uD765\uB3D9" }, { "code": "4113163000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uC2E0\uCD0C\uB3D9" }, { "code": "4113151000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uC2E0\uD7651\uB3D9" }, { "code": "4113152000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uC2E0\uD7652\uB3D9" }, { "code": "4113153000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uC2E0\uD7653\uB3D9" }, { "code": "4113161000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uC591\uC9C0\uB3D9" }, { "code": "4113162500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uC704\uB840\uB3D9" }, { "code": "4113154000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uD0DC\uD3C91\uB3D9" }, { "code": "4113155000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uD0DC\uD3C92\uB3D9" }, { "code": "4113156000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uD0DC\uD3C93\uB3D9" }, { "code": "4113156100", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC218\uC815\uAD6C", "dong": "\uD0DC\uD3C94\uB3D9" }, { "code": "4113353000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC911\uC6D0\uAD6C", "dong": "\uAE08\uAD111\uB3D9" }, { "code": "4113354000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC911\uC6D0\uAD6C", "dong": "\uAE08\uAD112\uB3D9" }, { "code": "4113367000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC911\uC6D0\uAD6C", "dong": "\uB3C4\uCD0C\uB3D9" }, { "code": "4113357000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC911\uC6D0\uAD6C", "dong": "\uC0C1\uB300\uC6D01\uB3D9" }, { "code": "4113358000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC911\uC6D0\uAD6C", "dong": "\uC0C1\uB300\uC6D02\uB3D9" }, { "code": "4113359000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC911\uC6D0\uAD6C", "dong": "\uC0C1\uB300\uC6D03\uB3D9" }, { "code": "4113351000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC911\uC6D0\uAD6C", "dong": "\uC131\uB0A8\uB3D9" }, { "code": "4113355000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC911\uC6D0\uAD6C", "dong": "\uC740\uD5891\uB3D9" }, { "code": "4113356000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC911\uC6D0\uAD6C", "dong": "\uC740\uD5892\uB3D9" }, { "code": "4113352500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC911\uC6D0\uAD6C", "dong": "\uC911\uC559\uB3D9" }, { "code": "4113366000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC131\uB0A8\uC2DC \uC911\uC6D0\uAD6C", "dong": "\uD558\uB300\uC6D0\uB3D9" }, { "code": "4111369000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uAD8C\uC120\uAD6C", "dong": "\uACE1\uC120\uB3D9" }, { "code": "4111365000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uAD8C\uC120\uAD6C", "dong": "\uAD6C\uC6B4\uB3D9" }, { "code": "4111367000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uAD8C\uC120\uAD6C", "dong": "\uAD8C\uC1201\uB3D9" }, { "code": "4111368000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uAD8C\uC120\uAD6C", "dong": "\uAD8C\uC1202\uB3D9" }, { "code": "4111366200", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uAD8C\uC120\uAD6C", "dong": "\uAE08\uACE1\uB3D9" }, { "code": "4111356000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uAD8C\uC120\uAD6C", "dong": "\uC11C\uB454\uB3D9" }, { "code": "4111352000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uAD8C\uC120\uAD6C", "dong": "\uC138\uB9581\uB3D9" }, { "code": "4111353000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uAD8C\uC120\uAD6C", "dong": "\uC138\uB9582\uB3D9" }, { "code": "4111354000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uAD8C\uC120\uAD6C", "dong": "\uC138\uB9583\uB3D9" }, { "code": "4111370000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uAD8C\uC120\uAD6C", "dong": "\uC785\uBD81\uB3D9" }, { "code": "4111355000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uAD8C\uC120\uAD6C", "dong": "\uD3C9\uB3D9" }, { "code": "4111366400", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uAD8C\uC120\uAD6C", "dong": "\uD638\uB9E4\uC2E4\uB3D9" }, { "code": "4111760000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC601\uD1B5\uAD6C", "dong": "\uAD11\uAD501\uB3D9" }, { "code": "4111761000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC601\uD1B5\uAD6C", "dong": "\uAD11\uAD502\uB3D9" }, { "code": "4111759300", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC601\uD1B5\uAD6C", "dong": "\uB9DD\uD3EC1\uB3D9" }, { "code": "4111759600", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC601\uD1B5\uAD6C", "dong": "\uB9DD\uD3EC2\uB3D9" }, { "code": "4111751000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC601\uD1B5\uAD6C", "dong": "\uB9E4\uD0C41\uB3D9" }, { "code": "4111752000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC601\uD1B5\uAD6C", "dong": "\uB9E4\uD0C42\uB3D9" }, { "code": "4111753000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC601\uD1B5\uAD6C", "dong": "\uB9E4\uD0C43\uB3D9" }, { "code": "4111754000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC601\uD1B5\uAD6C", "dong": "\uB9E4\uD0C44\uB3D9" }, { "code": "4111757000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC601\uD1B5\uAD6C", "dong": "\uC601\uD1B51\uB3D9" }, { "code": "4111758000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC601\uD1B5\uAD6C", "dong": "\uC601\uD1B52\uB3D9" }, { "code": "4111758500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC601\uD1B5\uAD6C", "dong": "\uC601\uD1B53\uB3D9" }, { "code": "4111755000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC601\uD1B5\uAD6C", "dong": "\uC6D0\uCC9C\uB3D9" }, { "code": "4111159100", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC7A5\uC548\uAD6C", "dong": "\uC1A1\uC8FD\uB3D9" }, { "code": "4111160000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC7A5\uC548\uAD6C", "dong": "\uC5F0\uBB34\uB3D9" }, { "code": "4111158000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC7A5\uC548\uAD6C", "dong": "\uC601\uD654\uB3D9" }, { "code": "4111156600", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC7A5\uC548\uAD6C", "dong": "\uC728\uCC9C\uB3D9" }, { "code": "4111157100", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC7A5\uC548\uAD6C", "dong": "\uC815\uC7901\uB3D9" }, { "code": "4111157200", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC7A5\uC548\uAD6C", "dong": "\uC815\uC7902\uB3D9" }, { "code": "4111157300", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC7A5\uC548\uAD6C", "dong": "\uC815\uC7903\uB3D9" }, { "code": "4111159700", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC7A5\uC548\uAD6C", "dong": "\uC870\uC6D01\uB3D9" }, { "code": "4111159800", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC7A5\uC548\uAD6C", "dong": "\uC870\uC6D02\uB3D9" }, { "code": "4111156000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uC7A5\uC548\uAD6C", "dong": "\uD30C\uC7A5\uB3D9" }, { "code": "4111567000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uD314\uB2EC\uAD6C", "dong": "\uACE0\uB4F1\uB3D9" }, { "code": "4111565000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uD314\uB2EC\uAD6C", "dong": "\uB9E4\uAD50\uB3D9" }, { "code": "4111566000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uD314\uB2EC\uAD6C", "dong": "\uB9E4\uC0B0\uB3D9" }, { "code": "4111571000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uD314\uB2EC\uAD6C", "dong": "\uC6B0\uB9CC1\uB3D9" }, { "code": "4111572000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uD314\uB2EC\uAD6C", "dong": "\uC6B0\uB9CC2\uB3D9" }, { "code": "4111573000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uD314\uB2EC\uAD6C", "dong": "\uC778\uACC4\uB3D9" }, { "code": "4111570000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uD314\uB2EC\uAD6C", "dong": "\uC9C0\uB3D9" }, { "code": "4111574000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uD314\uB2EC\uAD6C", "dong": "\uD589\uAD81\uB3D9" }, { "code": "4111568000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uD314\uB2EC\uAD6C", "dong": "\uD654\uC11C1\uB3D9" }, { "code": "4111569000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC218\uC6D0\uC2DC \uD314\uB2EC\uAD6C", "dong": "\uD654\uC11C2\uB3D9" }, { "code": "4139065000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uAC70\uBD81\uC12C\uB3D9" }, { "code": "4139062100", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uACFC\uB9BC\uB3D9" }, { "code": "4139058100", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uAD70\uC790\uB3D9" }, { "code": "4139064000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uB2A5\uACE1\uB3D9" }, { "code": "4139051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uB300\uC57C\uB3D9" }, { "code": "4139055000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uB9E4\uD654\uB3D9" }, { "code": "4139057000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uBAA9\uAC10\uB3D9" }, { "code": "4139059600", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uBC30\uACE71\uB3D9" }, { "code": "4139059700", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uBC30\uACE72\uB3D9" }, { "code": "4139052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uC2E0\uCC9C\uB3D9" }, { "code": "4139053100", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uC2E0\uD604\uB3D9" }, { "code": "4139063000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uC5F0\uC131\uB3D9" }, { "code": "4139058200", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uC6D4\uACF6\uB3D9" }, { "code": "4139054000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uC740\uD589\uB3D9" }, { "code": "4139063100", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uC7A5\uACE1\uB3D9" }, { "code": "4139059100", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uC815\uC6551\uB3D9" }, { "code": "4139059200", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uC815\uC6552\uB3D9" }, { "code": "4139059300", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uC815\uC6553\uB3D9" }, { "code": "4139059400", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uC815\uC6554\uB3D9" }, { "code": "4139058900", "province": "\uACBD\uAE30\uB3C4", "district": "\uC2DC\uD765\uC2DC", "dong": "\uC815\uC655\uBCF8\uB3D9" }, { "code": "4127352500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uB2E8\uC6D0\uAD6C", "dong": "\uACE0\uC794\uB3D9" }, { "code": "4127361000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uB2E8\uC6D0\uAD6C", "dong": "\uB300\uBD80\uB3D9" }, { "code": "4127355500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uB2E8\uC6D0\uAD6C", "dong": "\uBC31\uC6B4\uB3D9" }, { "code": "4127358000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uB2E8\uC6D0\uAD6C", "dong": "\uC120\uBD801\uB3D9" }, { "code": "4127359000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uB2E8\uC6D0\uAD6C", "dong": "\uC120\uBD802\uB3D9" }, { "code": "4127360000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uB2E8\uC6D0\uAD6C", "dong": "\uC120\uBD803\uB3D9" }, { "code": "4127356500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uB2E8\uC6D0\uAD6C", "dong": "\uC2E0\uAE38\uB3D9" }, { "code": "4127351000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uB2E8\uC6D0\uAD6C", "dong": "\uC640\uB3D9" }, { "code": "4127354500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uB2E8\uC6D0\uAD6C", "dong": "\uC6D0\uACE1\uB3D9" }, { "code": "4127353200", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uB2E8\uC6D0\uAD6C", "dong": "\uC911\uC559\uB3D9" }, { "code": "4127357000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uB2E8\uC6D0\uAD6C", "dong": "\uCD08\uC9C0\uB3D9" }, { "code": "4127353500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uB2E8\uC6D0\uAD6C", "dong": "\uD638\uC218\uB3D9" }, { "code": "4127160000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uC0C1\uB85D\uAD6C", "dong": "\uBC18\uC6D4\uB3D9" }, { "code": "4127154000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uC0C1\uB85D\uAD6C", "dong": "\uBCF8\uC6241\uB3D9" }, { "code": "4127155000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uC0C1\uB85D\uAD6C", "dong": "\uBCF8\uC6242\uB3D9" }, { "code": "4127156000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uC0C1\uB85D\uAD6C", "dong": "\uBCF8\uC6243\uB3D9" }, { "code": "4127157000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uC0C1\uB85D\uAD6C", "dong": "\uBD80\uACE1\uB3D9" }, { "code": "4127152500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uC0C1\uB85D\uAD6C", "dong": "\uC0AC\uB3D9" }, { "code": "4127153200", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uC0C1\uB85D\uAD6C", "dong": "\uC0AC\uC774\uB3D9" }, { "code": "4127159000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uC0C1\uB85D\uAD6C", "dong": "\uC131\uD3EC\uB3D9" }, { "code": "4127161000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uC0C1\uB85D\uAD6C", "dong": "\uC548\uC0B0\uB3D9" }, { "code": "4127158000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uC0C1\uB85D\uAD6C", "dong": "\uC6D4\uD53C\uB3D9" }, { "code": "4127151500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uC0C1\uB85D\uAD6C", "dong": "\uC774\uB3D9" }, { "code": "4127151000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uC0C1\uB85D\uAD6C", "dong": "\uC77C\uB3D9" }, { "code": "4127153700", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC0B0\uC2DC \uC0C1\uB85D\uAD6C", "dong": "\uD574\uC591\uB3D9" }, { "code": "4155042000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC131\uC2DC", "dong": "\uACE0\uC0BC\uBA74" }, { "code": "4155025000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC131\uC2DC", "dong": "\uACF5\uB3C4\uC74D" }, { "code": "4155032000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC131\uC2DC", "dong": "\uAE08\uAD11\uBA74" }, { "code": "4155035000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC131\uC2DC", "dong": "\uB300\uB355\uBA74" }, { "code": "4155034000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC131\uC2DC", "dong": "\uBBF8\uC591\uBA74" }, { "code": "4155031000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC131\uC2DC", "dong": "\uBCF4\uAC1C\uBA74" }, { "code": "4155041000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC131\uC2DC", "dong": "\uC0BC\uC8FD\uBA74" }, { "code": "4155033000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC131\uC2DC", "dong": "\uC11C\uC6B4\uBA74" }, { "code": "4155051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC131\uC2DC", "dong": "\uC548\uC1311\uB3D9" }, { "code": "4155052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC131\uC2DC", "dong": "\uC548\uC1312\uB3D9" }, { "code": "4155053000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC131\uC2DC", "dong": "\uC548\uC1313\uB3D9" }, { "code": "4155036000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC131\uC2DC", "dong": "\uC591\uC131\uBA74" }, { "code": "4155038000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC131\uC2DC", "dong": "\uC6D0\uACE1\uBA74" }, { "code": "4155039000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC131\uC2DC", "dong": "\uC77C\uC8FD\uBA74" }, { "code": "4155040000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC131\uC2DC", "dong": "\uC8FD\uC0B0\uBA74" }, { "code": "4117363000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uAC08\uC0B0\uB3D9" }, { "code": "4117355200", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uAD00\uC591\uB3D9" }, { "code": "4117357800", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uADC0\uC778\uB3D9" }, { "code": "4117354600", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uB2EC\uC548\uB3D9" }, { "code": "4117361000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uBC94\uACC4\uB3D9" }, { "code": "4117356600", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uBD80\uB9BC\uB3D9" }, { "code": "4117354000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uBD80\uD765\uB3D9" }, { "code": "4117351000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uBE44\uC0B01\uB3D9" }, { "code": "4117352000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uBE44\uC0B02\uB3D9" }, { "code": "4117353000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uBE44\uC0B03\uB3D9" }, { "code": "4117362000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uC2E0\uCD0C\uB3D9" }, { "code": "4117355900", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uC778\uB355\uC6D0\uB3D9" }, { "code": "4117357600", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uD3C9\uC548\uB3D9" }, { "code": "4117357000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uD3C9\uCD0C\uB3D9" }, { "code": "4117358000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uD638\uACC41\uB3D9" }, { "code": "4117359000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uD638\uACC42\uB3D9" }, { "code": "4117360000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB3D9\uC548\uAD6C", "dong": "\uD638\uACC43\uB3D9" }, { "code": "4117158200", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB9CC\uC548\uAD6C", "dong": "\uBA85\uD559\uB3D9" }, { "code": "4117164000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB9CC\uC548\uAD6C", "dong": "\uBC15\uB2EC\uB3D9" }, { "code": "4117158300", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB9CC\uC548\uAD6C", "dong": "\uBCD1\uBAA9\uC548\uB3D9" }, { "code": "4117159000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB9CC\uC548\uAD6C", "dong": "\uC11D\uC2181\uB3D9" }, { "code": "4117160000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB9CC\uC548\uAD6C", "dong": "\uC11D\uC2182\uB3D9" }, { "code": "4117151000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB9CC\uC548\uAD6C", "dong": "\uC548\uC5911\uB3D9" }, { "code": "4117152000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB9CC\uC548\uAD6C", "dong": "\uC548\uC5912\uB3D9" }, { "code": "4117153000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB9CC\uC548\uAD6C", "dong": "\uC548\uC5913\uB3D9" }, { "code": "4117154000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB9CC\uC548\uAD6C", "dong": "\uC548\uC5914\uB3D9" }, { "code": "4117155000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB9CC\uC548\uAD6C", "dong": "\uC548\uC5915\uB3D9" }, { "code": "4117156000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB9CC\uC548\uAD6C", "dong": "\uC548\uC5916\uB3D9" }, { "code": "4117157000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB9CC\uC548\uAD6C", "dong": "\uC548\uC5917\uB3D9" }, { "code": "4117161100", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB9CC\uC548\uAD6C", "dong": "\uCDA9\uD6C8\uB3D9" }, { "code": "4117165000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC548\uC591\uC2DC \uB9CC\uC548\uAD6C", "dong": "\uD638\uD604\uB3D9" }, { "code": "4163033000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uC8FC\uC2DC", "dong": "\uAD11\uC801\uBA74" }, { "code": "4163032000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uC8FC\uC2DC", "dong": "\uB0A8\uBA74" }, { "code": "4163025000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uC8FC\uC2DC", "dong": "\uBC31\uC11D\uC74D" }, { "code": "4163051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uC8FC\uC2DC", "dong": "\uC591\uC8FC1\uB3D9" }, { "code": "4163052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uC8FC\uC2DC", "dong": "\uC591\uC8FC2\uB3D9" }, { "code": "4163057000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uC8FC\uC2DC", "dong": "\uC625\uC8151\uB3D9" }, { "code": "4163058000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uC8FC\uC2DC", "dong": "\uC625\uC8152\uB3D9" }, { "code": "4163031000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uC8FC\uC2DC", "dong": "\uC740\uD604\uBA74" }, { "code": "4163034000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uC8FC\uC2DC", "dong": "\uC7A5\uD765\uBA74" }, { "code": "4163053000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uC8FC\uC2DC", "dong": "\uD68C\uCC9C1\uB3D9" }, { "code": "4163054000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uC8FC\uC2DC", "dong": "\uD68C\uCC9C2\uB3D9" }, { "code": "4163055000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uC8FC\uC2DC", "dong": "\uD68C\uCC9C3\uB3D9" }, { "code": "4183031000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uD3C9\uAD70", "dong": "\uAC15\uC0C1\uBA74" }, { "code": "4183032000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uD3C9\uAD70", "dong": "\uAC15\uD558\uBA74" }, { "code": "4183041000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uD3C9\uAD70", "dong": "\uAC1C\uAD70\uBA74" }, { "code": "4183036000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uD3C9\uAD70", "dong": "\uB2E8\uC6D4\uBA74" }, { "code": "4183035000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uD3C9\uAD70", "dong": "\uC11C\uC885\uBA74" }, { "code": "4183038000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uD3C9\uAD70", "dong": "\uC591\uB3D9\uBA74" }, { "code": "4183033000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uD3C9\uAD70", "dong": "\uC591\uC11C\uBA74" }, { "code": "4183025000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uD3C9\uAD70", "dong": "\uC591\uD3C9\uC74D" }, { "code": "4183034000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uD3C9\uAD70", "dong": "\uC625\uCC9C\uBA74" }, { "code": "4183040000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uD3C9\uAD70", "dong": "\uC6A9\uBB38\uBA74" }, { "code": "4183039500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uD3C9\uAD70", "dong": "\uC9C0\uD3C9\uBA74" }, { "code": "4183037000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC591\uD3C9\uAD70", "dong": "\uCCAD\uC6B4\uBA74" }, { "code": "4167025000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5EC\uC8FC\uC2DC", "dong": "\uAC00\uB0A8\uC74D" }, { "code": "4167037000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5EC\uC8FC\uC2DC", "dong": "\uAC15\uCC9C\uBA74" }, { "code": "4167033000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5EC\uC8FC\uC2DC", "dong": "\uAE08\uC0AC\uBA74" }, { "code": "4167035000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5EC\uC8FC\uC2DC", "dong": "\uB300\uC2E0\uBA74" }, { "code": "4167036000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5EC\uC8FC\uC2DC", "dong": "\uBD81\uB0B4\uBA74" }, { "code": "4167038000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5EC\uC8FC\uC2DC", "dong": "\uC0B0\uBD81\uBA74" }, { "code": "4167034500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5EC\uC8FC\uC2DC", "dong": "\uC138\uC885\uB300\uC655\uBA74" }, { "code": "4167051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5EC\uC8FC\uC2DC", "dong": "\uC5EC\uD765\uB3D9" }, { "code": "4167053000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5EC\uC8FC\uC2DC", "dong": "\uC624\uD559\uB3D9" }, { "code": "4167031000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5EC\uC8FC\uC2DC", "dong": "\uC810\uB3D9\uBA74" }, { "code": "4167052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5EC\uC8FC\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "4167032000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5EC\uC8FC\uC2DC", "dong": "\uD765\uCC9C\uBA74" }, { "code": "4180031000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5F0\uCC9C\uAD70", "dong": "\uAD70\uB0A8\uBA74" }, { "code": "4180034000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5F0\uCC9C\uAD70", "dong": "\uBBF8\uC0B0\uBA74" }, { "code": "4180033000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5F0\uCC9C\uAD70", "dong": "\uBC31\uD559\uBA74" }, { "code": "4180036000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5F0\uCC9C\uAD70", "dong": "\uC2E0\uC11C\uBA74" }, { "code": "4180025000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5F0\uCC9C\uAD70", "dong": "\uC5F0\uCC9C\uC74D" }, { "code": "4180035000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5F0\uCC9C\uAD70", "dong": "\uC655\uC9D5\uBA74" }, { "code": "4180038000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5F0\uCC9C\uAD70", "dong": "\uC7A5\uB0A8\uBA74" }, { "code": "4180025300", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5F0\uCC9C\uAD70", "dong": "\uC804\uACE1\uC74D" }, { "code": "4180037000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5F0\uCC9C\uAD70", "dong": "\uC911\uBA74" }, { "code": "4180032000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC5F0\uCC9C\uAD70", "dong": "\uCCAD\uC0B0\uBA74" }, { "code": "4137053000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC624\uC0B0\uC2DC", "dong": "\uB0A8\uCD0C\uB3D9" }, { "code": "4137052300", "province": "\uACBD\uAE30\uB3C4", "district": "\uC624\uC0B0\uC2DC", "dong": "\uB300\uC6D01\uB3D9" }, { "code": "4137052600", "province": "\uACBD\uAE30\uB3C4", "district": "\uC624\uC0B0\uC2DC", "dong": "\uB300\uC6D02\uB3D9" }, { "code": "4137055000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC624\uC0B0\uC2DC", "dong": "\uC138\uB9C8\uB3D9" }, { "code": "4137054300", "province": "\uACBD\uAE30\uB3C4", "district": "\uC624\uC0B0\uC2DC", "dong": "\uC2E0\uC7A51\uB3D9" }, { "code": "4137054600", "province": "\uACBD\uAE30\uB3C4", "district": "\uC624\uC0B0\uC2DC", "dong": "\uC2E0\uC7A52\uB3D9" }, { "code": "4137051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC624\uC0B0\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "4137056000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC624\uC0B0\uC2DC", "dong": "\uCD08\uD3C9\uB3D9" }, { "code": "4146352000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uAE30\uD765\uAD6C", "dong": "\uAD6C\uAC08\uB3D9" }, { "code": "4146356000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uAE30\uD765\uAD6C", "dong": "\uAD6C\uC131\uB3D9" }, { "code": "4146354000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uAE30\uD765\uAD6C", "dong": "\uAE30\uD765\uB3D9" }, { "code": "4146357200", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uAE30\uD765\uAD6C", "dong": "\uB3D9\uBC311\uB3D9" }, { "code": "4146357500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uAE30\uD765\uAD6C", "dong": "\uB3D9\uBC312\uB3D9" }, { "code": "4146357700", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uAE30\uD765\uAD6C", "dong": "\uB3D9\uBC313\uB3D9" }, { "code": "4146357000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uAE30\uD765\uAD6C", "dong": "\uB9C8\uBD81\uB3D9" }, { "code": "4146353500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uAE30\uD765\uAD6C", "dong": "\uBCF4\uB77C\uB3D9" }, { "code": "4146359000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uAE30\uD765\uAD6C", "dong": "\uBCF4\uC815\uB3D9" }, { "code": "4146353000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uAE30\uD765\uAD6C", "dong": "\uC0C1\uAC08\uB3D9" }, { "code": "4146358600", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uAE30\uD765\uAD6C", "dong": "\uC0C1\uD558\uB3D9" }, { "code": "4146355000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uAE30\uD765\uAD6C", "dong": "\uC11C\uB18D\uB3D9" }, { "code": "4146351000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uAE30\uD765\uAD6C", "dong": "\uC2E0\uAC08\uB3D9" }, { "code": "4146351600", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uAE30\uD765\uAD6C", "dong": "\uC601\uB3551\uB3D9" }, { "code": "4146351700", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uAE30\uD765\uAD6C", "dong": "\uC601\uB3552\uB3D9" }, { "code": "4146556000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uC218\uC9C0\uAD6C", "dong": "\uB3D9\uCC9C\uB3D9" }, { "code": "4146557000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uC218\uC9C0\uAD6C", "dong": "\uC0C1\uD6041\uB3D9" }, { "code": "4146558000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uC218\uC9C0\uAD6C", "dong": "\uC0C1\uD6042\uB3D9" }, { "code": "4146558500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uC218\uC9C0\uAD6C", "dong": "\uC0C1\uD6043\uB3D9" }, { "code": "4146559000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uC218\uC9C0\uAD6C", "dong": "\uC131\uBCF5\uB3D9" }, { "code": "4146553000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uC218\uC9C0\uAD6C", "dong": "\uC2E0\uBD09\uB3D9" }, { "code": "4146554000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uC218\uC9C0\uAD6C", "dong": "\uC8FD\uC8041\uB3D9" }, { "code": "4146555000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uC218\uC9C0\uAD6C", "dong": "\uC8FD\uC8042\uB3D9" }, { "code": "4146555500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uC218\uC9C0\uAD6C", "dong": "\uC8FD\uC8043\uB3D9" }, { "code": "4146551000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uC218\uC9C0\uAD6C", "dong": "\uD48D\uB355\uCC9C1\uB3D9" }, { "code": "4146552000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uC218\uC9C0\uAD6C", "dong": "\uD48D\uB355\uCC9C2\uB3D9" }, { "code": "4146125900", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uCC98\uC778\uAD6C", "dong": "\uB0A8\uC0AC\uC74D" }, { "code": "4146154000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uCC98\uC778\uAD6C", "dong": "\uB3D9\uBD80\uB3D9" }, { "code": "4146125300", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uCC98\uC778\uAD6C", "dong": "\uBAA8\uD604\uC74D" }, { "code": "4146135000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uCC98\uC778\uAD6C", "dong": "\uBC31\uC554\uBA74" }, { "code": "4146152600", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uCC98\uC778\uAD6C", "dong": "\uC0BC\uAC00\uB3D9" }, { "code": "4146126200", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uCC98\uC778\uAD6C", "dong": "\uC591\uC9C0\uC74D" }, { "code": "4146152500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uCC98\uC778\uAD6C", "dong": "\uC5ED\uBD81\uB3D9" }, { "code": "4146134000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uCC98\uC778\uAD6C", "dong": "\uC6D0\uC0BC\uBA74" }, { "code": "4146153500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uCC98\uC778\uAD6C", "dong": "\uC720\uB9BC1\uB3D9" }, { "code": "4146153600", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uCC98\uC778\uAD6C", "dong": "\uC720\uB9BC2\uB3D9" }, { "code": "4146125600", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uCC98\uC778\uAD6C", "dong": "\uC774\uB3D9\uC74D" }, { "code": "4146151000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uCC98\uC778\uAD6C", "dong": "\uC911\uC559\uB3D9" }, { "code": "4146125000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC6A9\uC778\uC2DC \uCC98\uC778\uAD6C", "dong": "\uD3EC\uACE1\uC74D" }, { "code": "4143051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC655\uC2DC", "dong": "\uACE0\uCC9C\uB3D9" }, { "code": "4143054000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC655\uC2DC", "dong": "\uB0B4\uC1901\uB3D9" }, { "code": "4143055000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC655\uC2DC", "dong": "\uB0B4\uC1902\uB3D9" }, { "code": "4143052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC655\uC2DC", "dong": "\uBD80\uACE1\uB3D9" }, { "code": "4143053000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC655\uC2DC", "dong": "\uC624\uC804\uB3D9" }, { "code": "4143056000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC655\uC2DC", "dong": "\uCCAD\uACC4\uB3D9" }, { "code": "4115059500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC815\uBD80\uC2DC", "dong": "\uAC00\uB2A5\uB3D9" }, { "code": "4115063000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC815\uBD80\uC2DC", "dong": "\uACE0\uC0B0\uB3D9" }, { "code": "4115062000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC815\uBD80\uC2DC", "dong": "\uB179\uC591\uB3D9" }, { "code": "4115057300", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC815\uBD80\uC2DC", "dong": "\uC1A1\uC0B01\uB3D9" }, { "code": "4115057600", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC815\uBD80\uC2DC", "dong": "\uC1A1\uC0B02\uB3D9" }, { "code": "4115057800", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC815\uBD80\uC2DC", "dong": "\uC1A1\uC0B03\uB3D9" }, { "code": "4115056700", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC815\uBD80\uC2DC", "dong": "\uC2E0\uACE11\uB3D9" }, { "code": "4115056800", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC815\uBD80\uC2DC", "dong": "\uC2E0\uACE12\uB3D9" }, { "code": "4115051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC815\uBD80\uC2DC", "dong": "\uC758\uC815\uBD801\uB3D9" }, { "code": "4115052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC815\uBD80\uC2DC", "dong": "\uC758\uC815\uBD802\uB3D9" }, { "code": "4115058000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC815\uBD80\uC2DC", "dong": "\uC790\uAE08\uB3D9" }, { "code": "4115056100", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC815\uBD80\uC2DC", "dong": "\uC7A5\uC554\uB3D9" }, { "code": "4115054500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC815\uBD80\uC2DC", "dong": "\uD638\uC6D01\uB3D9" }, { "code": "4115055500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC815\uBD80\uC2DC", "dong": "\uD638\uC6D02\uB3D9" }, { "code": "4115061500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC758\uC815\uBD80\uC2DC", "dong": "\uD765\uC120\uB3D9" }, { "code": "4150053000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC774\uCC9C\uC2DC", "dong": "\uAD00\uACE0\uB3D9" }, { "code": "4150035000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC774\uCC9C\uC2DC", "dong": "\uB300\uC6D4\uBA74" }, { "code": "4150034000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC774\uCC9C\uC2DC", "dong": "\uB9C8\uC7A5\uBA74" }, { "code": "4150036000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC774\uCC9C\uC2DC", "dong": "\uBAA8\uAC00\uBA74" }, { "code": "4150032000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC774\uCC9C\uC2DC", "dong": "\uBC31\uC0AC\uBA74" }, { "code": "4150025300", "province": "\uACBD\uAE30\uB3C4", "district": "\uC774\uCC9C\uC2DC", "dong": "\uBD80\uBC1C\uC74D" }, { "code": "4150037000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC774\uCC9C\uC2DC", "dong": "\uC124\uC131\uBA74" }, { "code": "4150031000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC774\uCC9C\uC2DC", "dong": "\uC2E0\uB454\uBA74" }, { "code": "4150038000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC774\uCC9C\uC2DC", "dong": "\uC728\uBA74" }, { "code": "4150025000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC774\uCC9C\uC2DC", "dong": "\uC7A5\uD638\uC6D0\uC74D" }, { "code": "4150052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC774\uCC9C\uC2DC", "dong": "\uC911\uB9AC\uB3D9" }, { "code": "4150051500", "province": "\uACBD\uAE30\uB3C4", "district": "\uC774\uCC9C\uC2DC", "dong": "\uC99D\uD3EC\uB3D9" }, { "code": "4150051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC774\uCC9C\uC2DC", "dong": "\uCC3D\uC804\uB3D9" }, { "code": "4150033000", "province": "\uACBD\uAE30\uB3C4", "district": "\uC774\uCC9C\uC2DC", "dong": "\uD638\uBC95\uBA74" }, { "code": "4148035000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uAD11\uD0C4\uBA74" }, { "code": "4148054000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uAD50\uD558\uB3D9" }, { "code": "4148051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uAE08\uCD0C1\uB3D9" }, { "code": "4148052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uAE08\uCD0C2\uB3D9" }, { "code": "4148053000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uAE08\uCD0C3\uB3D9" }, { "code": "4148025000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uBB38\uC0B0\uC74D" }, { "code": "4148025600", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uBC95\uC6D0\uC74D" }, { "code": "4148055000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uC6B4\uC8151\uB3D9" }, { "code": "4148056000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uC6B4\uC8152\uB3D9" }, { "code": "4148057000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uC6B4\uC8153\uB3D9" }, { "code": "4148058000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uC6B4\uC8154\uB3D9" }, { "code": "4148059000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uC6B4\uC8155\uB3D9" }, { "code": "4148060000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uC6B4\uC8156\uB3D9" }, { "code": "4148031000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uC6D4\uB871\uBA74" }, { "code": "4148039000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uC7A5\uB2E8\uBA74" }, { "code": "4148037000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uC801\uC131\uBA74" }, { "code": "4148026200", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uC870\uB9AC\uC74D" }, { "code": "4148032000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uD0C4\uD604\uBA74" }, { "code": "4148025300", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uD30C\uC8FC\uC74D" }, { "code": "4148036000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD30C\uC8FC\uC2DC", "dong": "\uD30C\uD3C9\uBA74" }, { "code": "4122066000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uACE0\uB355\uB3D9" }, { "code": "4122033000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uACE0\uB355\uBA74" }, { "code": "4122065000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uB3D9\uC0AD\uB3D9" }, { "code": "4122062000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uBE44\uC8041\uB3D9" }, { "code": "4122063000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uBE44\uC8042\uB3D9" }, { "code": "4122052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uC11C\uC815\uB3D9" }, { "code": "4122032000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uC11C\uD0C4\uBA74" }, { "code": "4122064000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uC138\uAD50\uB3D9" }, { "code": "4122056000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uC1A1\uBD81\uB3D9" }, { "code": "4122053500", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uC1A1\uD0C4\uB3D9" }, { "code": "4122057000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uC2E0\uC7A51\uB3D9" }, { "code": "4122058000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uC2E0\uC7A52\uB3D9" }, { "code": "4122059000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uC2E0\uD3C9\uB3D9" }, { "code": "4122025300", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uC548\uC911\uC74D" }, { "code": "4122034000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uC624\uC131\uBA74" }, { "code": "4122063500", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uC6A9\uC774\uB3D9" }, { "code": "4122060000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uC6D0\uD3C9\uB3D9" }, { "code": "4122051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "4122055000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uC9C0\uC0B0\uB3D9" }, { "code": "4122031000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uC9C4\uC704\uBA74" }, { "code": "4122025900", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uCCAD\uBD81\uC74D" }, { "code": "4122061000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uD1B5\uBCF5\uB3D9" }, { "code": "4122025000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uD33D\uC131\uC74D" }, { "code": "4122025600", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uD3EC\uC2B9\uC74D" }, { "code": "4122037000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3C9\uD0DD\uC2DC", "dong": "\uD604\uB355\uBA74" }, { "code": "4165033000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3EC\uCC9C\uC2DC", "dong": "\uAC00\uC0B0\uBA74" }, { "code": "4165040000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3EC\uCC9C\uC2DC", "dong": "\uAD00\uC778\uBA74" }, { "code": "4165031000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3EC\uCC9C\uC2DC", "dong": "\uAD70\uB0B4\uBA74" }, { "code": "4165032000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3EC\uCC9C\uC2DC", "dong": "\uB0B4\uCD0C\uBA74" }, { "code": "4165052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3EC\uCC9C\uC2DC", "dong": "\uC120\uB2E8\uB3D9" }, { "code": "4165025000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3EC\uCC9C\uC2DC", "dong": "\uC18C\uD758\uC74D" }, { "code": "4165034000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3EC\uCC9C\uC2DC", "dong": "\uC2E0\uBD81\uBA74" }, { "code": "4165039000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3EC\uCC9C\uC2DC", "dong": "\uC601\uBD81\uBA74" }, { "code": "4165036000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3EC\uCC9C\uC2DC", "dong": "\uC601\uC911\uBA74" }, { "code": "4165038000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3EC\uCC9C\uC2DC", "dong": "\uC774\uB3D9\uBA74" }, { "code": "4165037000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3EC\uCC9C\uC2DC", "dong": "\uC77C\uB3D9\uBA74" }, { "code": "4165035000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3EC\uCC9C\uC2DC", "dong": "\uCC3D\uC218\uBA74" }, { "code": "4165051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3EC\uCC9C\uC2DC", "dong": "\uD3EC\uCC9C\uB3D9" }, { "code": "4165041000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD3EC\uCC9C\uC2DC", "dong": "\uD654\uD604\uBA74" }, { "code": "4145058000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD558\uB0A8\uC2DC", "dong": "\uAC10\uBD81\uB3D9" }, { "code": "4145058200", "province": "\uACBD\uAE30\uB3C4", "district": "\uD558\uB0A8\uC2DC", "dong": "\uAC10\uC77C\uB3D9" }, { "code": "4145054000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD558\uB0A8\uC2DC", "dong": "\uB355\uD48D1\uB3D9" }, { "code": "4145055000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD558\uB0A8\uC2DC", "dong": "\uB355\uD48D2\uB3D9" }, { "code": "4145056000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD558\uB0A8\uC2DC", "dong": "\uB355\uD48D3\uB3D9" }, { "code": "4145061000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD558\uB0A8\uC2DC", "dong": "\uBBF8\uC0AC1\uB3D9" }, { "code": "4145062000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD558\uB0A8\uC2DC", "dong": "\uBBF8\uC0AC2\uB3D9" }, { "code": "4145063000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD558\uB0A8\uC2DC", "dong": "\uBBF8\uC0AC3\uB3D9" }, { "code": "4145052000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD558\uB0A8\uC2DC", "dong": "\uC2E0\uC7A51\uB3D9" }, { "code": "4145053000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD558\uB0A8\uC2DC", "dong": "\uC2E0\uC7A52\uB3D9" }, { "code": "4145058500", "province": "\uACBD\uAE30\uB3C4", "district": "\uD558\uB0A8\uC2DC", "dong": "\uC704\uB840\uB3D9" }, { "code": "4145051000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD558\uB0A8\uC2DC", "dong": "\uCC9C\uD604\uB3D9" }, { "code": "4145060000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD558\uB0A8\uC2DC", "dong": "\uCD08\uC774\uB3D9" }, { "code": "4145059000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD558\uB0A8\uC2DC", "dong": "\uCD98\uAD81\uB3D9" }, { "code": "4159751000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB3D9\uD0C4\uAD6C", "dong": "\uB3D9\uD0C41\uB3D9" }, { "code": "4159752000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB3D9\uD0C4\uAD6C", "dong": "\uB3D9\uD0C42\uB3D9" }, { "code": "4159753000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB3D9\uD0C4\uAD6C", "dong": "\uB3D9\uD0C43\uB3D9" }, { "code": "4159754000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB3D9\uD0C4\uAD6C", "dong": "\uB3D9\uD0C44\uB3D9" }, { "code": "4159755000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB3D9\uD0C4\uAD6C", "dong": "\uB3D9\uD0C45\uB3D9" }, { "code": "4159756000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB3D9\uD0C4\uAD6C", "dong": "\uB3D9\uD0C46\uB3D9" }, { "code": "4159757000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB3D9\uD0C4\uAD6C", "dong": "\uB3D9\uD0C47\uB3D9" }, { "code": "4159758000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB3D9\uD0C4\uAD6C", "dong": "\uB3D9\uD0C48\uB3D9" }, { "code": "4159759000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB3D9\uD0C4\uAD6C", "dong": "\uB3D9\uD0C49\uB3D9" }, { "code": "4159125600", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB9CC\uC138\uAD6C", "dong": "\uB0A8\uC591\uC74D" }, { "code": "4159131000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB9CC\uC138\uAD6C", "dong": "\uB9C8\uB3C4\uBA74" }, { "code": "4159151000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB9CC\uC138\uAD6C", "dong": "\uC0C8\uC194\uB3D9" }, { "code": "4159133000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB9CC\uC138\uAD6C", "dong": "\uC11C\uC2E0\uBA74" }, { "code": "4159132000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB9CC\uC138\uAD6C", "dong": "\uC1A1\uC0B0\uBA74" }, { "code": "4159136000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB9CC\uC138\uAD6C", "dong": "\uC591\uAC10\uBA74" }, { "code": "4159125000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB9CC\uC138\uAD6C", "dong": "\uC6B0\uC815\uC74D" }, { "code": "4159135000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB9CC\uC138\uAD6C", "dong": "\uC7A5\uC548\uBA74" }, { "code": "4159134000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB9CC\uC138\uAD6C", "dong": "\uD314\uD0C4\uBA74" }, { "code": "4159125300", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uB9CC\uC138\uAD6C", "dong": "\uD5A5\uB0A8\uC74D" }, { "code": "4159554000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uBCD1\uC810\uAD6C", "dong": "\uBC18\uC6D4\uB3D9" }, { "code": "4159552000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uBCD1\uC810\uAD6C", "dong": "\uBCD1\uC8101\uB3D9" }, { "code": "4159553000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uBCD1\uC810\uAD6C", "dong": "\uBCD1\uC8102\uB3D9" }, { "code": "4159551000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uBCD1\uC810\uAD6C", "dong": "\uC9C4\uC548\uB3D9" }, { "code": "4159555000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uBCD1\uC810\uAD6C", "dong": "\uD654\uC0B0\uB3D9" }, { "code": "4159351000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uD6A8\uD589\uAD6C", "dong": "\uAE30\uBC30\uB3D9" }, { "code": "4159331000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uD6A8\uD589\uAD6C", "dong": "\uB9E4\uC1A1\uBA74" }, { "code": "4159325000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uD6A8\uD589\uAD6C", "dong": "\uBD09\uB2F4\uC74D" }, { "code": "4159332000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uD6A8\uD589\uAD6C", "dong": "\uBE44\uBD09\uBA74" }, { "code": "4159333000", "province": "\uACBD\uAE30\uB3C4", "district": "\uD654\uC131\uC2DC \uD6A8\uD589\uAD6C", "dong": "\uC815\uB0A8\uBA74" }, { "code": "4831034000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uAC70\uC81C\uBA74" }, { "code": "4831058000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uACE0\uD604\uB3D9" }, { "code": "4831033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uB0A8\uBD80\uBA74" }, { "code": "4831053000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uB2A5\uD3EC\uB3D9" }, { "code": "4831032000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uB3D9\uBD80\uBA74" }, { "code": "4831035000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uB454\uB355\uBA74" }, { "code": "4831036000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uC0AC\uB4F1\uBA74" }, { "code": "4831036600", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uC0AC\uB4F1\uBA74\uAC00\uC870\uCD9C\uC7A5\uC18C" }, { "code": "4831059000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uC0C1\uBB38\uB3D9" }, { "code": "4831060000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uC218\uC591\uB3D9" }, { "code": "4831054000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uC544\uC8FC\uB3D9" }, { "code": "4831037000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uC5F0\uCD08\uBA74" }, { "code": "4831055000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uC625\uD3EC1\uB3D9" }, { "code": "4831056000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uC625\uD3EC2\uB3D9" }, { "code": "4831031000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uC77C\uC6B4\uBA74" }, { "code": "4831039000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uC7A5\uBAA9\uBA74" }, { "code": "4831039500", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uC7A5\uBAA9\uBA74\uC678\uD3EC\uCD9C\uC7A5\uC18C" }, { "code": "4831051000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uC7A5\uC2B9\uD3EC\uB3D9" }, { "code": "4831057000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uC7A5\uD3C9\uB3D9" }, { "code": "4831038000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uD558\uCCAD\uBA74" }, { "code": "4831038500", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uC81C\uC2DC", "dong": "\uD558\uCCAD\uBA74\uCE60\uCC9C\uCD9C\uC7A5\uC18C" }, { "code": "4888041000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uCC3D\uAD70", "dong": "\uAC00\uBD81\uBA74" }, { "code": "4888040000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uCC3D\uAD70", "dong": "\uAC00\uC870\uBA74" }, { "code": "4888025000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uCC3D\uAD70", "dong": "\uAC70\uCC3D\uC74D" }, { "code": "4888033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uCC3D\uAD70", "dong": "\uACE0\uC81C\uBA74" }, { "code": "4888037000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uCC3D\uAD70", "dong": "\uB0A8\uC0C1\uBA74" }, { "code": "4888038000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uCC3D\uAD70", "dong": "\uB0A8\uD558\uBA74" }, { "code": "4888036000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uCC3D\uAD70", "dong": "\uB9C8\uB9AC\uBA74" }, { "code": "4888034000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uCC3D\uAD70", "dong": "\uBD81\uC0C1\uBA74" }, { "code": "4888039000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uCC3D\uAD70", "dong": "\uC2E0\uC6D0\uBA74" }, { "code": "4888032000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uCC3D\uAD70", "dong": "\uC6C5\uC591\uBA74" }, { "code": "4888035000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uCC3D\uAD70", "dong": "\uC704\uCC9C\uBA74" }, { "code": "4888031000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAC70\uCC3D\uAD70", "dong": "\uC8FC\uC0C1\uBA74" }, { "code": "4882038000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uAC1C\uCC9C\uBA74" }, { "code": "4882043000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uAC70\uB958\uBA74" }, { "code": "4882025000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uACE0\uC131\uC74D" }, { "code": "4882039000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uAD6C\uB9CC\uBA74" }, { "code": "4882035000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uB300\uAC00\uBA74" }, { "code": "4882042000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uB3D9\uD574\uBA74" }, { "code": "4882041000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uB9C8\uC554\uBA74" }, { "code": "4882031000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uC0BC\uC0B0\uBA74" }, { "code": "4882034000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uC0C1\uB9AC\uBA74" }, { "code": "4882037000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uC601\uC624\uBA74" }, { "code": "4882036000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uC601\uD604\uBA74" }, { "code": "4882033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uD558\uC774\uBA74" }, { "code": "4882032000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uD558\uC77C\uBA74" }, { "code": "4882040000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uACE0\uC131\uAD70", "dong": "\uD68C\uD654\uBA74" }, { "code": "4825054000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uB0B4\uC678\uB3D9" }, { "code": "4825037000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uB300\uB3D9\uBA74" }, { "code": "4825051000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uB3D9\uC0C1\uB3D9" }, { "code": "4825053000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uBD80\uC6D0\uB3D9" }, { "code": "4825055000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uBD81\uBD80\uB3D9" }, { "code": "4825060000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uBD88\uC554\uB3D9" }, { "code": "4825059000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uC0BC\uC548\uB3D9" }, { "code": "4825036000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uC0C1\uB3D9\uBA74" }, { "code": "4825035000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uC0DD\uB9BC\uBA74" }, { "code": "4825061000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uC7A5\uC7201\uB3D9" }, { "code": "4825062000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uC7A5\uC7202\uB3D9" }, { "code": "4825063000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uC7A5\uC7203\uB3D9" }, { "code": "4825032000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uC8FC\uCD0C\uBA74" }, { "code": "4825033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uC9C4\uB840\uBA74" }, { "code": "4825025000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uC9C4\uC601\uC74D" }, { "code": "4825056500", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uCE60\uC0B0\uC11C\uBD80\uB3D9" }, { "code": "4825034000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uD55C\uB9BC\uBA74" }, { "code": "4825058000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uD65C\uCC9C\uB3D9" }, { "code": "4825052000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uAE40\uD574\uC2DC", "dong": "\uD68C\uD604\uB3D9" }, { "code": "4884037000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uB0A8\uD574\uAD70", "dong": "\uACE0\uD604\uBA74" }, { "code": "4884035000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uB0A8\uD574\uAD70", "dong": "\uB0A8\uBA74" }, { "code": "4884025000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uB0A8\uD574\uAD70", "dong": "\uB0A8\uD574\uC74D" }, { "code": "4884034000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uB0A8\uD574\uAD70", "dong": "\uBBF8\uC870\uBA74" }, { "code": "4884033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uB0A8\uD574\uAD70", "dong": "\uC0BC\uB3D9\uBA74" }, { "code": "4884032000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uB0A8\uD574\uAD70", "dong": "\uC0C1\uC8FC\uBA74" }, { "code": "4884036000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uB0A8\uD574\uAD70", "dong": "\uC11C\uBA74" }, { "code": "4884038000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uB0A8\uD574\uAD70", "dong": "\uC124\uCC9C\uBA74" }, { "code": "4884031000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uB0A8\uD574\uAD70", "dong": "\uC774\uB3D9\uBA74" }, { "code": "4884039000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uB0A8\uD574\uAD70", "dong": "\uCC3D\uC120\uBA74" }, { "code": "4827054000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uAC00\uACE1\uB3D9" }, { "code": "4827055000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uAD50\uB3D9" }, { "code": "4827052000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uB0B4\uC774\uB3D9" }, { "code": "4827051000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uB0B4\uC77C\uB3D9" }, { "code": "4827035000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uB2E8\uC7A5\uBA74" }, { "code": "4827038000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uBB34\uC548\uBA74" }, { "code": "4827031000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uBD80\uBD81\uBA74" }, { "code": "4827034000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uC0B0\uB0B4\uBA74" }, { "code": "4827033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uC0B0\uC678\uBA74" }, { "code": "4827025000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uC0BC\uB791\uC9C4\uC74D" }, { "code": "4827025100", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uC0BC\uB791\uC9C4\uC784\uCC9C\uCD9C\uC7A5\uC18C" }, { "code": "4827053000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uC0BC\uBB38\uB3D9" }, { "code": "4827036000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uC0C1\uB0A8\uBA74" }, { "code": "4827032000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uC0C1\uB3D9\uBA74" }, { "code": "4827039000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uCCAD\uB3C4\uBA74" }, { "code": "4827037000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uCD08\uB3D9\uBA74" }, { "code": "4827025300", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uBC00\uC591\uC2DC", "dong": "\uD558\uB0A8\uC74D" }, { "code": "4824036000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0AC\uCC9C\uC2DC", "dong": "\uACE4\uBA85\uBA74" }, { "code": "4824035000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0AC\uCC9C\uC2DC", "dong": "\uACE4\uC591\uBA74" }, { "code": "4824059500", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0AC\uCC9C\uC2DC", "dong": "\uB0A8\uC591\uB3D9" }, { "code": "4824053000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0AC\uCC9C\uC2DC", "dong": "\uB3D9\uC11C\uAE08\uB3D9" }, { "code": "4824051000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0AC\uCC9C\uC2DC", "dong": "\uB3D9\uC11C\uB3D9" }, { "code": "4824055000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0AC\uCC9C\uC2DC", "dong": "\uBC8C\uC6A9\uB3D9" }, { "code": "4824032000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0AC\uCC9C\uC2DC", "dong": "\uC0AC\uB0A8\uBA74" }, { "code": "4824025000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0AC\uCC9C\uC2DC", "dong": "\uC0AC\uCC9C\uC74D" }, { "code": "4824037000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0AC\uCC9C\uC2DC", "dong": "\uC11C\uD3EC\uBA74" }, { "code": "4824052000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0AC\uCC9C\uC2DC", "dong": "\uC120\uAD6C\uB3D9" }, { "code": "4824089000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0AC\uCC9C\uC2DC", "dong": "\uC2E0\uC218\uCD9C\uC7A5\uC18C" }, { "code": "4824033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0AC\uCC9C\uC2DC", "dong": "\uC6A9\uD604\uBA74" }, { "code": "4824031000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0AC\uCC9C\uC2DC", "dong": "\uC815\uB3D9\uBA74" }, { "code": "4824034000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0AC\uCC9C\uC2DC", "dong": "\uCD95\uB3D9\uBA74" }, { "code": "4824057000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0AC\uCC9C\uC2DC", "dong": "\uD5A5\uCD0C\uB3D9" }, { "code": "4886034000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0B0\uCCAD\uAD70", "dong": "\uAE08\uC11C\uBA74" }, { "code": "4886037000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0B0\uCCAD\uAD70", "dong": "\uB2E8\uC131\uBA74" }, { "code": "4886025000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0B0\uCCAD\uAD70", "dong": "\uC0B0\uCCAD\uC74D" }, { "code": "4886035000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0B0\uCCAD\uAD70", "dong": "\uC0BC\uC7A5\uBA74" }, { "code": "4886039000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0B0\uCCAD\uAD70", "dong": "\uC0DD\uBE44\uB7C9\uBA74" }, { "code": "4886033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0B0\uCCAD\uAD70", "dong": "\uC0DD\uCD08\uBA74" }, { "code": "4886036000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0B0\uCCAD\uAD70", "dong": "\uC2DC\uCC9C\uBA74" }, { "code": "4886040000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0B0\uCCAD\uAD70", "dong": "\uC2E0\uB4F1\uBA74" }, { "code": "4886038000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0B0\uCCAD\uAD70", "dong": "\uC2E0\uC548\uBA74" }, { "code": "4886032000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0B0\uCCAD\uAD70", "dong": "\uC624\uBD80\uBA74" }, { "code": "4886031000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC0B0\uCCAD\uAD70", "dong": "\uCC28\uD669\uBA74" }, { "code": "4833053000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC591\uC0B0\uC2DC", "dong": "\uAC15\uC11C\uB3D9" }, { "code": "4833057000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC591\uC0B0\uC2DC", "dong": "\uB355\uACC4\uB3D9" }, { "code": "4833031000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC591\uC0B0\uC2DC", "dong": "\uB3D9\uBA74" }, { "code": "4833025300", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC591\uC0B0\uC2DC", "dong": "\uBB3C\uAE08\uC74D" }, { "code": "4833052000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC591\uC0B0\uC2DC", "dong": "\uC0BC\uC131\uB3D9" }, { "code": "4833033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC591\uC0B0\uC2DC", "dong": "\uC0C1\uBD81\uBA74" }, { "code": "4833054000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC591\uC0B0\uC2DC", "dong": "\uC11C\uCC3D\uB3D9" }, { "code": "4833055000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC591\uC0B0\uC2DC", "dong": "\uC18C\uC8FC\uB3D9" }, { "code": "4833051500", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC591\uC0B0\uC2DC", "dong": "\uC591\uC8FC\uB3D9" }, { "code": "4833032000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC591\uC0B0\uC2DC", "dong": "\uC6D0\uB3D9\uBA74" }, { "code": "4833051000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC591\uC0B0\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "4833056000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC591\uC0B0\uC2DC", "dong": "\uD3C9\uC0B0\uB3D9" }, { "code": "4833034000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC591\uC0B0\uC2DC", "dong": "\uD558\uBD81\uBA74" }, { "code": "4872031000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC758\uB839\uAD70", "dong": "\uAC00\uB840\uBA74" }, { "code": "4872041500", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC758\uB839\uAD70", "dong": "\uAD81\uB958\uBA74" }, { "code": "4872038000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC758\uB839\uAD70", "dong": "\uB099\uC11C\uBA74" }, { "code": "4872033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC758\uB839\uAD70", "dong": "\uB300\uC758\uBA74" }, { "code": "4872040000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC758\uB839\uAD70", "dong": "\uBD09\uC218\uBA74" }, { "code": "4872039000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC758\uB839\uAD70", "dong": "\uBD80\uB9BC\uBA74" }, { "code": "4872035000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC758\uB839\uAD70", "dong": "\uC6A9\uB355\uBA74" }, { "code": "4872042000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC758\uB839\uAD70", "dong": "\uC720\uACE1\uBA74" }, { "code": "4872025000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC758\uB839\uAD70", "dong": "\uC758\uB839\uC74D" }, { "code": "4872036000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC758\uB839\uAD70", "dong": "\uC815\uACE1\uBA74" }, { "code": "4872037000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC758\uB839\uAD70", "dong": "\uC9C0\uC815\uBA74" }, { "code": "4872032000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC758\uB839\uAD70", "dong": "\uCE60\uACE1\uBA74" }, { "code": "4872034000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC758\uB839\uAD70", "dong": "\uD654\uC815\uBA74" }, { "code": "4817074000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uAC00\uD638\uB3D9" }, { "code": "4817033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uAE08\uACE1\uBA74" }, { "code": "4817041000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uAE08\uC0B0\uBA74" }, { "code": "4817031000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uB0B4\uB3D9\uBA74" }, { "code": "4817040000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uB300\uACE1\uBA74" }, { "code": "4817045000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uB300\uD3C9\uBA74" }, { "code": "4817044000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uBA85\uC11D\uBA74" }, { "code": "4817025000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uBB38\uC0B0\uC74D" }, { "code": "4817043000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uBBF8\uCC9C\uBA74" }, { "code": "4817038000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uC0AC\uBD09\uBA74" }, { "code": "4817067300", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uC0C1\uB300\uB3D9" }, { "code": "4817059500", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uC0C1\uBD09\uB3D9" }, { "code": "4817068000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uC0C1\uD3C9\uB3D9" }, { "code": "4817055500", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uC131\uBD81\uB3D9" }, { "code": "4817046000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uC218\uACE1\uBA74" }, { "code": "4817071500", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uC2E0\uC548\uB3D9" }, { "code": "4817037000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uC774\uBC18\uC131\uBA74" }, { "code": "4817072000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uC774\uD604\uB3D9" }, { "code": "4817036000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uC77C\uBC18\uC131\uBA74" }, { "code": "4817032000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uC815\uCD0C\uBA74" }, { "code": "4817056500", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "4817039000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uC9C0\uC218\uBA74" }, { "code": "4817035000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uC9C4\uC131\uBA74" }, { "code": "4817042000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uC9D1\uD604\uBA74" }, { "code": "4817051500", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uCC9C\uC804\uB3D9" }, { "code": "4817069500", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uCD08\uC7A5\uB3D9" }, { "code": "4817075000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uCDA9\uBB34\uACF5\uB3D9" }, { "code": "4817073000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uD310\uBB38\uB3D9" }, { "code": "4817071000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uD3C9\uAC70\uB3D9" }, { "code": "4817067800", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uC9C4\uC8FC\uC2DC", "dong": "\uD558\uB300\uB3D9" }, { "code": "4874037000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uB155\uAD70", "dong": "\uACC4\uC131\uBA74" }, { "code": "4874031000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uB155\uAD70", "dong": "\uACE0\uC554\uBA74" }, { "code": "4874041000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uB155\uAD70", "dong": "\uAE38\uACE1\uBA74" }, { "code": "4874025300", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uB155\uAD70", "dong": "\uB0A8\uC9C0\uC74D" }, { "code": "4874036000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uB155\uAD70", "dong": "\uB300\uC9C0\uBA74" }, { "code": "4874033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uB155\uAD70", "dong": "\uB300\uD569\uBA74" }, { "code": "4874040000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uB155\uAD70", "dong": "\uB3C4\uCC9C\uBA74" }, { "code": "4874042000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uB155\uAD70", "dong": "\uBD80\uACE1\uBA74" }, { "code": "4874032000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uB155\uAD70", "dong": "\uC131\uC0B0\uBA74" }, { "code": "4874038000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uB155\uAD70", "dong": "\uC601\uC0B0\uBA74" }, { "code": "4874035000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uB155\uAD70", "dong": "\uC720\uC5B4\uBA74" }, { "code": "4874034000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uB155\uAD70", "dong": "\uC774\uBC29\uBA74" }, { "code": "4874039000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uB155\uAD70", "dong": "\uC7A5\uB9C8\uBA74" }, { "code": "4874025000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uB155\uAD70", "dong": "\uCC3D\uB155\uC74D" }, { "code": "4812552000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD569\uD3EC\uAD6C", "dong": "\uAC00\uD3EC\uB3D9" }, { "code": "4812561000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD569\uD3EC\uAD6C", "dong": "\uAD50\uBC29\uB3D9" }, { "code": "4812531000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD569\uD3EC\uAD6C", "dong": "\uAD6C\uC0B0\uBA74" }, { "code": "4812554000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD569\uD3EC\uAD6C", "dong": "\uBB38\uD654\uB3D9" }, { "code": "4812556500", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD569\uD3EC\uAD6C", "dong": "\uBC18\uC6D4\uC911\uC559\uB3D9" }, { "code": "4812565000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD569\uD3EC\uAD6C", "dong": "\uC0B0\uD638\uB3D9" }, { "code": "4812563000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD569\uD3EC\uAD6C", "dong": "\uC624\uB3D9\uB3D9" }, { "code": "4812557000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD569\uD3EC\uAD6C", "dong": "\uC644\uC6D4\uB3D9" }, { "code": "4812553000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD569\uD3EC\uAD6C", "dong": "\uC6D4\uC601\uB3D9" }, { "code": "4812558000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD569\uD3EC\uAD6C", "dong": "\uC790\uC0B0\uB3D9" }, { "code": "4812532000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD569\uD3EC\uAD6C", "dong": "\uC9C4\uB3D9\uBA74" }, { "code": "4812533000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD569\uD3EC\uAD6C", "dong": "\uC9C4\uBD81\uBA74" }, { "code": "4812534000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD569\uD3EC\uAD6C", "dong": "\uC9C4\uC804\uBA74" }, { "code": "4812564000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD569\uD3EC\uAD6C", "dong": "\uD569\uD3EC\uB3D9" }, { "code": "4812551000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD569\uD3EC\uAD6C", "dong": "\uD604\uB3D9" }, { "code": "4812760000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD68C\uC6D0\uAD6C", "dong": "\uAD6C\uC5541\uB3D9" }, { "code": "4812761000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD68C\uC6D0\uAD6C", "dong": "\uAD6C\uC5542\uB3D9" }, { "code": "4812725000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD68C\uC6D0\uAD6C", "dong": "\uB0B4\uC11C\uC74D" }, { "code": "4812762000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD68C\uC6D0\uAD6C", "dong": "\uBD09\uC554\uB3D9" }, { "code": "4812754500", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD68C\uC6D0\uAD6C", "dong": "\uC11D\uC804\uB3D9" }, { "code": "4812756000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD68C\uC6D0\uAD6C", "dong": "\uC591\uB3551\uB3D9" }, { "code": "4812757000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD68C\uC6D0\uAD6C", "dong": "\uC591\uB3552\uB3D9" }, { "code": "4812758000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD68C\uC6D0\uAD6C", "dong": "\uD569\uC1311\uB3D9" }, { "code": "4812759000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD68C\uC6D0\uAD6C", "dong": "\uD569\uC1312\uB3D9" }, { "code": "4812755000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD68C\uC6D0\uAD6C", "dong": "\uD68C\uC131\uB3D9" }, { "code": "4812751000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD68C\uC6D0\uAD6C", "dong": "\uD68C\uC6D01\uB3D9" }, { "code": "4812752000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uB9C8\uC0B0\uD68C\uC6D0\uAD6C", "dong": "\uD68C\uC6D02\uB3D9" }, { "code": "4812355000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC131\uC0B0\uAD6C", "dong": "\uAC00\uC74C\uC815\uB3D9" }, { "code": "4812351000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC131\uC0B0\uAD6C", "dong": "\uBC18\uC1A1\uB3D9" }, { "code": "4812354000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC131\uC0B0\uAD6C", "dong": "\uC0AC\uD30C\uB3D9" }, { "code": "4812353000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC131\uC0B0\uAD6C", "dong": "\uC0C1\uB0A8\uB3D9" }, { "code": "4812356000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC131\uC0B0\uAD6C", "dong": "\uC131\uC8FC\uB3D9" }, { "code": "4812351500", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC131\uC0B0\uAD6C", "dong": "\uC6A9\uC9C0\uB3D9" }, { "code": "4812357000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC131\uC0B0\uAD6C", "dong": "\uC6C5\uB0A8\uB3D9" }, { "code": "4812352000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC131\uC0B0\uAD6C", "dong": "\uC911\uC559\uB3D9" }, { "code": "4812132000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC758\uCC3D\uAD6C", "dong": "\uB300\uC0B0\uBA74" }, { "code": "4812125000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC758\uCC3D\uAD6C", "dong": "\uB3D9\uC74D" }, { "code": "4812153000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC758\uCC3D\uAD6C", "dong": "\uBA85\uACE1\uB3D9" }, { "code": "4812154000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC758\uCC3D\uAD6C", "dong": "\uBD09\uB9BC\uB3D9" }, { "code": "4812131000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC758\uCC3D\uAD6C", "dong": "\uBD81\uBA74" }, { "code": "4812151000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC758\uCC3D\uAD6C", "dong": "\uC758\uCC3D\uB3D9" }, { "code": "4812152000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC758\uCC3D\uAD6C", "dong": "\uD314\uB8E1\uB3D9" }, { "code": "4812956000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC9C4\uD574\uAD6C", "dong": "\uACBD\uD654\uB3D9" }, { "code": "4812961000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC9C4\uD574\uAD6C", "dong": "\uB355\uC0B0\uB3D9" }, { "code": "4812957000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC9C4\uD574\uAD6C", "dong": "\uBCD1\uC554\uB3D9" }, { "code": "4812958000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC9C4\uD574\uAD6C", "dong": "\uC11D\uB3D9" }, { "code": "4812954000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC9C4\uD574\uAD6C", "dong": "\uC5EC\uC88C\uB3D9" }, { "code": "4812964000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC9C4\uD574\uAD6C", "dong": "\uC6C5\uB3D91\uB3D9" }, { "code": "4812965000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC9C4\uD574\uAD6C", "dong": "\uC6C5\uB3D92\uB3D9" }, { "code": "4812963000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC9C4\uD574\uAD6C", "dong": "\uC6C5\uCC9C\uB3D9" }, { "code": "4812959000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC9C4\uD574\uAD6C", "dong": "\uC774\uB3D9" }, { "code": "4812960000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC9C4\uD574\uAD6C", "dong": "\uC790\uC740\uB3D9" }, { "code": "4812953000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC9C4\uD574\uAD6C", "dong": "\uCDA9\uBB34\uB3D9" }, { "code": "4812955000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC9C4\uD574\uAD6C", "dong": "\uD0DC\uBC31\uB3D9" }, { "code": "4812962000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uCC3D\uC6D0\uC2DC \uC9C4\uD574\uAD6C", "dong": "\uD48D\uD638\uB3D9" }, { "code": "4822034000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD1B5\uC601\uC2DC", "dong": "\uAD11\uB3C4\uBA74" }, { "code": "4822033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD1B5\uC601\uC2DC", "dong": "\uB3C4\uC0B0\uBA74" }, { "code": "4822051000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD1B5\uC601\uC2DC", "dong": "\uB3C4\uCC9C\uB3D9" }, { "code": "4822053000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD1B5\uC601\uC2DC", "dong": "\uBA85\uC815\uB3D9" }, { "code": "4822070000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD1B5\uC601\uC2DC", "dong": "\uBB34\uC804\uB3D9" }, { "code": "4822066500", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD1B5\uC601\uC2DC", "dong": "\uBBF8\uC218\uB3D9" }, { "code": "4822067000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD1B5\uC601\uC2DC", "dong": "\uBD09\uD3C9\uB3D9" }, { "code": "4822060000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD1B5\uC601\uC2DC", "dong": "\uBD81\uC2E0\uB3D9" }, { "code": "4822037000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD1B5\uC601\uC2DC", "dong": "\uC0AC\uB7C9\uBA74" }, { "code": "4822025000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD1B5\uC601\uC2DC", "dong": "\uC0B0\uC591\uC74D" }, { "code": "4822035000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD1B5\uC601\uC2DC", "dong": "\uC695\uC9C0\uBA74" }, { "code": "4822031000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD1B5\uC601\uC2DC", "dong": "\uC6A9\uB0A8\uBA74" }, { "code": "4822059000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD1B5\uC601\uC2DC", "dong": "\uC815\uB7C9\uB3D9" }, { "code": "4822055000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD1B5\uC601\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "4822036000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD1B5\uC601\uC2DC", "dong": "\uD55C\uC0B0\uBA74" }, { "code": "4885035000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD558\uB3D9\uAD70", "dong": "\uACE0\uC804\uBA74" }, { "code": "4885036000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD558\uB3D9\uAD70", "dong": "\uAE08\uB0A8\uBA74" }, { "code": "4885042000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD558\uB3D9\uAD70", "dong": "\uAE08\uC131\uBA74" }, { "code": "4885039000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD558\uB3D9\uAD70", "dong": "\uBD81\uCC9C\uBA74" }, { "code": "4885032000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD558\uB3D9\uAD70", "dong": "\uC545\uC591\uBA74" }, { "code": "4885038000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD558\uB3D9\uAD70", "dong": "\uC591\uBCF4\uBA74" }, { "code": "4885041000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD558\uB3D9\uAD70", "dong": "\uC625\uC885\uBA74" }, { "code": "4885033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD558\uB3D9\uAD70", "dong": "\uC801\uB7C9\uBA74" }, { "code": "4885037000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD558\uB3D9\uAD70", "dong": "\uC9C4\uAD50\uBA74" }, { "code": "4885040000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD558\uB3D9\uAD70", "dong": "\uCCAD\uC554\uBA74" }, { "code": "4885025000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD558\uB3D9\uAD70", "dong": "\uD558\uB3D9\uC74D" }, { "code": "4885031000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD558\uB3D9\uAD70", "dong": "\uD654\uAC1C\uBA74" }, { "code": "4885034000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD558\uB3D9\uAD70", "dong": "\uD6A1\uCC9C\uBA74" }, { "code": "4873025000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC548\uAD70", "dong": "\uAC00\uC57C\uC74D" }, { "code": "4873032000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC548\uAD70", "dong": "\uAD70\uBD81\uBA74" }, { "code": "4873034000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC548\uAD70", "dong": "\uB300\uC0B0\uBA74" }, { "code": "4873033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC548\uAD70", "dong": "\uBC95\uC218\uBA74" }, { "code": "4873038000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC548\uAD70", "dong": "\uC0B0\uC778\uBA74" }, { "code": "4873039000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC548\uAD70", "dong": "\uC5EC\uD56D\uBA74" }, { "code": "4873036000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC548\uAD70", "dong": "\uCE60\uBD81\uBA74" }, { "code": "4873035000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC548\uAD70", "dong": "\uCE60\uC11C\uBA74" }, { "code": "4873025300", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC548\uAD70", "dong": "\uCE60\uC6D0\uC74D" }, { "code": "4873031000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC548\uAD70", "dong": "\uD568\uC548\uBA74" }, { "code": "4887031000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC591\uAD70", "dong": "\uB9C8\uCC9C\uBA74" }, { "code": "4887039000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC591\uAD70", "dong": "\uBC31\uC804\uBA74" }, { "code": "4887040000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC591\uAD70", "dong": "\uBCD1\uACE1\uBA74" }, { "code": "4887038000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC591\uAD70", "dong": "\uC11C\uC0C1\uBA74" }, { "code": "4887037000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC591\uAD70", "dong": "\uC11C\uD558\uBA74" }, { "code": "4887034000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC591\uAD70", "dong": "\uC218\uB3D9\uBA74" }, { "code": "4887036000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC591\uAD70", "dong": "\uC548\uC758\uBA74" }, { "code": "4887033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC591\uAD70", "dong": "\uC720\uB9BC\uBA74" }, { "code": "4887035000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC591\uAD70", "dong": "\uC9C0\uACE1\uBA74" }, { "code": "4887025000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC591\uAD70", "dong": "\uD568\uC591\uC74D" }, { "code": "4887032000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD568\uC591\uAD70", "dong": "\uD734\uCC9C\uBA74" }, { "code": "4889033000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uAC00\uC57C\uBA74" }, { "code": "4889044000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uAC00\uD68C\uBA74" }, { "code": "4889045000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uB300\uBCD1\uBA74" }, { "code": "4889041000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uB300\uC591\uBA74" }, { "code": "4889038000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uB355\uACE1\uBA74" }, { "code": "4889032000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uBB18\uC0B0\uBA74" }, { "code": "4889031000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uBD09\uC0B0\uBA74" }, { "code": "4889043000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uC0BC\uAC00\uBA74" }, { "code": "4889042000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uC30D\uBC31\uBA74" }, { "code": "4889037000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uC30D\uCC45\uBA74" }, { "code": "4889034000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uC57C\uB85C\uBA74" }, { "code": "4889046000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uC6A9\uC8FC\uBA74" }, { "code": "4889035000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uC728\uACE1\uBA74" }, { "code": "4889040000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uC801\uC911\uBA74" }, { "code": "4889039000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uCCAD\uB355\uBA74" }, { "code": "4889036000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uCD08\uACC4\uBA74" }, { "code": "4889025000", "province": "\uACBD\uC0C1\uB0A8\uB3C4", "district": "\uD569\uCC9C\uAD70", "dong": "\uD569\uCC9C\uC74D" }, { "code": "4729053000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC0B0\uC2DC", "dong": "\uB0A8\uBD80\uB3D9" }, { "code": "4729035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC0B0\uC2DC", "dong": "\uB0A8\uC0B0\uBA74" }, { "code": "4729037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC0B0\uC2DC", "dong": "\uB0A8\uCC9C\uBA74" }, { "code": "4729056000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC0B0\uC2DC", "dong": "\uB3D9\uBD80\uB3D9" }, { "code": "4729055000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC0B0\uC2DC", "dong": "\uBD81\uBD80\uB3D9" }, { "code": "4729054100", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC0B0\uC2DC", "dong": "\uC11C\uBD801\uB3D9" }, { "code": "4729054200", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC0B0\uC2DC", "dong": "\uC11C\uBD802\uB3D9" }, { "code": "4729025600", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC0B0\uC2DC", "dong": "\uC555\uB7C9\uC74D" }, { "code": "4729031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC0B0\uC2DC", "dong": "\uC640\uCD0C\uBA74" }, { "code": "4729034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC0B0\uC2DC", "dong": "\uC6A9\uC131\uBA74" }, { "code": "4729033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC0B0\uC2DC", "dong": "\uC790\uC778\uBA74" }, { "code": "4729051000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC0B0\uC2DC", "dong": "\uC911\uBC29\uB3D9" }, { "code": "4729052000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC0B0\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "4729025300", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC0B0\uC2DC", "dong": "\uC9C4\uB7C9\uC74D" }, { "code": "4729025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC0B0\uC2DC", "dong": "\uD558\uC591\uC74D" }, { "code": "4713025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uAC10\uD3EC\uC74D" }, { "code": "4713037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uAC15\uB3D9\uBA74" }, { "code": "4713025600", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uAC74\uCC9C\uC74D" }, { "code": "4713033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uB0B4\uB0A8\uBA74" }, { "code": "4713063000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uB3D9\uCC9C\uB3D9" }, { "code": "4713031500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uBB38\uBB34\uB300\uC655\uBA74" }, { "code": "4713066000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uBCF4\uB355\uB3D9" }, { "code": "4713065000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uBD88\uAD6D\uB3D9" }, { "code": "4713034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uC0B0\uB0B4\uBA74" }, { "code": "4713035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uC11C\uBA74" }, { "code": "4713059000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uC120\uB3C4\uB3D9" }, { "code": "4713055000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uC131\uAC74\uB3D9" }, { "code": "4713025300", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uC548\uAC15\uC74D" }, { "code": "4713032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uC591\uB0A8\uBA74" }, { "code": "4713025900", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uC678\uB3D9\uC74D" }, { "code": "4713061500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uC6A9\uAC15\uB3D9" }, { "code": "4713060500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uC6D4\uC131\uB3D9" }, { "code": "4713038000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uCC9C\uBD81\uBA74" }, { "code": "4713036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uD604\uACE1\uBA74" }, { "code": "4713057000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uD669\uB0A8\uB3D9" }, { "code": "4713062100", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uD669\uC131\uB3D9" }, { "code": "4713053000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACBD\uC8FC\uC2DC", "dong": "\uD669\uC624\uB3D9" }, { "code": "4783035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACE0\uB839\uAD70", "dong": "\uAC1C\uC9C4\uBA74" }, { "code": "4783034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACE0\uB839\uAD70", "dong": "\uB2E4\uC0B0\uBA74" }, { "code": "4783025300", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACE0\uB839\uAD70", "dong": "\uB300\uAC00\uC57C\uC74D" }, { "code": "4783031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACE0\uB839\uAD70", "dong": "\uB355\uACE1\uBA74" }, { "code": "4783033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACE0\uB839\uAD70", "dong": "\uC131\uC0B0\uBA74" }, { "code": "4783037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACE0\uB839\uAD70", "dong": "\uC30D\uB9BC\uBA74" }, { "code": "4783036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACE0\uB839\uAD70", "dong": "\uC6B0\uACE1\uBA74" }, { "code": "4783032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uACE0\uB839\uAD70", "dong": "\uC6B4\uC218\uBA74" }, { "code": "4719025300", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uACE0\uC544\uC74D" }, { "code": "4719070000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uACF5\uB2E8\uB3D9" }, { "code": "4719063000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uAD11\uD3C9\uB3D9" }, { "code": "4719033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uB3C4\uAC1C\uBA74" }, { "code": "4719055100", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uB3C4\uB7C9\uB3D9" }, { "code": "4719031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uBB34\uC744\uBA74" }, { "code": "4719061000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uBE44\uC0B0\uB3D9" }, { "code": "4719025600", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uC0B0\uB3D9\uC74D" }, { "code": "4719064500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uC0C1\uBAA8\uC0AC\uACE1\uB3D9" }, { "code": "4719025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uC120\uC0B0\uC74D" }, { "code": "4719056500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uC120\uC8FC\uC6D0\uB0A8\uB3D9" }, { "code": "4719051000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uC1A1\uC815\uB3D9" }, { "code": "4719059000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uC2E0\uD3C91\uB3D9" }, { "code": "4719060000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uC2E0\uD3C92\uB3D9" }, { "code": "4719069000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uC591\uD3EC\uB3D9" }, { "code": "4719032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uC625\uC131\uBA74" }, { "code": "4719053500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uC6D0\uD3C9\uB3D9" }, { "code": "4719067000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uC778\uB3D9\uB3D9" }, { "code": "4719066000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uC784\uC624\uB3D9" }, { "code": "4719036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uC7A5\uCC9C\uBA74" }, { "code": "4719055500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uC9C0\uC0B0\uB3D9" }, { "code": "4719068000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uC9C4\uBBF8\uB3D9" }, { "code": "4719034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uD574\uD3C9\uBA74" }, { "code": "4719058200", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uD615\uACE11\uB3D9" }, { "code": "4719058300", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAD6C\uBBF8\uC2DC", "dong": "\uD615\uACE12\uB3D9" }, { "code": "4715035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uAC10\uBB38\uBA74" }, { "code": "4715039000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uAC10\uCC9C\uBA74" }, { "code": "4715034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uAC1C\uB839\uBA74" }, { "code": "4715041000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uAD6C\uC131\uBA74" }, { "code": "4715032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uB0A8\uBA74" }, { "code": "4715031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uB18D\uC18C\uBA74" }, { "code": "4715059500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uB300\uACE1\uB3D9" }, { "code": "4715044000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uB300\uB355\uBA74" }, { "code": "4715057500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uB300\uC2E0\uB3D9" }, { "code": "4715038000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uB300\uD56D\uBA74" }, { "code": "4715037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uBD09\uC0B0\uBA74" }, { "code": "4715043000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uBD80\uD56D\uBA74" }, { "code": "4715025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uC544\uD3EC\uC74D" }, { "code": "4715056500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uC591\uAE08\uB3D9" }, { "code": "4715036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uC5B4\uBAA8\uBA74" }, { "code": "4715064000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uC728\uACE1\uB3D9" }, { "code": "4715051600", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uC790\uC0B0\uB3D9" }, { "code": "4715040000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uC870\uB9C8\uBA74" }, { "code": "4715045000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uC99D\uC0B0\uBA74" }, { "code": "4715042000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uC9C0\uB840\uBA74" }, { "code": "4715061000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uC9C0\uC88C\uB3D9" }, { "code": "4715053600", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uAE40\uCC9C\uC2DC", "dong": "\uD3C9\uD654\uB0A8\uC0B0\uB3D9" }, { "code": "4728025300", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBB38\uACBD\uC2DC", "dong": "\uAC00\uC740\uC74D" }, { "code": "4728025400", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBB38\uACBD\uC2DC", "dong": "\uAC00\uC740\uC74D\uBD81\uBD80\uCD9C\uC7A5\uC18C" }, { "code": "4728037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBB38\uACBD\uC2DC", "dong": "\uB18D\uC554\uBA74" }, { "code": "4728035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBB38\uACBD\uC2DC", "dong": "\uB3D9\uB85C\uBA74" }, { "code": "4728036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBB38\uACBD\uC2DC", "dong": "\uB9C8\uC131\uBA74" }, { "code": "4728025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBB38\uACBD\uC2DC", "dong": "\uBB38\uACBD\uC74D" }, { "code": "4728025100", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBB38\uACBD\uC2DC", "dong": "\uBB38\uACBD\uC74D\uAC08\uD3C9\uCD9C\uC7A5\uC18C" }, { "code": "4728034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBB38\uACBD\uC2DC", "dong": "\uC0B0\uBD81\uBA74" }, { "code": "4728032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBB38\uACBD\uC2DC", "dong": "\uC0B0\uC591\uBA74" }, { "code": "4728031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBB38\uACBD\uC2DC", "dong": "\uC601\uC21C\uBA74" }, { "code": "4728057000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBB38\uACBD\uC2DC", "dong": "\uC810\uCD0C1\uB3D9" }, { "code": "4728058000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBB38\uACBD\uC2DC", "dong": "\uC810\uCD0C2\uB3D9" }, { "code": "4728059000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBB38\uACBD\uC2DC", "dong": "\uC810\uCD0C3\uB3D9" }, { "code": "4728060000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBB38\uACBD\uC2DC", "dong": "\uC810\uCD0C4\uB3D9" }, { "code": "4728061000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBB38\uACBD\uC2DC", "dong": "\uC810\uCD0C5\uB3D9" }, { "code": "4728033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBB38\uACBD\uC2DC", "dong": "\uD638\uACC4\uBA74" }, { "code": "4792037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBD09\uD654\uAD70", "dong": "\uBA85\uD638\uBA74" }, { "code": "4792031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBD09\uD654\uAD70", "dong": "\uBB3C\uC57C\uBA74" }, { "code": "4792033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBD09\uD654\uAD70", "dong": "\uBC95\uC804\uBA74" }, { "code": "4792032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBD09\uD654\uAD70", "dong": "\uBD09\uC131\uBA74" }, { "code": "4792025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBD09\uD654\uAD70", "dong": "\uBD09\uD654\uC74D" }, { "code": "4792038000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBD09\uD654\uAD70", "dong": "\uC0C1\uC6B4\uBA74" }, { "code": "4792039000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBD09\uD654\uAD70", "dong": "\uC11D\uD3EC\uBA74" }, { "code": "4792035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBD09\uD654\uAD70", "dong": "\uC18C\uCC9C\uBA74" }, { "code": "4792036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBD09\uD654\uAD70", "dong": "\uC7AC\uC0B0\uBA74" }, { "code": "4792034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uBD09\uD654\uAD70", "dong": "\uCD98\uC591\uBA74" }, { "code": "4725054000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uACC4\uB9BC\uB3D9" }, { "code": "4725045000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uACF5\uAC80\uBA74" }, { "code": "4725035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uACF5\uC131\uBA74" }, { "code": "4725033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uB099\uB3D9\uBA74" }, { "code": "4725033500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uB099\uB3D9\uBA74\uB3D9\uBD80\uCD9C\uC7A5\uC18C" }, { "code": "4725052000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uB0A8\uC6D0\uB3D9" }, { "code": "4725037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uB0B4\uC11C\uBA74" }, { "code": "4725055000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uB3D9\uBB38\uB3D9" }, { "code": "4725056000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uB3D9\uC131\uB3D9" }, { "code": "4725038000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uBAA8\uB3D9\uBA74" }, { "code": "4725039000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uBAA8\uC11C\uBA74" }, { "code": "4725039500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uBAA8\uC11C\uBA74\uC11C\uBD80\uCD9C\uC7A5\uC18C" }, { "code": "4725053000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uBD81\uBB38\uB3D9" }, { "code": "4725032500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uC0AC\uBC8C\uAD6D\uBA74" }, { "code": "4725057000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uC2E0\uD765\uB3D9" }, { "code": "4725036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uC678\uB0A8\uBA74" }, { "code": "4725043000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uC678\uC11C\uBA74" }, { "code": "4725044000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uC740\uCC99\uBA74" }, { "code": "4725044500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uC740\uCC99\uBA74\uBD81\uBD80\uCD9C\uC7A5\uC18C" }, { "code": "4725046000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uC774\uC548\uBA74" }, { "code": "4725031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uC911\uB3D9\uBA74" }, { "code": "4725034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uCCAD\uB9AC\uBA74" }, { "code": "4725025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uD568\uCC3D\uC74D" }, { "code": "4725047000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uD654\uB0A8\uBA74" }, { "code": "4725040000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uD654\uB3D9\uBA74" }, { "code": "4725042000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uD654\uBD81\uBA74" }, { "code": "4725042600", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uD654\uBD81\uBA74\uC11C\uBD80\uCD9C\uC7A5\uC18C" }, { "code": "4725041000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC0C1\uC8FC\uC2DC", "dong": "\uD654\uC11C\uBA74" }, { "code": "4784034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC131\uC8FC\uAD70", "dong": "\uAC00\uCC9C\uBA74" }, { "code": "4784035500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC131\uC8FC\uAD70", "dong": "\uAE08\uC218\uAC15\uC0B0\uBA74" }, { "code": "4784036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC131\uC8FC\uAD70", "dong": "\uB300\uAC00\uBA74" }, { "code": "4784037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC131\uC8FC\uAD70", "dong": "\uBCBD\uC9C4\uBA74" }, { "code": "4784031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC131\uC8FC\uAD70", "dong": "\uC120\uB0A8\uBA74" }, { "code": "4784025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC131\uC8FC\uAD70", "dong": "\uC131\uC8FC\uC74D" }, { "code": "4784033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC131\uC8FC\uAD70", "dong": "\uC218\uB95C\uBA74" }, { "code": "4784032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC131\uC8FC\uAD70", "dong": "\uC6A9\uC554\uBA74" }, { "code": "4784039000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC131\uC8FC\uAD70", "dong": "\uC6D4\uD56D\uBA74" }, { "code": "4784038000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC131\uC8FC\uAD70", "dong": "\uCD08\uC804\uBA74" }, { "code": "4717069000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uAC15\uB0A8\uB3D9" }, { "code": "4717039000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uAE38\uC548\uBA74" }, { "code": "4717037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uB0A8\uC120\uBA74" }, { "code": "4717036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uB0A8\uD6C4\uBA74" }, { "code": "4717043000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uB179\uC804\uBA74" }, { "code": "4717042000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uB3C4\uC0B0\uBA74" }, { "code": "4717052000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uBA85\uB95C\uB3D9" }, { "code": "4717032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uBD81\uD6C4\uBA74" }, { "code": "4717058500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uC11C\uAD6C\uB3D9" }, { "code": "4717033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uC11C\uD6C4\uBA74" }, { "code": "4717066000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uC1A1\uD558\uB3D9" }, { "code": "4717063000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uC548\uAE30\uB3D9" }, { "code": "4717041000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uC608\uC548\uBA74" }, { "code": "4717065000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uC625\uB3D9" }, { "code": "4717031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uC640\uB8E1\uBA74" }, { "code": "4717055500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uC6A9\uC0C1\uB3D9" }, { "code": "4717035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uC77C\uC9C1\uBA74" }, { "code": "4717040000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uC784\uB3D9\uBA74" }, { "code": "4717038000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uC784\uD558\uBA74" }, { "code": "4717051000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uC911\uAD6C\uB3D9" }, { "code": "4717060000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uD0DC\uD654\uB3D9" }, { "code": "4717062000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uD3C9\uD654\uB3D9" }, { "code": "4717025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uD48D\uC0B0\uC74D" }, { "code": "4717034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC548\uB3D9\uC2DC", "dong": "\uD48D\uCC9C\uBA74" }, { "code": "4777031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uB355\uAD70", "dong": "\uAC15\uAD6C\uBA74" }, { "code": "4777032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uB355\uAD70", "dong": "\uB0A8\uC815\uBA74" }, { "code": "4777033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uB355\uAD70", "dong": "\uB2EC\uC0B0\uBA74" }, { "code": "4777037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uB355\uAD70", "dong": "\uBCD1\uACE1\uBA74" }, { "code": "4777025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uB355\uAD70", "dong": "\uC601\uB355\uC74D" }, { "code": "4777036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uB355\uAD70", "dong": "\uC601\uD574\uBA74" }, { "code": "4777034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uB355\uAD70", "dong": "\uC9C0\uD488\uBA74" }, { "code": "4777034500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uB355\uAD70", "dong": "\uC9C0\uD488\uBA74\uC6D0\uC804\uCD9C\uC7A5\uC18C" }, { "code": "4777038000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uB355\uAD70", "dong": "\uCC3D\uC218\uBA74" }, { "code": "4777035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uB355\uAD70", "dong": "\uCD95\uC0B0\uBA74" }, { "code": "4777035500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uB355\uAD70", "dong": "\uCD95\uC0B0\uBA74\uCD95\uC0B0\uCD9C\uC7A5\uC18C" }, { "code": "4776035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC591\uAD70", "dong": "\uC11D\uBCF4\uBA74" }, { "code": "4776034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC591\uAD70", "dong": "\uC218\uBE44\uBA74" }, { "code": "4776025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC591\uAD70", "dong": "\uC601\uC591\uC74D" }, { "code": "4776033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC591\uAD70", "dong": "\uC77C\uC6D4\uBA74" }, { "code": "4776031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC591\uAD70", "dong": "\uC785\uC554\uBA74" }, { "code": "4776032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC591\uAD70", "dong": "\uCCAD\uAE30\uBA74" }, { "code": "4721062000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uAC00\uD7651\uB3D9" }, { "code": "4721063000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uAC00\uD7652\uB3D9" }, { "code": "4721038000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uB2E8\uC0B0\uBA74" }, { "code": "4721033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uBB38\uC218\uBA74" }, { "code": "4721036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uBD09\uD604\uBA74" }, { "code": "4721039000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uBD80\uC11D\uBA74" }, { "code": "4721051000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uC0C1\uB9DD\uB3D9" }, { "code": "4721037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uC21C\uD765\uBA74" }, { "code": "4721035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uC548\uC815\uBA74" }, { "code": "4721055000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uC601\uC8FC1\uB3D9" }, { "code": "4721056000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uC601\uC8FC2\uB3D9" }, { "code": "4721031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uC774\uC0B0\uBA74" }, { "code": "4721034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uC7A5\uC218\uBA74" }, { "code": "4721032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uD3C9\uC740\uBA74" }, { "code": "4721025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uD48D\uAE30\uC74D" }, { "code": "4721052500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uD558\uB9DD\uB3D9" }, { "code": "4721059000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uD734\uCC9C1\uB3D9" }, { "code": "4721060000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uD734\uCC9C2\uB3D9" }, { "code": "4721061000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uC8FC\uC2DC", "dong": "\uD734\uCC9C3\uB3D9" }, { "code": "4723038000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uCC9C\uC2DC", "dong": "\uACE0\uACBD\uBA74" }, { "code": "4723025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uCC9C\uC2DC", "dong": "\uAE08\uD638\uC74D" }, { "code": "4723055500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uCC9C\uC2DC", "dong": "\uB0A8\uBD80\uB3D9" }, { "code": "4723040000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uCC9C\uC2DC", "dong": "\uB300\uCC3D\uBA74" }, { "code": "4723051000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uCC9C\uC2DC", "dong": "\uB3D9\uBD80\uB3D9" }, { "code": "4723039000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uCC9C\uC2DC", "dong": "\uBD81\uC548\uBA74" }, { "code": "4723053500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uCC9C\uC2DC", "dong": "\uC11C\uBD80\uB3D9" }, { "code": "4723032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uCC9C\uC2DC", "dong": "\uC2E0\uB155\uBA74" }, { "code": "4723054000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uCC9C\uC2DC", "dong": "\uC644\uC0B0\uB3D9" }, { "code": "4723037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uCC9C\uC2DC", "dong": "\uC784\uACE0\uBA74" }, { "code": "4723036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uCC9C\uC2DC", "dong": "\uC790\uC591\uBA74" }, { "code": "4723052000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uCC9C\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "4723031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uCC9C\uC2DC", "dong": "\uCCAD\uD1B5\uBA74" }, { "code": "4723035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uCC9C\uC2DC", "dong": "\uD654\uB0A8\uBA74" }, { "code": "4723034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uCC9C\uC2DC", "dong": "\uD654\uBD81\uBA74" }, { "code": "4723033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC601\uCC9C\uC2DC", "dong": "\uD654\uC0B0\uBA74" }, { "code": "4790034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC608\uCC9C\uAD70", "dong": "\uAC10\uCC9C\uBA74" }, { "code": "4790039000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC608\uCC9C\uAD70", "dong": "\uAC1C\uD3EC\uBA74" }, { "code": "4790035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC608\uCC9C\uAD70", "dong": "\uBCF4\uBB38\uBA74" }, { "code": "4790025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC608\uCC9C\uAD70", "dong": "\uC608\uCC9C\uC74D" }, { "code": "4790038000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC608\uCC9C\uAD70", "dong": "\uC6A9\uAD81\uBA74" }, { "code": "4790031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC608\uCC9C\uAD70", "dong": "\uC6A9\uBB38\uBA74" }, { "code": "4790037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC608\uCC9C\uAD70", "dong": "\uC720\uCC9C\uBA74" }, { "code": "4790043000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC608\uCC9C\uAD70", "dong": "\uC740\uD48D\uBA74" }, { "code": "4790040000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC608\uCC9C\uAD70", "dong": "\uC9C0\uBCF4\uBA74" }, { "code": "4790041000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC608\uCC9C\uAD70", "dong": "\uD48D\uC591\uBA74" }, { "code": "4790025300", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC608\uCC9C\uAD70", "dong": "\uD638\uBA85\uC74D" }, { "code": "4790042000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC608\uCC9C\uAD70", "dong": "\uD6A8\uC790\uBA74" }, { "code": "4794032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC6B8\uB989\uAD70", "dong": "\uBD81\uBA74" }, { "code": "4794031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC6B8\uB989\uAD70", "dong": "\uC11C\uBA74" }, { "code": "4794031500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC6B8\uB989\uAD70", "dong": "\uC11C\uBA74\uD0DC\uD558\uCD9C\uC7A5\uC18C" }, { "code": "4794025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC6B8\uB989\uAD70", "dong": "\uC6B8\uB989\uC74D" }, { "code": "4793033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC6B8\uC9C4\uAD70", "dong": "\uADFC\uB0A8\uBA74" }, { "code": "4793039000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC6B8\uC9C4\uAD70", "dong": "\uAE08\uAC15\uC1A1\uBA74" }, { "code": "4793035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC6B8\uC9C4\uAD70", "dong": "\uAE30\uC131\uBA74" }, { "code": "4793040000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC6B8\uC9C4\uAD70", "dong": "\uB9E4\uD654\uBA74" }, { "code": "4793031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC6B8\uC9C4\uAD70", "dong": "\uBD81\uBA74" }, { "code": "4793031500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC6B8\uC9C4\uAD70", "dong": "\uBD81\uBA74\uD558\uB2F9\uCD9C\uC7A5\uC18C" }, { "code": "4793036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC6B8\uC9C4\uAD70", "dong": "\uC628\uC815\uBA74" }, { "code": "4793025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC6B8\uC9C4\uAD70", "dong": "\uC6B8\uC9C4\uC74D" }, { "code": "4793037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC6B8\uC9C4\uAD70", "dong": "\uC8FD\uBCC0\uBA74" }, { "code": "4793025300", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC6B8\uC9C4\uAD70", "dong": "\uD3C9\uD574\uC74D" }, { "code": "4793038000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC6B8\uC9C4\uAD70", "dong": "\uD6C4\uD3EC\uBA74" }, { "code": "4773036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uAC00\uC74C\uBA74" }, { "code": "4773040000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uAD6C\uCC9C\uBA74" }, { "code": "4773037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uAE08\uC131\uBA74" }, { "code": "4773044000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uB2E4\uC778\uBA74" }, { "code": "4773041000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uB2E8\uBC00\uBA74" }, { "code": "4773042000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uB2E8\uBD81\uBA74" }, { "code": "4773031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uB2E8\uCD0C\uBA74" }, { "code": "4773038000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uBD09\uC591\uBA74" }, { "code": "4773039000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uBE44\uC548\uBA74" }, { "code": "4773034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uC0AC\uACE1\uBA74" }, { "code": "4773045000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uC2E0\uD3C9\uBA74" }, { "code": "4773043000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uC548\uACC4\uBA74" }, { "code": "4773047000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uC548\uC0AC\uBA74" }, { "code": "4773046000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uC548\uD3C9\uBA74" }, { "code": "4773033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uC625\uC0B0\uBA74" }, { "code": "4773025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uC758\uC131\uC74D" }, { "code": "4773032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uC810\uACE1\uBA74" }, { "code": "4773035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uC758\uC131\uAD70", "dong": "\uCD98\uC0B0\uBA74" }, { "code": "4782031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uB3C4\uAD70", "dong": "\uAC01\uB0A8\uBA74" }, { "code": "4782033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uB3C4\uAD70", "dong": "\uAC01\uBD81\uBA74" }, { "code": "4782036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uB3C4\uAD70", "dong": "\uAE08\uCC9C\uBA74" }, { "code": "4782037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uB3C4\uAD70", "dong": "\uB9E4\uC804\uBA74" }, { "code": "4782035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uB3C4\uAD70", "dong": "\uC6B4\uBB38\uBA74" }, { "code": "4782034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uB3C4\uAD70", "dong": "\uC774\uC11C\uBA74" }, { "code": "4782025300", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uB3C4\uAD70", "dong": "\uCCAD\uB3C4\uC74D" }, { "code": "4782025400", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uB3C4\uAD70", "dong": "\uCCAD\uB3C4\uC74D\uC720\uD638\uCD9C\uC7A5\uC18C" }, { "code": "4782032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uB3C4\uAD70", "dong": "\uD48D\uAC01\uBA74" }, { "code": "4782025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uB3C4\uAD70", "dong": "\uD654\uC591\uC74D" }, { "code": "4782025100", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uB3C4\uAD70", "dong": "\uD654\uC591\uC74D\uB0A8\uC131\uD604\uCD9C\uC7A5\uC18C" }, { "code": "4775032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uC1A1\uAD70", "dong": "\uBD80\uB0A8\uBA74" }, { "code": "4775035000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uC1A1\uAD70", "dong": "\uC548\uB355\uBA74" }, { "code": "4775031500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uC1A1\uAD70", "dong": "\uC8FC\uC655\uC0B0\uBA74" }, { "code": "4775037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uC1A1\uAD70", "dong": "\uC9C4\uBCF4\uBA74" }, { "code": "4775025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uC1A1\uAD70", "dong": "\uCCAD\uC1A1\uC74D" }, { "code": "4775036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uC1A1\uAD70", "dong": "\uD30C\uCC9C\uBA74" }, { "code": "4775033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uC1A1\uAD70", "dong": "\uD604\uB3D9\uBA74" }, { "code": "4775034000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCCAD\uC1A1\uAD70", "dong": "\uD604\uC11C\uBA74" }, { "code": "4785033000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCE60\uACE1\uAD70", "dong": "\uAC00\uC0B0\uBA74" }, { "code": "4785037000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCE60\uACE1\uAD70", "dong": "\uAE30\uC0B0\uBA74" }, { "code": "4785032000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCE60\uACE1\uAD70", "dong": "\uB3D9\uBA85\uBA74" }, { "code": "4785025300", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCE60\uACE1\uAD70", "dong": "\uBD81\uC0BC\uC74D" }, { "code": "4785025600", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCE60\uACE1\uAD70", "dong": "\uC11D\uC801\uC74D" }, { "code": "4785036000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCE60\uACE1\uAD70", "dong": "\uC57D\uBAA9\uBA74" }, { "code": "4785025000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCE60\uACE1\uAD70", "dong": "\uC65C\uAD00\uC74D" }, { "code": "4785031000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uCE60\uACE1\uAD70", "dong": "\uC9C0\uCC9C\uBA74" }, { "code": "4711125000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uB0A8\uAD6C", "dong": "\uAD6C\uB8E1\uD3EC\uC74D" }, { "code": "4711131000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uB0A8\uAD6C", "dong": "\uB300\uC1A1\uBA74" }, { "code": "4711159000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uB0A8\uAD6C", "dong": "\uB300\uC774\uB3D9" }, { "code": "4711132000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uB0A8\uAD6C", "dong": "\uB3D9\uD574\uBA74" }, { "code": "4711152500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uB0A8\uAD6C", "dong": "\uC0C1\uB300\uB3D9" }, { "code": "4711155000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uB0A8\uAD6C", "dong": "\uC1A1\uB3C4\uB3D9" }, { "code": "4711125300", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uB0A8\uAD6C", "dong": "\uC5F0\uC77C\uC74D" }, { "code": "4711125600", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uB0A8\uAD6C", "dong": "\uC624\uCC9C\uC74D" }, { "code": "4711133000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uB0A8\uAD6C", "dong": "\uC7A5\uAE30\uBA74" }, { "code": "4711157000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uB0A8\uAD6C", "dong": "\uC81C\uCCA0\uB3D9" }, { "code": "4711156000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uB0A8\uAD6C", "dong": "\uCCAD\uB9BC\uB3D9" }, { "code": "4711154500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uB0A8\uAD6C", "dong": "\uD574\uB3C4\uB3D9" }, { "code": "4711135000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uB0A8\uAD6C", "dong": "\uD638\uBBF8\uACF6\uBA74" }, { "code": "4711158000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uB0A8\uAD6C", "dong": "\uD6A8\uACE1\uB3D9" }, { "code": "4711334000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uBD81\uAD6C", "dong": "\uAE30\uACC4\uBA74" }, { "code": "4711336000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uBD81\uAD6C", "dong": "\uAE30\uBD81\uBA74" }, { "code": "4711369000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uBD81\uAD6C", "dong": "\uB450\uD638\uB3D9" }, { "code": "4711333000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uBD81\uAD6C", "dong": "\uC1A1\uB77C\uBA74" }, { "code": "4711331000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uBD81\uAD6C", "dong": "\uC2E0\uAD11\uBA74" }, { "code": "4711363000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uBD81\uAD6C", "dong": "\uC591\uD559\uB3D9" }, { "code": "4711366500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uBD81\uAD6C", "dong": "\uC6A9\uD765\uB3D9" }, { "code": "4711368000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uBD81\uAD6C", "dong": "\uC6B0\uCC3D\uB3D9" }, { "code": "4711370000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uBD81\uAD6C", "dong": "\uC7A5\uB7C9\uB3D9" }, { "code": "4711365500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uBD81\uAD6C", "dong": "\uC8FD\uB3C4\uB3D9" }, { "code": "4711335000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uBD81\uAD6C", "dong": "\uC8FD\uC7A5\uBA74" }, { "code": "4711335500", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uBD81\uAD6C", "dong": "\uC8FD\uC7A5\uBA74\uC0C1\uC625\uCD9C\uC7A5\uC18C" }, { "code": "4711352000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uBD81\uAD6C", "dong": "\uC911\uC559\uB3D9" }, { "code": "4711332000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uBD81\uAD6C", "dong": "\uCCAD\uD558\uBA74" }, { "code": "4711371000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uBD81\uAD6C", "dong": "\uD658\uC5EC\uB3D9" }, { "code": "4711325000", "province": "\uACBD\uC0C1\uBD81\uB3C4", "district": "\uD3EC\uD56D\uC2DC \uBD81\uAD6C", "dong": "\uD765\uD574\uC74D" }, { "code": "2772025000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uAD70\uC704\uAD70", "dong": "\uAD70\uC704\uC74D" }, { "code": "2772033000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uAD70\uC704\uAD70", "dong": "\uBD80\uACC4\uBA74" }, { "code": "2772036000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uAD70\uC704\uAD70", "dong": "\uC0B0\uC131\uBA74" }, { "code": "2772037000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uAD70\uC704\uAD70", "dong": "\uC0BC\uAD6D\uC720\uC0AC\uBA74" }, { "code": "2772031000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uAD70\uC704\uAD70", "dong": "\uC18C\uBCF4\uBA74" }, { "code": "2772034000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uAD70\uC704\uAD70", "dong": "\uC6B0\uBCF4\uBA74" }, { "code": "2772035000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uAD70\uC704\uAD70", "dong": "\uC758\uD765\uBA74" }, { "code": "2772032000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uAD70\uC704\uAD70", "dong": "\uD6A8\uB839\uBA74" }, { "code": "2720065000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB300\uBA8510\uB3D9" }, { "code": "2720066000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB300\uBA8511\uB3D9" }, { "code": "2720056000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB300\uBA851\uB3D9" }, { "code": "2720057100", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB300\uBA852\uB3D9" }, { "code": "2720058600", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB300\uBA853\uB3D9" }, { "code": "2720059000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB300\uBA854\uB3D9" }, { "code": "2720060000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB300\uBA855\uB3D9" }, { "code": "2720061000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB300\uBA856\uB3D9" }, { "code": "2720064000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB300\uBA859\uB3D9" }, { "code": "2720053000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uBD09\uB3551\uB3D9" }, { "code": "2720054000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uBD09\uB3552\uB3D9" }, { "code": "2720055000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uBD09\uB3553\uB3D9" }, { "code": "2720051500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC774\uCC9C\uB3D9" }, { "code": "2729055500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uAC10\uC0BC\uB3D9" }, { "code": "2729062800", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uB3C4\uC6D0\uB3D9" }, { "code": "2729053500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uB450\uB9581.2\uB3D9" }, { "code": "2729055000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uB450\uB9583\uB3D9" }, { "code": "2729065000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uBCF8\uB3D9" }, { "code": "2729059000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uBCF8\uB9AC\uB3D9" }, { "code": "2729062400", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC0C1\uC7781\uB3D9" }, { "code": "2729062500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC0C1\uC7782\uB3D9" }, { "code": "2729062600", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC0C1\uC7783\uB3D9" }, { "code": "2729051500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC131\uB2F9\uB3D9" }, { "code": "2729063000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC1A1\uD6041\uB3D9" }, { "code": "2729064000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC1A1\uD6042\uB3D9" }, { "code": "2729058500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC2E0\uB2F9\uB3D9" }, { "code": "2729057100", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC6A9\uC0B01\uB3D9" }, { "code": "2729057200", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC6A9\uC0B02\uB3D9" }, { "code": "2729060100", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC6D4\uC1311\uB3D9" }, { "code": "2729060200", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC6D4\uC1312\uB3D9" }, { "code": "2729061700", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC720\uCC9C\uB3D9" }, { "code": "2729057600", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC774\uACE11\uB3D9" }, { "code": "2729057700", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC774\uACE12\uB3D9" }, { "code": "2729056800", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC7A5\uAE30\uB3D9" }, { "code": "2729056300", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC8FD\uC804\uB3D9" }, { "code": "2729061500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC11C\uAD6C", "dong": "\uC9C4\uCC9C\uB3D9" }, { "code": "2771031000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC131\uAD70", "dong": "\uAC00\uCC3D\uBA74" }, { "code": "2771026800", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC131\uAD70", "dong": "\uAD6C\uC9C0\uC74D" }, { "code": "2771025300", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC131\uAD70", "dong": "\uB17C\uACF5\uC74D" }, { "code": "2771025400", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC131\uAD70", "dong": "\uB17C\uACF5\uC74D\uACF5\uB2E8\uCD9C\uC7A5\uC18C" }, { "code": "2771025600", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC131\uAD70", "dong": "\uB2E4\uC0AC\uC74D" }, { "code": "2771025700", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC131\uAD70", "dong": "\uB2E4\uC0AC\uC74D\uC11C\uC7AC\uCD9C\uC7A5\uC18C" }, { "code": "2771026200", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC131\uAD70", "dong": "\uC625\uD3EC\uC74D" }, { "code": "2771025900", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC131\uAD70", "dong": "\uC720\uAC00\uC74D" }, { "code": "2771033000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC131\uAD70", "dong": "\uD558\uBE48\uBA74" }, { "code": "2771026500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC131\uAD70", "dong": "\uD604\uD48D\uC74D" }, { "code": "2771025000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB2EC\uC131\uAD70", "dong": "\uD654\uC6D0\uC74D" }, { "code": "2714076000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uACF5\uC0B0\uB3D9" }, { "code": "2714061500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uB3C4\uD3C9\uB3D9" }, { "code": "2714065500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uB3D9\uCD0C\uB3D9" }, { "code": "2714067000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uBC29\uCD0C\uB3D9" }, { "code": "2714062000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uBD88\uB85C.\uBD09\uBB34\uB3D9" }, { "code": "2714051000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC2E0\uC5541\uB3D9" }, { "code": "2714052000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC2E0\uC5542\uB3D9" }, { "code": "2714053000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC2E0\uC5543\uB3D9" }, { "code": "2714054000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC2E0\uC5544\uB3D9" }, { "code": "2714054100", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC2E0\uC5545\uB3D9" }, { "code": "2714055500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC2E0\uCC9C1.2\uB3D9" }, { "code": "2714057000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC2E0\uCC9C3\uB3D9" }, { "code": "2714058000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC2E0\uCC9C4\uB3D9" }, { "code": "2714072000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC548\uC2EC1\uB3D9" }, { "code": "2714073000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC548\uC2EC2\uB3D9" }, { "code": "2714074200", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC548\uC2EC3\uB3D9" }, { "code": "2714074700", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC548\uC2EC4\uB3D9" }, { "code": "2714064000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC9C0\uC800\uB3D9" }, { "code": "2714068500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uD574\uC548\uB3D9" }, { "code": "2714075500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uD601\uC2E0\uB3D9" }, { "code": "2714059000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uD6A8\uBAA91\uB3D9" }, { "code": "2714060000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uD6A8\uBAA92\uB3D9" }, { "code": "2723068000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uAC80\uB2E8\uB3D9" }, { "code": "2723051000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uACE0\uC131\uB3D9" }, { "code": "2723071500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uAD00\uBB38\uB3D9" }, { "code": "2723075000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uAD00\uC74C\uB3D9" }, { "code": "2723074500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uAD6C\uC554\uB3D9" }, { "code": "2723080000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uAD6D\uC6B0\uB3D9" }, { "code": "2723079000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB178\uC6D0\uB3D9" }, { "code": "2723064500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB300\uD604\uB3D9" }, { "code": "2723078000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB3D9\uCC9C\uB3D9" }, { "code": "2723069500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uBB34\uD0DC\uC870\uC57C\uB3D9" }, { "code": "2723067100", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uBCF5\uD6041\uB3D9" }, { "code": "2723067200", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uBCF5\uD6042\uB3D9" }, { "code": "2723061000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC0B0\uACA91\uB3D9" }, { "code": "2723062000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC0B0\uACA92\uB3D9" }, { "code": "2723063000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC0B0\uACA93\uB3D9" }, { "code": "2723063100", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC0B0\uACA94\uB3D9" }, { "code": "2723077000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC74D\uB0B4\uB3D9" }, { "code": "2723052600", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uCE60\uC131\uB3D9" }, { "code": "2723055000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uCE68\uC0B01\uB3D9" }, { "code": "2723056000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uCE68\uC0B02\uB3D9" }, { "code": "2723057000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uCE68\uC0B03\uB3D9" }, { "code": "2723072500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uD0DC\uC8041\uB3D9" }, { "code": "2723073500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uD0DC\uC8042\uB3D9" }, { "code": "2717051000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB0B4\uB2F91\uB3D9" }, { "code": "2717052500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB0B4\uB2F92.3\uB3D9" }, { "code": "2717054000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB0B4\uB2F94\uB3D9" }, { "code": "2717055000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uBE44\uC0B01\uB3D9" }, { "code": "2717056500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uBE44\uC0B02.3\uB3D9" }, { "code": "2717058000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uBE44\uC0B04\uB3D9" }, { "code": "2717059000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uBE44\uC0B05\uB3D9" }, { "code": "2717060000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uBE44\uC0B06\uB3D9" }, { "code": "2717061000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uBE44\uC0B07\uB3D9" }, { "code": "2717067500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC0C1\uC911\uC774\uB3D9" }, { "code": "2717069500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC6D0\uB300\uB3D9" }, { "code": "2717062000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uD3C9\uB9AC1\uB3D9" }, { "code": "2717063000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uD3C9\uB9AC2\uB3D9" }, { "code": "2717064000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uD3C9\uB9AC3\uB3D9" }, { "code": "2717065000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uD3C9\uB9AC4\uB3D9" }, { "code": "2717066000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uD3C9\uB9AC5\uB3D9" }, { "code": "2717066100", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uD3C9\uB9AC6\uB3D9" }, { "code": "2726067000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uACE0\uC0B01\uB3D9" }, { "code": "2726068000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uACE0\uC0B02\uB3D9" }, { "code": "2726069000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uACE0\uC0B03\uB3D9" }, { "code": "2726064000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uB450\uC0B0\uB3D9" }, { "code": "2726055000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uB9CC\uCD0C1\uB3D9" }, { "code": "2726056000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uB9CC\uCD0C2\uB3D9" }, { "code": "2726056100", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uB9CC\uCD0C3\uB3D9" }, { "code": "2726066100", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uBC94\uBB3C1\uB3D9" }, { "code": "2726066200", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uBC94\uBB3C2\uB3D9" }, { "code": "2726051000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uBC94\uC5B41\uB3D9" }, { "code": "2726052000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uBC94\uC5B42\uB3D9" }, { "code": "2726053000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uBC94\uC5B43\uB3D9" }, { "code": "2726054000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uBC94\uC5B44\uB3D9" }, { "code": "2726062000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uC0C1\uB3D9" }, { "code": "2726057000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uC218\uC1311\uAC00\uB3D9" }, { "code": "2726058000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uC218\uC1312.3\uAC00\uB3D9" }, { "code": "2726059000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uC218\uC1314\uAC00\uB3D9" }, { "code": "2726061000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uC911\uB3D9" }, { "code": "2726065100", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uC9C0\uC0B01\uB3D9" }, { "code": "2726065200", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uC9C0\uC0B02\uB3D9" }, { "code": "2726063000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uD30C\uB3D9" }, { "code": "2726060100", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uD669\uAE081\uB3D9" }, { "code": "2726060200", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC218\uC131\uAD6C", "dong": "\uD669\uAE082\uB3D9" }, { "code": "2711064000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uB0A8\uC0B01\uB3D9" }, { "code": "2711065000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uB0A8\uC0B02\uB3D9" }, { "code": "2711066000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uB0A8\uC0B03\uB3D9" }, { "code": "2711067000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uB0A8\uC0B04\uB3D9" }, { "code": "2711068000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uB300\uBD091\uB3D9" }, { "code": "2711069000", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uB300\uBD092\uB3D9" }, { "code": "2711059500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uB300\uC2E0\uB3D9" }, { "code": "2711051700", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uB3D9\uC778\uB3D9" }, { "code": "2711054500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC0BC\uB355\uB3D9" }, { "code": "2711056500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC131\uB0B41\uB3D9" }, { "code": "2711057500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC131\uB0B42\uB3D9" }, { "code": "2711058500", "province": "\uB300\uAD6C\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC131\uB0B43\uB3D9" }, { "code": "3023052000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB300\uB355\uAD6C", "dong": "\uB300\uD654\uB3D9" }, { "code": "3023057000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB300\uB355\uAD6C", "dong": "\uB355\uC554\uB3D9" }, { "code": "3023058000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB300\uB355\uAD6C", "dong": "\uBAA9\uC0C1\uB3D9" }, { "code": "3023060000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB300\uB355\uAD6C", "dong": "\uBC951\uB3D9" }, { "code": "3023061000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB300\uB355\uAD6C", "dong": "\uBC952\uB3D9" }, { "code": "3023053300", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB300\uB355\uAD6C", "dong": "\uBE44\uB798\uB3D9" }, { "code": "3023056000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB300\uB355\uAD6C", "dong": "\uC11D\uBD09\uB3D9" }, { "code": "3023054300", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB300\uB355\uAD6C", "dong": "\uC1A1\uCD0C\uB3D9" }, { "code": "3023055000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB300\uB355\uAD6C", "dong": "\uC2E0\uD0C4\uC9C4\uB3D9" }, { "code": "3023051000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB300\uB355\uAD6C", "dong": "\uC624\uC815\uB3D9" }, { "code": "3023054600", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB300\uB355\uAD6C", "dong": "\uC911\uB9AC\uB3D9" }, { "code": "3023052500", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB300\uB355\uAD6C", "dong": "\uD68C\uB355\uB3D9" }, { "code": "3011062000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uAC00\uC5911\uB3D9" }, { "code": "3011063000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uAC00\uC5912\uB3D9" }, { "code": "3011058500", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uB300\uB3D9" }, { "code": "3011072500", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uB300\uCCAD\uB3D9" }, { "code": "3011074000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC0B0\uB0B4\uB3D9" }, { "code": "3011069500", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC0BC\uC131\uB3D9" }, { "code": "3011066500", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC131\uB0A8\uB3D9" }, { "code": "3011054500", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC2E0\uC778\uB3D9" }, { "code": "3011056000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC6A9\uC6B4\uB3D9" }, { "code": "3011064000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC6A9\uC804\uB3D9" }, { "code": "3011059000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC790\uC591\uB3D9" }, { "code": "3011051500", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC911\uC559\uB3D9" }, { "code": "3011055100", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uD310\uC5541\uB3D9" }, { "code": "3011055200", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uD310\uC5542\uB3D9" }, { "code": "3011067000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uD64D\uB3C4\uB3D9" }, { "code": "3011053000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uD6A8\uB3D9" }, { "code": "3017059000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uAC00\uC218\uC6D0\uB3D9" }, { "code": "3017057000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uAC00\uC7A5\uB3D9" }, { "code": "3017058100", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uAC08\uB9C81\uB3D9" }, { "code": "3017058200", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uAC08\uB9C82\uB3D9" }, { "code": "3017059600", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uAD00\uC8001\uB3D9" }, { "code": "3017059700", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uAD00\uC8002\uB3D9" }, { "code": "3017056000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uAD34\uC815\uB3D9" }, { "code": "3017060000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uAE30\uC131\uB3D9" }, { "code": "3017057500", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB0B4\uB3D9" }, { "code": "3017052000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB3C4\uB9C81\uB3D9" }, { "code": "3017053000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB3C4\uB9C82\uB3D9" }, { "code": "3017059300", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB3C4\uC548\uB3D9" }, { "code": "3017063000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB454\uC0B01\uB3D9" }, { "code": "3017064000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB454\uC0B02\uB3D9" }, { "code": "3017066000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB454\uC0B03\uB3D9" }, { "code": "3017065000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB9CC\uB144\uB3D9" }, { "code": "3017054000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uBCC0\uB3D9" }, { "code": "3017051000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uBCF5\uC218\uB3D9" }, { "code": "3017055000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC6A9\uBB38\uB3D9" }, { "code": "3017058600", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC6D4\uD3C91\uB3D9" }, { "code": "3017058700", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC6D4\uD3C92\uB3D9" }, { "code": "3017058800", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC6D4\uD3C93\uB3D9" }, { "code": "3017053500", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC815\uB9BC\uB3D9" }, { "code": "3017055500", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uD0C4\uBC29\uB3D9" }, { "code": "3020060000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC720\uC131\uAD6C", "dong": "\uAD00\uD3C9\uB3D9" }, { "code": "3020058000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC720\uC131\uAD6C", "dong": "\uAD6C\uC989\uB3D9" }, { "code": "3020054600", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC720\uC131\uAD6C", "dong": "\uB178\uC7401\uB3D9" }, { "code": "3020054700", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC720\uC131\uAD6C", "dong": "\uB178\uC7402\uB3D9" }, { "code": "3020054800", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC720\uC131\uAD6C", "dong": "\uB178\uC7403\uB3D9" }, { "code": "3020052700", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC720\uC131\uAD6C", "dong": "\uC0C1\uB300\uB3D9" }, { "code": "3020055000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC720\uC131\uAD6C", "dong": "\uC2E0\uC131\uB3D9" }, { "code": "3020053000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC720\uC131\uAD6C", "dong": "\uC628\uCC9C1\uB3D9" }, { "code": "3020054000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC720\uC131\uAD6C", "dong": "\uC628\uCC9C2\uB3D9" }, { "code": "3020061000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC720\uC131\uAD6C", "dong": "\uC6D0\uC2E0\uD765\uB3D9" }, { "code": "3020057000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC720\uC131\uAD6C", "dong": "\uC804\uBBFC\uB3D9" }, { "code": "3020052000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC720\uC131\uAD6C", "dong": "\uC9C4\uC7A0\uB3D9" }, { "code": "3020052600", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC720\uC131\uAD6C", "dong": "\uD559\uD558\uB3D9" }, { "code": "3014063000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uB300\uC0AC\uB3D9" }, { "code": "3014057500", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uB300\uD765\uB3D9" }, { "code": "3014055000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uBAA9\uB3D9" }, { "code": "3014060500", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uBB38\uCC3D\uB3D9" }, { "code": "3014072000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uBB38\uD6541\uB3D9" }, { "code": "3014073000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uBB38\uD6542\uB3D9" }, { "code": "3014064000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uBD80\uC0AC\uB3D9" }, { "code": "3014074000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC0B0\uC131\uB3D9" }, { "code": "3014062000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC11D\uAD50\uB3D9" }, { "code": "3014067000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC624\uB958\uB3D9" }, { "code": "3014065500", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC6A9\uB450\uB3D9" }, { "code": "3014070000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC720\uCC9C1\uB3D9" }, { "code": "3014071000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC720\uCC9C2\uB3D9" }, { "code": "3014053500", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC740\uD589\uC120\uD654\uB3D9" }, { "code": "3014056000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC911\uCD0C\uB3D9" }, { "code": "3014068000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uD0DC\uD3C91\uB3D9" }, { "code": "3014069000", "province": "\uB300\uC804\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uD0DC\uD3C92\uB3D9" }, { "code": "2644058000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uAC00\uB355\uB3C4\uB3D9" }, { "code": "2644055000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uAC00\uB77D\uB3D9" }, { "code": "2644053000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uAC15\uB3D9\uB3D9" }, { "code": "2644056000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uB179\uC0B0\uB3D9" }, { "code": "2644051000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uB300\uC8001\uB3D9" }, { "code": "2644052000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uB300\uC8002\uB3D9" }, { "code": "2644053500", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uBA85\uC9C01\uB3D9" }, { "code": "2644054500", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uBA85\uC9C02\uB3D9" }, { "code": "2644059000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uC2E0\uD638\uB3D9" }, { "code": "2641068000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE08\uC815\uAD6C", "dong": "\uAD6C\uC11C\uC81C1\uB3D9" }, { "code": "2641069000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE08\uC815\uAD6C", "dong": "\uAD6C\uC11C\uC81C2\uB3D9" }, { "code": "2641055500", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE08\uC815\uAD6C", "dong": "\uAE08\uC0AC\uD68C\uB3D9\uB3D9" }, { "code": "2641070000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE08\uC815\uAD6C", "dong": "\uAE08\uC131\uB3D9" }, { "code": "2641067000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE08\uC815\uAD6C", "dong": "\uB0A8\uC0B0\uB3D9" }, { "code": "2641057000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE08\uC815\uAD6C", "dong": "\uBD80\uACE1\uC81C1\uB3D9" }, { "code": "2641058000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE08\uC815\uAD6C", "dong": "\uBD80\uACE1\uC81C2\uB3D9" }, { "code": "2641059000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE08\uC815\uAD6C", "dong": "\uBD80\uACE1\uC81C3\uB3D9" }, { "code": "2641059100", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE08\uC815\uAD6C", "dong": "\uBD80\uACE1\uC81C4\uB3D9" }, { "code": "2641051000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE08\uC815\uAD6C", "dong": "\uC11C\uC81C1\uB3D9" }, { "code": "2641052000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE08\uC815\uAD6C", "dong": "\uC11C\uC81C2\uB3D9" }, { "code": "2641053000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE08\uC815\uAD6C", "dong": "\uC11C\uC81C3\uB3D9" }, { "code": "2641063500", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE08\uC815\uAD6C", "dong": "\uC120\uB450\uAD6C\uB3D9" }, { "code": "2641060000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE08\uC815\uAD6C", "dong": "\uC7A5\uC804\uC81C1\uB3D9" }, { "code": "2641061000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE08\uC815\uAD6C", "dong": "\uC7A5\uC804\uC81C2\uB3D9" }, { "code": "2641066500", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE08\uC815\uAD6C", "dong": "\uCCAD\uB8E1\uB178\uD3EC\uB3D9" }, { "code": "2671025000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE30\uC7A5\uAD70", "dong": "\uAE30\uC7A5\uC74D" }, { "code": "2671025900", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE30\uC7A5\uAD70", "dong": "\uC77C\uAD11\uC74D" }, { "code": "2671025300", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE30\uC7A5\uAD70", "dong": "\uC7A5\uC548\uC74D" }, { "code": "2671025600", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE30\uC7A5\uAD70", "dong": "\uC815\uAD00\uC74D" }, { "code": "2671033000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uAE30\uC7A5\uAD70", "dong": "\uCCA0\uB9C8\uBA74" }, { "code": "2629062000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uAC10\uB9CC\uC81C1\uB3D9" }, { "code": "2629063000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uAC10\uB9CC\uC81C2\uB3D9" }, { "code": "2629051000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB300\uC5F0\uC81C1\uB3D9" }, { "code": "2629053000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB300\uC5F0\uC81C3\uB3D9" }, { "code": "2629054000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB300\uC5F0\uC81C4\uB3D9" }, { "code": "2629055000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB300\uC5F0\uC81C5\uB3D9" }, { "code": "2629056000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB300\uC5F0\uC81C6\uB3D9" }, { "code": "2629068000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uBB38\uD604\uC81C1\uB3D9" }, { "code": "2629069000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uBB38\uD604\uC81C2\uB3D9" }, { "code": "2629070000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uBB38\uD604\uC81C3\uB3D9" }, { "code": "2629071000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uBB38\uD604\uC81C4\uB3D9" }, { "code": "2629061000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC6A9\uB2F9\uB3D9" }, { "code": "2629057000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC6A9\uD638\uC81C1\uB3D9" }, { "code": "2629058000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC6A9\uD638\uC81C2\uB3D9" }, { "code": "2629059000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC6A9\uD638\uC81C3\uB3D9" }, { "code": "2629060000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC6A9\uD638\uC81C4\uB3D9" }, { "code": "2629064500", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC6B0\uC554\uB3D9" }, { "code": "2617065000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uBC94\uC77C\uC81C1\uB3D9" }, { "code": "2617066000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uBC94\uC77C\uC81C2\uB3D9" }, { "code": "2617068000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uBC94\uC77C\uC81C5\uB3D9" }, { "code": "2617056000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC218\uC815\uC81C1\uB3D9" }, { "code": "2617057000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC218\uC815\uC81C2\uB3D9" }, { "code": "2617059000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC218\uC815\uC81C4\uB3D9" }, { "code": "2617060000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC218\uC815\uC81C5\uB3D9" }, { "code": "2617064500", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC88C\uCC9C\uB3D9" }, { "code": "2617051000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uCD08\uB7C9\uC81C1\uB3D9" }, { "code": "2617052000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uCD08\uB7C9\uC81C2\uB3D9" }, { "code": "2617053000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uCD08\uB7C9\uC81C3\uB3D9" }, { "code": "2617055000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uCD08\uB7C9\uC81C6\uB3D9" }, { "code": "2626054500", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uB798\uAD6C", "dong": "\uBA85\uB95C\uB3D9" }, { "code": "2626076100", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uB798\uAD6C", "dong": "\uBA85\uC7A5\uC81C1\uB3D9" }, { "code": "2626076200", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uB798\uAD6C", "dong": "\uBA85\uC7A5\uC81C2\uB3D9" }, { "code": "2626052000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uB798\uAD6C", "dong": "\uBCF5\uC0B0\uB3D9" }, { "code": "2626058000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uB798\uAD6C", "dong": "\uC0AC\uC9C1\uC81C1\uB3D9" }, { "code": "2626059000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uB798\uAD6C", "dong": "\uC0AC\uC9C1\uC81C2\uB3D9" }, { "code": "2626060000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uB798\uAD6C", "dong": "\uC0AC\uC9C1\uC81C3\uB3D9" }, { "code": "2626051000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uB798\uAD6C", "dong": "\uC218\uBBFC\uB3D9" }, { "code": "2626074000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uB798\uAD6C", "dong": "\uC548\uB77D\uC81C1\uB3D9" }, { "code": "2626075000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uB798\uAD6C", "dong": "\uC548\uB77D\uC81C2\uB3D9" }, { "code": "2626055000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uB798\uAD6C", "dong": "\uC628\uCC9C\uC81C1\uB3D9" }, { "code": "2626056000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uB798\uAD6C", "dong": "\uC628\uCC9C\uC81C2\uB3D9" }, { "code": "2626057000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uB798\uAD6C", "dong": "\uC628\uCC9C\uC81C3\uB3D9" }, { "code": "2623071000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uAC00\uC57C\uC81C1\uB3D9" }, { "code": "2623072000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uAC00\uC57C\uC81C2\uB3D9" }, { "code": "2623074000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uAC1C\uAE08\uC81C1\uB3D9" }, { "code": "2623075000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uAC1C\uAE08\uC81C2\uB3D9" }, { "code": "2623076000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uAC1C\uAE08\uC81C3\uB3D9" }, { "code": "2623067000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uB2F9\uAC10\uC81C1\uB3D9" }, { "code": "2623068000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uB2F9\uAC10\uC81C2\uB3D9" }, { "code": "2623070000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uB2F9\uAC10\uC81C4\uB3D9" }, { "code": "2623077000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uBC94\uCC9C\uC81C1\uB3D9" }, { "code": "2623078000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uBC94\uCC9C\uC81C2\uB3D9" }, { "code": "2623064000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uBD80\uC554\uC81C1\uB3D9" }, { "code": "2623066000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uBD80\uC554\uC81C3\uB3D9" }, { "code": "2623051000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uBD80\uC804\uC81C1\uB3D9" }, { "code": "2623052000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uBD80\uC804\uC81C2\uB3D9" }, { "code": "2623056000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uC591\uC815\uC81C1\uB3D9" }, { "code": "2623057000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uC591\uC815\uC81C2\uB3D9" }, { "code": "2623054000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uC5F0\uC9C0\uB3D9" }, { "code": "2623060000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uC804\uD3EC\uC81C1\uB3D9" }, { "code": "2623061000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uC804\uD3EC\uC81C2\uB3D9" }, { "code": "2623055000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD80\uC0B0\uC9C4\uAD6C", "dong": "\uCD08\uC74D\uB3D9" }, { "code": "2632051000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uAD6C\uD3EC\uC81C1\uB3D9" }, { "code": "2632052000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uAD6C\uD3EC\uC81C2\uB3D9" }, { "code": "2632052100", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uAD6C\uD3EC\uC81C3\uB3D9" }, { "code": "2632053000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uAE08\uACE1\uB3D9" }, { "code": "2632055000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB355\uCC9C\uC81C1\uB3D9" }, { "code": "2632056000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB355\uCC9C\uC81C2\uB3D9" }, { "code": "2632056100", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB355\uCC9C\uC81C3\uB3D9" }, { "code": "2632057100", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB9CC\uB355\uC81C1\uB3D9" }, { "code": "2632057200", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB9CC\uB355\uC81C2\uB3D9" }, { "code": "2632057300", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB9CC\uB355\uC81C3\uB3D9" }, { "code": "2632054100", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uD654\uBA85\uC81C1\uB3D9" }, { "code": "2632054200", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uD654\uBA85\uC81C2\uB3D9" }, { "code": "2632054300", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uD654\uBA85\uC81C3\uB3D9" }, { "code": "2653064500", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uC0C1\uAD6C", "dong": "\uAC10\uC804\uB3D9" }, { "code": "2653062000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uC0C1\uAD6C", "dong": "\uAD18\uBC95\uB3D9" }, { "code": "2653060000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uC0C1\uAD6C", "dong": "\uB355\uD3EC\uC81C1\uB3D9" }, { "code": "2653061000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uC0C1\uAD6C", "dong": "\uB355\uD3EC\uC81C2\uB3D9" }, { "code": "2653059100", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uC0C1\uAD6C", "dong": "\uBAA8\uB77C\uC81C1\uB3D9" }, { "code": "2653059300", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uC0C1\uAD6C", "dong": "\uBAA8\uB77C\uC81C3\uB3D9" }, { "code": "2653058000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uC0C1\uAD6C", "dong": "\uC0BC\uB77D\uB3D9" }, { "code": "2653068000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uC0C1\uAD6C", "dong": "\uC5C4\uAD81\uB3D9" }, { "code": "2653065000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uC0C1\uAD6C", "dong": "\uC8FC\uB840\uC81C1\uB3D9" }, { "code": "2653066000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uC0C1\uAD6C", "dong": "\uC8FC\uB840\uC81C2\uB3D9" }, { "code": "2653066100", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uC0C1\uAD6C", "dong": "\uC8FC\uB840\uC81C3\uB3D9" }, { "code": "2653067000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uC0C1\uAD6C", "dong": "\uD559\uC7A5\uB3D9" }, { "code": "2638062000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uD558\uAD6C", "dong": "\uAC10\uCC9C\uC81C1\uB3D9" }, { "code": "2638063000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uD558\uAD6C", "dong": "\uAC10\uCC9C\uC81C2\uB3D9" }, { "code": "2638051000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uD558\uAD6C", "dong": "\uAD34\uC815\uC81C1\uB3D9" }, { "code": "2638052000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uD558\uAD6C", "dong": "\uAD34\uC815\uC81C2\uB3D9" }, { "code": "2638053000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uD558\uAD6C", "dong": "\uAD34\uC815\uC81C3\uB3D9" }, { "code": "2638054000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uD558\uAD6C", "dong": "\uAD34\uC815\uC81C4\uB3D9" }, { "code": "2638061000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uD558\uAD6C", "dong": "\uAD6C\uD3C9\uB3D9" }, { "code": "2638060100", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uD558\uAD6C", "dong": "\uB2E4\uB300\uC81C1\uB3D9" }, { "code": "2638060200", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uD558\uAD6C", "dong": "\uB2E4\uB300\uC81C2\uB3D9" }, { "code": "2638055000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uD558\uAD6C", "dong": "\uB2F9\uB9AC\uB3D9" }, { "code": "2638057100", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uD558\uAD6C", "dong": "\uC2E0\uD3C9\uC81C1\uB3D9" }, { "code": "2638057200", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uD558\uAD6C", "dong": "\uC2E0\uD3C9\uC81C2\uB3D9" }, { "code": "2638058000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uD558\uAD6C", "dong": "\uC7A5\uB9BC\uC81C1\uB3D9" }, { "code": "2638059000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uD558\uAD6C", "dong": "\uC7A5\uB9BC\uC81C2\uB3D9" }, { "code": "2638056100", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uD558\uAD6C", "dong": "\uD558\uB2E8\uC81C1\uB3D9" }, { "code": "2638056200", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC0AC\uD558\uAD6C", "dong": "\uD558\uB2E8\uC81C2\uB3D9" }, { "code": "2614065000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB0A8\uBD80\uBBFC\uC81C1\uB3D9" }, { "code": "2614066000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB0A8\uBD80\uBBFC\uC81C2\uB3D9" }, { "code": "2614051000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB3D9\uB300\uC2E0\uC81C1\uB3D9" }, { "code": "2614052000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB3D9\uB300\uC2E0\uC81C2\uB3D9" }, { "code": "2614053000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB3D9\uB300\uC2E0\uC81C3\uB3D9" }, { "code": "2614059000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uBD80\uBBFC\uB3D9" }, { "code": "2614054000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC11C\uB300\uC2E0\uC81C1\uB3D9" }, { "code": "2614056000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC11C\uB300\uC2E0\uC81C3\uB3D9" }, { "code": "2614057000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC11C\uB300\uC2E0\uC81C4\uB3D9" }, { "code": "2614061500", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC544\uBBF8\uB3D9" }, { "code": "2614068000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC554\uB0A8\uB3D9" }, { "code": "2614063000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uCD08\uC7A5\uB3D9" }, { "code": "2614064000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uCDA9\uBB34\uB3D9" }, { "code": "2650076000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC218\uC601\uAD6C", "dong": "\uAD11\uC548\uC81C1\uB3D9" }, { "code": "2650077000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC218\uC601\uAD6C", "dong": "\uAD11\uC548\uC81C2\uB3D9" }, { "code": "2650078000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC218\uC601\uAD6C", "dong": "\uAD11\uC548\uC81C3\uB3D9" }, { "code": "2650079000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC218\uC601\uAD6C", "dong": "\uAD11\uC548\uC81C4\uB3D9" }, { "code": "2650066000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC218\uC601\uAD6C", "dong": "\uB0A8\uCC9C\uC81C1\uB3D9" }, { "code": "2650067000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC218\uC601\uAD6C", "dong": "\uB0A8\uCC9C\uC81C2\uB3D9" }, { "code": "2650074000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC218\uC601\uAD6C", "dong": "\uB9DD\uBBF8\uC81C1\uB3D9" }, { "code": "2650075000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC218\uC601\uAD6C", "dong": "\uB9DD\uBBF8\uC81C2\uB3D9" }, { "code": "2650080000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC218\uC601\uAD6C", "dong": "\uBBFC\uB77D\uB3D9" }, { "code": "2650073000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC218\uC601\uAD6C", "dong": "\uC218\uC601\uB3D9" }, { "code": "2647061000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC81C\uAD6C", "dong": "\uAC70\uC81C\uC81C1\uB3D9" }, { "code": "2647062000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC81C\uAD6C", "dong": "\uAC70\uC81C\uC81C2\uB3D9" }, { "code": "2647063000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC81C\uAD6C", "dong": "\uAC70\uC81C\uC81C3\uB3D9" }, { "code": "2647064000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC81C\uAD6C", "dong": "\uAC70\uC81C\uC81C4\uB3D9" }, { "code": "2647065000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC81C\uAD6C", "dong": "\uC5F0\uC0B0\uC81C1\uB3D9" }, { "code": "2647066000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC81C\uAD6C", "dong": "\uC5F0\uC0B0\uC81C2\uB3D9" }, { "code": "2647067000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC81C\uAD6C", "dong": "\uC5F0\uC0B0\uC81C3\uB3D9" }, { "code": "2647068000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC81C\uAD6C", "dong": "\uC5F0\uC0B0\uC81C4\uB3D9" }, { "code": "2647069000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC81C\uAD6C", "dong": "\uC5F0\uC0B0\uC81C5\uB3D9" }, { "code": "2647070000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC81C\uAD6C", "dong": "\uC5F0\uC0B0\uC81C6\uB3D9" }, { "code": "2647072000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC81C\uAD6C", "dong": "\uC5F0\uC0B0\uC81C8\uB3D9" }, { "code": "2647073000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC81C\uAD6C", "dong": "\uC5F0\uC0B0\uC81C9\uB3D9" }, { "code": "2620053000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC601\uB3C4\uAD6C", "dong": "\uB0A8\uD56D\uB3D9" }, { "code": "2620065000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC601\uB3C4\uAD6C", "dong": "\uB3D9\uC0BC\uC81C1\uB3D9" }, { "code": "2620066000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC601\uB3C4\uAD6C", "dong": "\uB3D9\uC0BC\uC81C2\uB3D9" }, { "code": "2620067000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC601\uB3C4\uAD6C", "dong": "\uB3D9\uC0BC\uC81C3\uB3D9" }, { "code": "2620059000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC601\uB3C4\uAD6C", "dong": "\uBD09\uB798\uC81C1\uB3D9" }, { "code": "2620060500", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC601\uB3C4\uAD6C", "dong": "\uBD09\uB798\uC81C2\uB3D9" }, { "code": "2620058500", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC601\uB3C4\uAD6C", "dong": "\uC2E0\uC120\uB3D9" }, { "code": "2620054000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC601\uB3C4\uAD6C", "dong": "\uC601\uC120\uC81C1\uB3D9" }, { "code": "2620055000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC601\uB3C4\uAD6C", "dong": "\uC601\uC120\uC81C2\uB3D9" }, { "code": "2620063000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC601\uB3C4\uAD6C", "dong": "\uCCAD\uD559\uC81C1\uB3D9" }, { "code": "2620064000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC601\uB3C4\uAD6C", "dong": "\uCCAD\uD559\uC81C2\uB3D9" }, { "code": "2611057000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uAD11\uBCF5\uB3D9" }, { "code": "2611058000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uB0A8\uD3EC\uB3D9" }, { "code": "2611053000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uB300\uCCAD\uB3D9" }, { "code": "2611052000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uB3D9\uAD11\uB3D9" }, { "code": "2611054500", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uBCF4\uC218\uB3D9" }, { "code": "2611056000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uBD80\uD3C9\uB3D9" }, { "code": "2611059000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC601\uC8FC\uC81C1\uB3D9" }, { "code": "2611060000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC601\uC8FC\uC81C2\uB3D9" }, { "code": "2611051000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC911\uC559\uB3D9" }, { "code": "2635061000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uBC18\uC1A1\uC81C1\uB3D9" }, { "code": "2635062000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uBC18\uC1A1\uC81C2\uB3D9" }, { "code": "2635057000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uBC18\uC5EC\uC81C1\uB3D9" }, { "code": "2635058000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uBC18\uC5EC\uC81C2\uB3D9" }, { "code": "2635059000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uBC18\uC5EC\uC81C3\uB3D9" }, { "code": "2635059500", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uBC18\uC5EC\uC81C4\uB3D9" }, { "code": "2635056000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uC1A1\uC815\uB3D9" }, { "code": "2635051000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uC6B0\uC81C1\uB3D9" }, { "code": "2635052000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uC6B0\uC81C2\uB3D9" }, { "code": "2635052500", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uC6B0\uC81C3\uB3D9" }, { "code": "2635065000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uC7AC\uC1A1\uC81C1\uB3D9" }, { "code": "2635066000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uC7AC\uC1A1\uC81C2\uB3D9" }, { "code": "2635055100", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uC88C\uC81C1\uB3D9" }, { "code": "2635055200", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uC88C\uC81C2\uB3D9" }, { "code": "2635055300", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uC88C\uC81C3\uB3D9" }, { "code": "2635055400", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uC88C\uC81C4\uB3D9" }, { "code": "2635053000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uC911\uC81C1\uB3D9" }, { "code": "2635054000", "province": "\uBD80\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uD574\uC6B4\uB300\uAD6C", "dong": "\uC911\uC81C2\uB3D9" }, { "code": "1168066000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uAC1C\uD3EC1\uB3D9" }, { "code": "1168067000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uAC1C\uD3EC2\uB3D9" }, { "code": "1168067500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uAC1C\uD3EC3\uB3D9" }, { "code": "1168069000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uAC1C\uD3EC4\uB3D9" }, { "code": "1168052100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uB17C\uD6041\uB3D9" }, { "code": "1168053100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uB17C\uD6042\uB3D9" }, { "code": "1168060000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uB300\uCE581\uB3D9" }, { "code": "1168061000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uB300\uCE582\uB3D9" }, { "code": "1168063000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uB300\uCE584\uB3D9" }, { "code": "1168065500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uB3C4\uACE11\uB3D9" }, { "code": "1168065600", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uB3C4\uACE12\uB3D9" }, { "code": "1168058000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uC0BC\uC1311\uB3D9" }, { "code": "1168059000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uC0BC\uC1312\uB3D9" }, { "code": "1168070000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uC138\uACE1\uB3D9" }, { "code": "1168075000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uC218\uC11C\uB3D9" }, { "code": "1168051000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uC2E0\uC0AC\uB3D9" }, { "code": "1168054500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uC555\uAD6C\uC815\uB3D9" }, { "code": "1168064000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uC5ED\uC0BC1\uB3D9" }, { "code": "1168065000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uC5ED\uC0BC2\uB3D9" }, { "code": "1168073000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uC77C\uC6D01\uB3D9" }, { "code": "1168072000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uC77C\uC6D0\uBCF8\uB3D9" }, { "code": "1168056500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB0A8\uAD6C", "dong": "\uCCAD\uB2F4\uB3D9" }, { "code": "1174051500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uAC15\uC77C\uB3D9" }, { "code": "1174055000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uACE0\uB355\uC81C1\uB3D9" }, { "code": "1174056000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uACE0\uB355\uC81C2\uB3D9" }, { "code": "1174068500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uAE38\uB3D9" }, { "code": "1174069000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uB454\uCD0C\uC81C1\uB3D9" }, { "code": "1174070000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uB454\uCD0C\uC81C2\uB3D9" }, { "code": "1174053000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uBA85\uC77C\uC81C1\uB3D9" }, { "code": "1174054000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uBA85\uC77C\uC81C2\uB3D9" }, { "code": "1174052500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uC0C1\uC77C\uC81C1\uB3D9" }, { "code": "1174052600", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uC0C1\uC77C\uC81C2\uB3D9" }, { "code": "1174064000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uC131\uB0B4\uC81C1\uB3D9" }, { "code": "1174065000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uC131\uB0B4\uC81C2\uB3D9" }, { "code": "1174066000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uC131\uB0B4\uC81C3\uB3D9" }, { "code": "1174057000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uC554\uC0AC\uC81C1\uB3D9" }, { "code": "1174058000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uC554\uC0AC\uC81C2\uB3D9" }, { "code": "1174059000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uC554\uC0AC\uC81C3\uB3D9" }, { "code": "1174060000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uCC9C\uD638\uC81C1\uB3D9" }, { "code": "1174061000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uCC9C\uD638\uC81C2\uB3D9" }, { "code": "1174062000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uB3D9\uAD6C", "dong": "\uCC9C\uD638\uC81C3\uB3D9" }, { "code": "1130553500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uBD81\uAD6C", "dong": "\uBBF8\uC544\uB3D9" }, { "code": "1130559500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uBD81\uAD6C", "dong": "\uBC881\uB3D9" }, { "code": "1130560300", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uBD81\uAD6C", "dong": "\uBC882\uB3D9" }, { "code": "1130560800", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uBD81\uAD6C", "dong": "\uBC883\uB3D9" }, { "code": "1130557500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uBD81\uAD6C", "dong": "\uC0BC\uAC01\uC0B0\uB3D9" }, { "code": "1130553400", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uBD81\uAD6C", "dong": "\uC0BC\uC591\uB3D9" }, { "code": "1130554500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uBD81\uAD6C", "dong": "\uC1A1\uC911\uB3D9" }, { "code": "1130555500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uBD81\uAD6C", "dong": "\uC1A1\uCC9C\uB3D9" }, { "code": "1130561500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uBD81\uAD6C", "dong": "\uC218\uC7201\uB3D9" }, { "code": "1130562500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uBD81\uAD6C", "dong": "\uC218\uC7202\uB3D9" }, { "code": "1130563500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uBD81\uAD6C", "dong": "\uC218\uC7203\uB3D9" }, { "code": "1130564500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uBD81\uAD6C", "dong": "\uC6B0\uC774\uB3D9" }, { "code": "1130566000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uBD81\uAD6C", "dong": "\uC778\uC218\uB3D9" }, { "code": "1150060300", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uAC00\uC591\uC81C1\uB3D9" }, { "code": "1150060400", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uAC00\uC591\uC81C2\uB3D9" }, { "code": "1150060500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uAC00\uC591\uC81C3\uB3D9" }, { "code": "1150062000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uACF5\uD56D\uB3D9" }, { "code": "1150052000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uB4F1\uCD0C\uC81C1\uB3D9" }, { "code": "1150053000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uB4F1\uCD0C\uC81C2\uB3D9" }, { "code": "1150053500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uB4F1\uCD0C\uC81C3\uB3D9" }, { "code": "1150061100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uBC1C\uC0B0\uC81C1\uB3D9" }, { "code": "1150063000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uBC29\uD654\uC81C1\uB3D9" }, { "code": "1150064000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uBC29\uD654\uC81C2\uB3D9" }, { "code": "1150064100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uBC29\uD654\uC81C3\uB3D9" }, { "code": "1150051000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uC5FC\uCC3D\uB3D9" }, { "code": "1150061500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uC6B0\uC7A5\uC0B0\uB3D9" }, { "code": "1150059000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uD654\uACE1\uBCF8\uB3D9" }, { "code": "1150054000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uD654\uACE1\uC81C1\uB3D9" }, { "code": "1150055000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uD654\uACE1\uC81C2\uB3D9" }, { "code": "1150056000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uD654\uACE1\uC81C3\uB3D9" }, { "code": "1150057000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uD654\uACE1\uC81C4\uB3D9" }, { "code": "1150059100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uD654\uACE1\uC81C6\uB3D9" }, { "code": "1150059300", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC11C\uAD6C", "dong": "\uD654\uACE1\uC81C8\uB3D9" }, { "code": "1162058500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uB099\uC131\uB300\uB3D9" }, { "code": "1162077500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uB09C\uACE1\uB3D9" }, { "code": "1162071500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uB09C\uD5A5\uB3D9" }, { "code": "1162063000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uB0A8\uD604\uB3D9" }, { "code": "1162073500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uB300\uD559\uB3D9" }, { "code": "1162076500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uBBF8\uC131\uB3D9" }, { "code": "1162052500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uBCF4\uB77C\uB9E4\uB3D9" }, { "code": "1162074500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uC0BC\uC131\uB3D9" }, { "code": "1162066500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uC11C\uB9BC\uB3D9" }, { "code": "1162064500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uC11C\uC6D0\uB3D9" }, { "code": "1162056500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uC131\uD604\uB3D9" }, { "code": "1162069500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uC2E0\uB9BC\uB3D9" }, { "code": "1162068500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uC2E0\uC0AC\uB3D9" }, { "code": "1162065500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uC2E0\uC6D0\uB3D9" }, { "code": "1162060500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uC740\uCC9C\uB3D9" }, { "code": "1162062500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uC778\uD5CC\uB3D9" }, { "code": "1162072500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uC870\uC6D0\uB3D9" }, { "code": "1162061500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uC911\uC559\uB3D9" }, { "code": "1162059500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uCCAD\uB8E1\uB3D9" }, { "code": "1162054500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uCCAD\uB9BC\uB3D9" }, { "code": "1162057500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD00\uC545\uAD6C", "dong": "\uD589\uC6B4\uB3D9" }, { "code": "1121581000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC9C4\uAD6C", "dong": "\uAD11\uC7A5\uB3D9" }, { "code": "1121585000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC9C4\uAD6C", "dong": "\uAD6C\uC758\uC81C1\uB3D9" }, { "code": "1121586000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC9C4\uAD6C", "dong": "\uAD6C\uC758\uC81C2\uB3D9" }, { "code": "1121587000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC9C4\uAD6C", "dong": "\uAD6C\uC758\uC81C3\uB3D9" }, { "code": "1121573000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC9C4\uAD6C", "dong": "\uAD70\uC790\uB3D9" }, { "code": "1121578000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC9C4\uAD6C", "dong": "\uB2A5\uB3D9" }, { "code": "1121582000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC9C4\uAD6C", "dong": "\uC790\uC591\uC81C1\uB3D9" }, { "code": "1121583000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC9C4\uAD6C", "dong": "\uC790\uC591\uC81C2\uB3D9" }, { "code": "1121584000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC9C4\uAD6C", "dong": "\uC790\uC591\uC81C3\uB3D9" }, { "code": "1121584700", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC9C4\uAD6C", "dong": "\uC790\uC591\uC81C4\uB3D9" }, { "code": "1121574000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC9C4\uAD6C", "dong": "\uC911\uACE1\uC81C1\uB3D9" }, { "code": "1121575000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC9C4\uAD6C", "dong": "\uC911\uACE1\uC81C2\uB3D9" }, { "code": "1121576000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC9C4\uAD6C", "dong": "\uC911\uACE1\uC81C3\uB3D9" }, { "code": "1121577000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC9C4\uAD6C", "dong": "\uC911\uACE1\uC81C4\uB3D9" }, { "code": "1121571000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC9C4\uAD6C", "dong": "\uD654\uC591\uB3D9" }, { "code": "1153059500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB85C\uAD6C", "dong": "\uAC00\uB9AC\uBD09\uB3D9" }, { "code": "1153074000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB85C\uAD6C", "dong": "\uAC1C\uBD09\uC81C1\uB3D9" }, { "code": "1153075000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB85C\uAD6C", "dong": "\uAC1C\uBD09\uC81C2\uB3D9" }, { "code": "1153076000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB85C\uAD6C", "dong": "\uAC1C\uBD09\uC81C3\uB3D9" }, { "code": "1153072000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB85C\uAD6C", "dong": "\uACE0\uCC99\uC81C1\uB3D9" }, { "code": "1153073000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB85C\uAD6C", "dong": "\uACE0\uCC99\uC81C2\uB3D9" }, { "code": "1153052000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB85C\uAD6C", "dong": "\uAD6C\uB85C\uC81C1\uB3D9" }, { "code": "1153053000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB85C\uAD6C", "dong": "\uAD6C\uB85C\uC81C2\uB3D9" }, { "code": "1153054000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB85C\uAD6C", "dong": "\uAD6C\uB85C\uC81C3\uB3D9" }, { "code": "1153055000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB85C\uAD6C", "dong": "\uAD6C\uB85C\uC81C4\uB3D9" }, { "code": "1153056000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB85C\uAD6C", "dong": "\uAD6C\uB85C\uC81C5\uB3D9" }, { "code": "1153079000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB85C\uAD6C", "dong": "\uC218\uAD81\uB3D9" }, { "code": "1153051000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB85C\uAD6C", "dong": "\uC2E0\uB3C4\uB9BC\uB3D9" }, { "code": "1153077000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB85C\uAD6C", "dong": "\uC624\uB958\uC81C1\uB3D9" }, { "code": "1153078000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB85C\uAD6C", "dong": "\uC624\uB958\uC81C2\uB3D9" }, { "code": "1153080000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB85C\uAD6C", "dong": "\uD56D\uB3D9" }, { "code": "1154551000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAE08\uCC9C\uAD6C", "dong": "\uAC00\uC0B0\uB3D9" }, { "code": "1154561000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAE08\uCC9C\uAD6C", "dong": "\uB3C5\uC0B0\uC81C1\uB3D9" }, { "code": "1154562000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAE08\uCC9C\uAD6C", "dong": "\uB3C5\uC0B0\uC81C2\uB3D9" }, { "code": "1154563000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAE08\uCC9C\uAD6C", "dong": "\uB3C5\uC0B0\uC81C3\uB3D9" }, { "code": "1154564000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAE08\uCC9C\uAD6C", "dong": "\uB3C5\uC0B0\uC81C4\uB3D9" }, { "code": "1154567000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAE08\uCC9C\uAD6C", "dong": "\uC2DC\uD765\uC81C1\uB3D9" }, { "code": "1154568000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAE08\uCC9C\uAD6C", "dong": "\uC2DC\uD765\uC81C2\uB3D9" }, { "code": "1154569000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAE08\uCC9C\uAD6C", "dong": "\uC2DC\uD765\uC81C3\uB3D9" }, { "code": "1154570000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAE08\uCC9C\uAD6C", "dong": "\uC2DC\uD765\uC81C4\uB3D9" }, { "code": "1154571000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uAE08\uCC9C\uAD6C", "dong": "\uC2DC\uD765\uC81C5\uB3D9" }, { "code": "1135059500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uACF5\uB9891\uB3D9" }, { "code": "1135060000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uACF5\uB9892\uB3D9" }, { "code": "1135072000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uC0C1\uACC410\uB3D9" }, { "code": "1135063000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uC0C1\uACC41\uB3D9" }, { "code": "1135064000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uC0C1\uACC42\uB3D9" }, { "code": "1135066500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uC0C1\uACC43.4\uB3D9" }, { "code": "1135067000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uC0C1\uACC45\uB3D9" }, { "code": "1135069500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uC0C1\uACC46.7\uB3D9" }, { "code": "1135070000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uC0C1\uACC48\uB3D9" }, { "code": "1135071000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uC0C1\uACC49\uB3D9" }, { "code": "1135056000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uC6D4\uACC41\uB3D9" }, { "code": "1135057000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uC6D4\uACC42\uB3D9" }, { "code": "1135058000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uC6D4\uACC43\uB3D9" }, { "code": "1135062100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uC911\uACC41\uB3D9" }, { "code": "1135062500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uC911\uACC42.3\uB3D9" }, { "code": "1135062400", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uC911\uACC44\uB3D9" }, { "code": "1135061900", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uC911\uACC4\uBCF8\uB3D9" }, { "code": "1135061100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uD558\uACC41\uB3D9" }, { "code": "1135061200", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB178\uC6D0\uAD6C", "dong": "\uD558\uACC42\uB3D9" }, { "code": "1132052100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3C4\uBD09\uAD6C", "dong": "\uB3C4\uBD09\uC81C1\uB3D9" }, { "code": "1132052200", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3C4\uBD09\uAD6C", "dong": "\uB3C4\uBD09\uC81C2\uB3D9" }, { "code": "1132069000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3C4\uBD09\uAD6C", "dong": "\uBC29\uD559\uC81C1\uB3D9" }, { "code": "1132070000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3C4\uBD09\uAD6C", "dong": "\uBC29\uD559\uC81C2\uB3D9" }, { "code": "1132071000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3C4\uBD09\uAD6C", "dong": "\uBC29\uD559\uC81C3\uB3D9" }, { "code": "1132066000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3C4\uBD09\uAD6C", "dong": "\uC30D\uBB38\uC81C1\uB3D9" }, { "code": "1132067000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3C4\uBD09\uAD6C", "dong": "\uC30D\uBB38\uC81C2\uB3D9" }, { "code": "1132068000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3C4\uBD09\uAD6C", "dong": "\uC30D\uBB38\uC81C3\uB3D9" }, { "code": "1132068100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3C4\uBD09\uAD6C", "dong": "\uC30D\uBB38\uC81C4\uB3D9" }, { "code": "1132051100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3C4\uBD09\uAD6C", "dong": "\uCC3D\uC81C1\uB3D9" }, { "code": "1132051200", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3C4\uBD09\uAD6C", "dong": "\uCC3D\uC81C2\uB3D9" }, { "code": "1132051300", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3C4\uBD09\uAD6C", "dong": "\uCC3D\uC81C3\uB3D9" }, { "code": "1132051400", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3C4\uBD09\uAD6C", "dong": "\uCC3D\uC81C4\uB3D9" }, { "code": "1132051500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3C4\uBD09\uAD6C", "dong": "\uCC3D\uC81C5\uB3D9" }, { "code": "1123060000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uB300\uBB38\uAD6C", "dong": "\uB2F5\uC2ED\uB9AC\uC81C1\uB3D9" }, { "code": "1123061000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uB300\uBB38\uAD6C", "dong": "\uB2F5\uC2ED\uB9AC\uC81C2\uB3D9" }, { "code": "1123051500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uB300\uBB38\uAD6C", "dong": "\uC2E0\uC124\uB3D9" }, { "code": "1123053300", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uB300\uBB38\uAD6C", "dong": "\uC6A9\uB450\uB3D9" }, { "code": "1123074000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uB300\uBB38\uAD6C", "dong": "\uC774\uBB38\uC81C1\uB3D9" }, { "code": "1123075000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uB300\uBB38\uAD6C", "dong": "\uC774\uBB38\uC81C2\uB3D9" }, { "code": "1123065000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uB300\uBB38\uAD6C", "dong": "\uC7A5\uC548\uC81C1\uB3D9" }, { "code": "1123066000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uB300\uBB38\uAD6C", "dong": "\uC7A5\uC548\uC81C2\uB3D9" }, { "code": "1123056000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uB300\uBB38\uAD6C", "dong": "\uC804\uB18D\uC81C1\uB3D9" }, { "code": "1123057000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uB300\uBB38\uAD6C", "dong": "\uC804\uB18D\uC81C2\uB3D9" }, { "code": "1123054500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uB300\uBB38\uAD6C", "dong": "\uC81C\uAE30\uB3D9" }, { "code": "1123070500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uB300\uBB38\uAD6C", "dong": "\uCCAD\uB7C9\uB9AC\uB3D9" }, { "code": "1123071000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uB300\uBB38\uAD6C", "dong": "\uD68C\uAE30\uB3D9" }, { "code": "1123072000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uB300\uBB38\uAD6C", "dong": "\uD718\uACBD\uC81C1\uB3D9" }, { "code": "1123073000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uB300\uBB38\uAD6C", "dong": "\uD718\uACBD\uC81C2\uB3D9" }, { "code": "1159051000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uC791\uAD6C", "dong": "\uB178\uB7C9\uC9C4\uC81C1\uB3D9" }, { "code": "1159052000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uC791\uAD6C", "dong": "\uB178\uB7C9\uC9C4\uC81C2\uB3D9" }, { "code": "1159066000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uC791\uAD6C", "dong": "\uB300\uBC29\uB3D9" }, { "code": "1159062000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uC791\uAD6C", "dong": "\uC0AC\uB2F9\uC81C1\uB3D9" }, { "code": "1159063000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uC791\uAD6C", "dong": "\uC0AC\uB2F9\uC81C2\uB3D9" }, { "code": "1159064000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uC791\uAD6C", "dong": "\uC0AC\uB2F9\uC81C3\uB3D9" }, { "code": "1159065000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uC791\uAD6C", "dong": "\uC0AC\uB2F9\uC81C4\uB3D9" }, { "code": "1159065100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uC791\uAD6C", "dong": "\uC0AC\uB2F9\uC81C5\uB3D9" }, { "code": "1159053000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uC791\uAD6C", "dong": "\uC0C1\uB3C4\uC81C1\uB3D9" }, { "code": "1159054000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uC791\uAD6C", "dong": "\uC0C1\uB3C4\uC81C2\uB3D9" }, { "code": "1159055000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uC791\uAD6C", "dong": "\uC0C1\uB3C4\uC81C3\uB3D9" }, { "code": "1159056000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uC791\uAD6C", "dong": "\uC0C1\uB3C4\uC81C4\uB3D9" }, { "code": "1159067000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uC791\uAD6C", "dong": "\uC2E0\uB300\uBC29\uC81C1\uB3D9" }, { "code": "1159068000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uC791\uAD6C", "dong": "\uC2E0\uB300\uBC29\uC81C2\uB3D9" }, { "code": "1159060500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uC791\uAD6C", "dong": "\uD751\uC11D\uB3D9" }, { "code": "1144056500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB9C8\uD3EC\uAD6C", "dong": "\uACF5\uB355\uB3D9" }, { "code": "1144060000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB9C8\uD3EC\uAD6C", "dong": "\uB300\uD765\uB3D9" }, { "code": "1144058500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB9C8\uD3EC\uAD6C", "dong": "\uB3C4\uD654\uB3D9" }, { "code": "1144069000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB9C8\uD3EC\uAD6C", "dong": "\uB9DD\uC6D0\uC81C1\uB3D9" }, { "code": "1144070000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB9C8\uD3EC\uAD6C", "dong": "\uB9DD\uC6D0\uC81C2\uB3D9" }, { "code": "1144074000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB9C8\uD3EC\uAD6C", "dong": "\uC0C1\uC554\uB3D9" }, { "code": "1144065500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB9C8\uD3EC\uAD6C", "dong": "\uC11C\uAC15\uB3D9" }, { "code": "1144066000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB9C8\uD3EC\uAD6C", "dong": "\uC11C\uAD50\uB3D9" }, { "code": "1144072000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB9C8\uD3EC\uAD6C", "dong": "\uC131\uC0B0\uC81C1\uB3D9" }, { "code": "1144073000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB9C8\uD3EC\uAD6C", "dong": "\uC131\uC0B0\uC81C2\uB3D9" }, { "code": "1144063000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB9C8\uD3EC\uAD6C", "dong": "\uC2E0\uC218\uB3D9" }, { "code": "1144055500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB9C8\uD3EC\uAD6C", "dong": "\uC544\uD604\uB3D9" }, { "code": "1144071000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB9C8\uD3EC\uAD6C", "dong": "\uC5F0\uB0A8\uB3D9" }, { "code": "1144061000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB9C8\uD3EC\uAD6C", "dong": "\uC5FC\uB9AC\uB3D9" }, { "code": "1144059000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB9C8\uD3EC\uAD6C", "dong": "\uC6A9\uAC15\uB3D9" }, { "code": "1144068000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uB9C8\uD3EC\uAD6C", "dong": "\uD569\uC815\uB3D9" }, { "code": "1141069000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uB300\uBB38\uAD6C", "dong": "\uB0A8\uAC00\uC88C\uC81C1\uB3D9" }, { "code": "1141070000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uB300\uBB38\uAD6C", "dong": "\uB0A8\uAC00\uC88C\uC81C2\uB3D9" }, { "code": "1141071000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uB300\uBB38\uAD6C", "dong": "\uBD81\uAC00\uC88C\uC81C1\uB3D9" }, { "code": "1141072000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uB300\uBB38\uAD6C", "dong": "\uBD81\uAC00\uC88C\uC81C2\uB3D9" }, { "code": "1141055500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uB300\uBB38\uAD6C", "dong": "\uBD81\uC544\uD604\uB3D9" }, { "code": "1141058500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uB300\uBB38\uAD6C", "dong": "\uC2E0\uCD0C\uB3D9" }, { "code": "1141061500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uB300\uBB38\uAD6C", "dong": "\uC5F0\uD76C\uB3D9" }, { "code": "1141052000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uB300\uBB38\uAD6C", "dong": "\uCC9C\uC5F0\uB3D9" }, { "code": "1141056500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uB300\uBB38\uAD6C", "dong": "\uCDA9\uD604\uB3D9" }, { "code": "1141066000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uB300\uBB38\uAD6C", "dong": "\uD64D\uC740\uC81C1\uB3D9" }, { "code": "1141068500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uB300\uBB38\uAD6C", "dong": "\uD64D\uC740\uC81C2\uB3D9" }, { "code": "1141062000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uB300\uBB38\uAD6C", "dong": "\uD64D\uC81C\uC81C1\uB3D9" }, { "code": "1141065500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uB300\uBB38\uAD6C", "dong": "\uD64D\uC81C\uC81C2\uB3D9" }, { "code": "1141064000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uB300\uBB38\uAD6C", "dong": "\uD64D\uC81C\uC81C3\uB3D9" }, { "code": "1165066000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uB0B4\uACE1\uB3D9" }, { "code": "1165056000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uBC18\uD3EC1\uB3D9" }, { "code": "1165057000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uBC18\uD3EC2\uB3D9" }, { "code": "1165058000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uBC18\uD3EC3\uB3D9" }, { "code": "1165058100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uBC18\uD3EC4\uB3D9" }, { "code": "1165055000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uBC18\uD3EC\uBCF8\uB3D9" }, { "code": "1165060000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uBC29\uBC301\uB3D9" }, { "code": "1165061000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uBC29\uBC302\uB3D9" }, { "code": "1165062000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uBC29\uBC303\uB3D9" }, { "code": "1165062100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uBC29\uBC304\uB3D9" }, { "code": "1165059000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uBC29\uBC30\uBCF8\uB3D9" }, { "code": "1165051000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uC11C\uCD081\uB3D9" }, { "code": "1165052000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uC11C\uCD082\uB3D9" }, { "code": "1165053000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uC11C\uCD083\uB3D9" }, { "code": "1165053100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uC11C\uCD084\uB3D9" }, { "code": "1165065100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uC591\uC7AC1\uB3D9" }, { "code": "1165065200", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uC591\uC7AC2\uB3D9" }, { "code": "1165054000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uCD08\uAD6C", "dong": "\uC7A0\uC6D0\uB3D9" }, { "code": "1120059000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uAE08\uD6381\uAC00\uB3D9" }, { "code": "1120061500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uAE08\uD6382.3\uAC00\uB3D9" }, { "code": "1120062000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uAE08\uD6384\uAC00\uB3D9" }, { "code": "1120054000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uB9C8\uC7A5\uB3D9" }, { "code": "1120055000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uC0AC\uADFC\uB3D9" }, { "code": "1120065000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uC131\uC2181\uAC00\uC81C1\uB3D9" }, { "code": "1120066000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uC131\uC2181\uAC00\uC81C2\uB3D9" }, { "code": "1120067000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uC131\uC2182\uAC00\uC81C1\uB3D9" }, { "code": "1120069000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uC131\uC2182\uAC00\uC81C3\uB3D9" }, { "code": "1120072000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uC1A1\uC815\uB3D9" }, { "code": "1120064500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uC625\uC218\uB3D9" }, { "code": "1120053500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uC655\uC2ED\uB9AC\uB3C4\uC120\uB3D9" }, { "code": "1120052000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uC655\uC2ED\uB9AC\uC81C2\uB3D9" }, { "code": "1120079000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uC6A9\uB2F5\uB3D9" }, { "code": "1120058000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uC751\uBD09\uB3D9" }, { "code": "1120056000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uD589\uB2F9\uC81C1\uB3D9" }, { "code": "1120057000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uB3D9\uAD6C", "dong": "\uD589\uB2F9\uC81C2\uB3D9" }, { "code": "1129066000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uAE38\uC74C\uC81C1\uB3D9" }, { "code": "1129068500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uAE38\uC74C\uC81C2\uB3D9" }, { "code": "1129058000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uB3C8\uC554\uC81C1\uB3D9" }, { "code": "1129059000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uB3C8\uC554\uC81C2\uB3D9" }, { "code": "1129057500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uB3D9\uC120\uB3D9" }, { "code": "1129061000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uBCF4\uBB38\uB3D9" }, { "code": "1129055500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uC0BC\uC120\uB3D9" }, { "code": "1129081000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uC11D\uAD00\uB3D9" }, { "code": "1129052500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uC131\uBD81\uB3D9" }, { "code": "1129060000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uC548\uC554\uB3D9" }, { "code": "1129071500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uC6D4\uACE1\uC81C1\uB3D9" }, { "code": "1129072500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uC6D4\uACE1\uC81C2\uB3D9" }, { "code": "1129076000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uC7A5\uC704\uC81C1\uB3D9" }, { "code": "1129077000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uC7A5\uC704\uC81C2\uB3D9" }, { "code": "1129078000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uC7A5\uC704\uC81C3\uB3D9" }, { "code": "1129062000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uC815\uB989\uC81C1\uB3D9" }, { "code": "1129063000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uC815\uB989\uC81C2\uB3D9" }, { "code": "1129064000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uC815\uB989\uC81C3\uB3D9" }, { "code": "1129065000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uC815\uB989\uC81C4\uB3D9" }, { "code": "1129070500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC131\uBD81\uAD6C", "dong": "\uC885\uC554\uB3D9" }, { "code": "1171063100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uAC00\uB77D1\uB3D9" }, { "code": "1171063200", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uAC00\uB77D2\uB3D9" }, { "code": "1171062000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uAC00\uB77D\uBCF8\uB3D9" }, { "code": "1171053100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uAC70\uC5EC1\uB3D9" }, { "code": "1171053200", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uAC70\uC5EC2\uB3D9" }, { "code": "1171054000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uB9C8\uCC9C1\uB3D9" }, { "code": "1171055000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uB9C8\uCC9C2\uB3D9" }, { "code": "1171064100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uBB38\uC8151\uB3D9" }, { "code": "1171064200", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uBB38\uC8152\uB3D9" }, { "code": "1171056100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uBC29\uC7741\uB3D9" }, { "code": "1171056200", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uBC29\uC7742\uB3D9" }, { "code": "1171061000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uC0BC\uC804\uB3D9" }, { "code": "1171060000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uC11D\uCD0C\uB3D9" }, { "code": "1171058000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uC1A1\uD30C1\uB3D9" }, { "code": "1171059000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uC1A1\uD30C2\uB3D9" }, { "code": "1171057000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uC624\uAE08\uB3D9" }, { "code": "1171056600", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uC624\uB95C\uB3D9" }, { "code": "1171064700", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uC704\uB840\uB3D9" }, { "code": "1171067000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uC7A0\uC2E42\uB3D9" }, { "code": "1171068000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uC7A0\uC2E43\uB3D9" }, { "code": "1171069000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uC7A0\uC2E44\uB3D9" }, { "code": "1171071000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uC7A0\uC2E46\uB3D9" }, { "code": "1171072000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uC7A0\uC2E47\uB3D9" }, { "code": "1171065000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uC7A0\uC2E4\uBCF8\uB3D9" }, { "code": "1171064600", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uC7A5\uC9C0\uB3D9" }, { "code": "1171051000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uD48D\uB0A91\uB3D9" }, { "code": "1171052000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC1A1\uD30C\uAD6C", "dong": "\uD48D\uB0A92\uB3D9" }, { "code": "1147051000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uBAA91\uB3D9" }, { "code": "1147052000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uBAA92\uB3D9" }, { "code": "1147053000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uBAA93\uB3D9" }, { "code": "1147054000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uBAA94\uB3D9" }, { "code": "1147055000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uBAA95\uB3D9" }, { "code": "1147056000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uC2E0\uC6D41\uB3D9" }, { "code": "1147057000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uC2E0\uC6D42\uB3D9" }, { "code": "1147058000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uC2E0\uC6D43\uB3D9" }, { "code": "1147059000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uC2E0\uC6D44\uB3D9" }, { "code": "1147060000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uC2E0\uC6D45\uB3D9" }, { "code": "1147061000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uC2E0\uC6D46\uB3D9" }, { "code": "1147061100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uC2E0\uC6D47\uB3D9" }, { "code": "1147062000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uC2E0\uC8151\uB3D9" }, { "code": "1147063000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uC2E0\uC8152\uB3D9" }, { "code": "1147064000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uC2E0\uC8153\uB3D9" }, { "code": "1147065000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uC2E0\uC8154\uB3D9" }, { "code": "1147067000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uC2E0\uC8156\uB3D9" }, { "code": "1147068000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC591\uCC9C\uAD6C", "dong": "\uC2E0\uC8157\uB3D9" }, { "code": "1156055000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uB2F9\uC0B0\uC81C1\uB3D9" }, { "code": "1156056000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uB2F9\uC0B0\uC81C2\uB3D9" }, { "code": "1156070000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uB300\uB9BC\uC81C1\uB3D9" }, { "code": "1156071000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uB300\uB9BC\uC81C2\uB3D9" }, { "code": "1156072000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uB300\uB9BC\uC81C3\uB3D9" }, { "code": "1156058500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uB3C4\uB9BC\uB3D9" }, { "code": "1156060500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uBB38\uB798\uB3D9" }, { "code": "1156063000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uC2E0\uAE38\uC81C1\uB3D9" }, { "code": "1156065000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uC2E0\uAE38\uC81C3\uB3D9" }, { "code": "1156066000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uC2E0\uAE38\uC81C4\uB3D9" }, { "code": "1156067000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uC2E0\uAE38\uC81C5\uB3D9" }, { "code": "1156068000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uC2E0\uAE38\uC81C6\uB3D9" }, { "code": "1156069000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uC2E0\uAE38\uC81C7\uB3D9" }, { "code": "1156061000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uC591\uD3C9\uC81C1\uB3D9" }, { "code": "1156062000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uC591\uD3C9\uC81C2\uB3D9" }, { "code": "1156054000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uC5EC\uC758\uB3D9" }, { "code": "1156053500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uC601\uB4F1\uD3EC\uB3D9" }, { "code": "1156051500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC601\uB4F1\uD3EC\uAD6C", "dong": "\uC601\uB4F1\uD3EC\uBCF8\uB3D9" }, { "code": "1117053000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC6A9\uC0B0\uAD6C", "dong": "\uB0A8\uC601\uB3D9" }, { "code": "1117070000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC6A9\uC0B0\uAD6C", "dong": "\uBCF4\uAD11\uB3D9" }, { "code": "1117069000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC6A9\uC0B0\uAD6C", "dong": "\uC11C\uBE59\uACE0\uB3D9" }, { "code": "1117059000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC6A9\uC0B0\uAD6C", "dong": "\uC6A9\uBB38\uB3D9" }, { "code": "1117052000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC6A9\uC0B0\uAD6C", "dong": "\uC6A9\uC0B02\uAC00\uB3D9" }, { "code": "1117056000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC6A9\uC0B0\uAD6C", "dong": "\uC6D0\uD6A8\uB85C\uC81C1\uB3D9" }, { "code": "1117057000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC6A9\uC0B0\uAD6C", "dong": "\uC6D0\uD6A8\uB85C\uC81C2\uB3D9" }, { "code": "1117063000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC6A9\uC0B0\uAD6C", "dong": "\uC774\uCD0C\uC81C1\uB3D9" }, { "code": "1117064000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC6A9\uC0B0\uAD6C", "dong": "\uC774\uCD0C\uC81C2\uB3D9" }, { "code": "1117065000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC6A9\uC0B0\uAD6C", "dong": "\uC774\uD0DC\uC6D0\uC81C1\uB3D9" }, { "code": "1117066000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC6A9\uC0B0\uAD6C", "dong": "\uC774\uD0DC\uC6D0\uC81C2\uB3D9" }, { "code": "1117055500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC6A9\uC0B0\uAD6C", "dong": "\uCCAD\uD30C\uB3D9" }, { "code": "1117062500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC6A9\uC0B0\uAD6C", "dong": "\uD55C\uAC15\uB85C\uB3D9" }, { "code": "1117068500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC6A9\uC0B0\uAD6C", "dong": "\uD55C\uB0A8\uB3D9" }, { "code": "1117058000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC6A9\uC0B0\uAD6C", "dong": "\uD6A8\uCC3D\uB3D9" }, { "code": "1117051000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC6A9\uC0B0\uAD6C", "dong": "\uD6C4\uC554\uB3D9" }, { "code": "1138055100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC740\uD3C9\uAD6C", "dong": "\uAC08\uD604\uC81C1\uB3D9" }, { "code": "1138055200", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC740\uD3C9\uAD6C", "dong": "\uAC08\uD604\uC81C2\uB3D9" }, { "code": "1138056000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC740\uD3C9\uAD6C", "dong": "\uAD6C\uC0B0\uB3D9" }, { "code": "1138051000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC740\uD3C9\uAD6C", "dong": "\uB179\uBC88\uB3D9" }, { "code": "1138057000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC740\uD3C9\uAD6C", "dong": "\uB300\uC870\uB3D9" }, { "code": "1138052000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC740\uD3C9\uAD6C", "dong": "\uBD88\uAD11\uC81C1\uB3D9" }, { "code": "1138053000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC740\uD3C9\uAD6C", "dong": "\uBD88\uAD11\uC81C2\uB3D9" }, { "code": "1138065000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC740\uD3C9\uAD6C", "dong": "\uC218\uC0C9\uB3D9" }, { "code": "1138063100", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC740\uD3C9\uAD6C", "dong": "\uC2E0\uC0AC\uC81C1\uB3D9" }, { "code": "1138063200", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC740\uD3C9\uAD6C", "dong": "\uC2E0\uC0AC\uC81C2\uB3D9" }, { "code": "1138062500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC740\uD3C9\uAD6C", "dong": "\uC5ED\uCD0C\uB3D9" }, { "code": "1138058000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC740\uD3C9\uAD6C", "dong": "\uC751\uC554\uC81C1\uB3D9" }, { "code": "1138059000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC740\uD3C9\uAD6C", "dong": "\uC751\uC554\uC81C2\uB3D9" }, { "code": "1138060000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC740\uD3C9\uAD6C", "dong": "\uC751\uC554\uC81C3\uB3D9" }, { "code": "1138064000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC740\uD3C9\uAD6C", "dong": "\uC99D\uC0B0\uB3D9" }, { "code": "1138069000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC740\uD3C9\uAD6C", "dong": "\uC9C4\uAD00\uB3D9" }, { "code": "1111060000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uAC00\uD68C\uB3D9" }, { "code": "1111058000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uAD50\uB0A8\uB3D9" }, { "code": "1111057000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uBB34\uC545\uB3D9" }, { "code": "1111055000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uBD80\uC554\uB3D9" }, { "code": "1111053000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uC0AC\uC9C1\uB3D9" }, { "code": "1111054000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uC0BC\uCCAD\uB3D9" }, { "code": "1111070000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uC22D\uC778\uC81C1\uB3D9" }, { "code": "1111071000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uC22D\uC778\uC81C2\uB3D9" }, { "code": "1111064000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uC774\uD654\uB3D9" }, { "code": "1111061500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uC885\uB85C1.2.3.4\uAC00\uB3D9" }, { "code": "1111063000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uC885\uB85C5.6\uAC00\uB3D9" }, { "code": "1111067000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uCC3D\uC2E0\uC81C1\uB3D9" }, { "code": "1111068000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uCC3D\uC2E0\uC81C2\uB3D9" }, { "code": "1111069000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uCC3D\uC2E0\uC81C3\uB3D9" }, { "code": "1111051500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uCCAD\uC6B4\uD6A8\uC790\uB3D9" }, { "code": "1111056000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uD3C9\uCC3D\uB3D9" }, { "code": "1111065000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC885\uB85C\uAD6C", "dong": "\uD61C\uD654\uB3D9" }, { "code": "1114059000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uAD6C", "dong": "\uAD11\uD76C\uB3D9" }, { "code": "1114062500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uAD6C", "dong": "\uB2E4\uC0B0\uB3D9" }, { "code": "1114066500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uAD6C", "dong": "\uB3D9\uD654\uB3D9" }, { "code": "1114055000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uAD6C", "dong": "\uBA85\uB3D9" }, { "code": "1114052000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC18C\uACF5\uB3D9" }, { "code": "1114061500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC2E0\uB2F9\uB3D9" }, { "code": "1114065000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC2E0\uB2F9\uC81C5\uB3D9" }, { "code": "1114063500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC57D\uC218\uB3D9" }, { "code": "1114060500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC744\uC9C0\uB85C\uB3D9" }, { "code": "1114058000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC7A5\uCDA9\uB3D9" }, { "code": "1114068000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC911\uB9BC\uB3D9" }, { "code": "1114064500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uAD6C", "dong": "\uCCAD\uAD6C\uB3D9" }, { "code": "1114057000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uAD6C", "dong": "\uD544\uB3D9" }, { "code": "1114067000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uAD6C", "dong": "\uD669\uD559\uB3D9" }, { "code": "1114054000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uAD6C", "dong": "\uD68C\uD604\uB3D9" }, { "code": "1126065500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uB791\uAD6C", "dong": "\uB9DD\uC6B0\uBCF8\uB3D9" }, { "code": "1126066000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uB791\uAD6C", "dong": "\uB9DD\uC6B0\uC81C3\uB3D9" }, { "code": "1126056500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uB791\uAD6C", "dong": "\uBA74\uBAA9\uBCF8\uB3D9" }, { "code": "1126052000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uB791\uAD6C", "dong": "\uBA74\uBAA9\uC81C2\uB3D9" }, { "code": "1126057500", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uB791\uAD6C", "dong": "\uBA74\uBAA9\uC81C3.8\uB3D9" }, { "code": "1126054000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uB791\uAD6C", "dong": "\uBA74\uBAA9\uC81C4\uB3D9" }, { "code": "1126055000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uB791\uAD6C", "dong": "\uBA74\uBAA9\uC81C5\uB3D9" }, { "code": "1126057000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uB791\uAD6C", "dong": "\uBA74\uBAA9\uC81C7\uB3D9" }, { "code": "1126062000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uB791\uAD6C", "dong": "\uBB35\uC81C1\uB3D9" }, { "code": "1126063000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uB791\uAD6C", "dong": "\uBB35\uC81C2\uB3D9" }, { "code": "1126058000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uB791\uAD6C", "dong": "\uC0C1\uBD09\uC81C1\uB3D9" }, { "code": "1126059000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uB791\uAD6C", "dong": "\uC0C1\uBD09\uC81C2\uB3D9" }, { "code": "1126068000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uB791\uAD6C", "dong": "\uC2E0\uB0B41\uB3D9" }, { "code": "1126069000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uB791\uAD6C", "dong": "\uC2E0\uB0B42\uB3D9" }, { "code": "1126060000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uB791\uAD6C", "dong": "\uC911\uD654\uC81C1\uB3D9" }, { "code": "1126061000", "province": "\uC11C\uC6B8\uD2B9\uBCC4\uC2DC", "district": "\uC911\uB791\uAD6C", "dong": "\uC911\uD654\uC81C2\uB3D9" }, { "code": "3611055000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uACE0\uC6B4\uB3D9" }, { "code": "3611034000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uAE08\uB0A8\uBA74" }, { "code": "3611051800", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uB098\uC131\uB3D9" }, { "code": "3611058000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uB2E4\uC815\uB3D9" }, { "code": "3611057000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uB300\uD3C9\uB3D9" }, { "code": "3611052000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uB3C4\uB2F4\uB3D9" }, { "code": "3611055600", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uBC18\uACE1\uB3D9" }, { "code": "3611056000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uBCF4\uB78C\uB3D9" }, { "code": "3611033000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uBD80\uAC15\uBA74" }, { "code": "3611051500", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uC0C8\uB86C\uB3D9" }, { "code": "3611055500", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uC18C\uB2F4\uB3D9" }, { "code": "3611039000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uC18C\uC815\uBA74" }, { "code": "3611053000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uC544\uB984\uB3D9" }, { "code": "3611052300", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uC5B4\uC9C4\uB3D9" }, { "code": "3611031000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uC5F0\uAE30\uBA74" }, { "code": "3611032000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uC5F0\uB3D9\uBA74" }, { "code": "3611036000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uC5F0\uC11C\uBA74" }, { "code": "3611035000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uC7A5\uAD70\uBA74" }, { "code": "3611038000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uC804\uB3D9\uBA74" }, { "code": "3611037000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uC804\uC758\uBA74" }, { "code": "3611025000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uC870\uCE58\uC6D0\uC74D" }, { "code": "3611054000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uC885\uCD0C\uB3D9" }, { "code": "3611055800", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uC9D1\uD604\uB3D9" }, { "code": "3611051000", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uD55C\uC194\uB3D9" }, { "code": "3611052500", "province": "\uC138\uC885\uD2B9\uBCC4\uC790\uCE58\uC2DC", "district": "", "dong": "\uD574\uBC00\uB3D9" }, { "code": "3114056000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB2EC\uB3D9" }, { "code": "3114062500", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB300\uD604\uB3D9" }, { "code": "3114059500", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uBB34\uAC70\uB3D9" }, { "code": "3114057000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC0BC\uC0B0\uB3D9" }, { "code": "3114058500", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC0BC\uD638\uB3D9" }, { "code": "3114064000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC120\uC554\uB3D9" }, { "code": "3114063500", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC218\uC554\uB3D9" }, { "code": "3114051000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC2E0\uC8151\uB3D9" }, { "code": "3114052000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC2E0\uC8152\uB3D9" }, { "code": "3114053000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC2E0\uC8153\uB3D9" }, { "code": "3114054000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC2E0\uC8154\uB3D9" }, { "code": "3114055000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC2E0\uC8155\uB3D9" }, { "code": "3114067000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC57C\uC74C\uC7A5\uC0DD\uD3EC\uB3D9" }, { "code": "3114060000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC625\uB3D9" }, { "code": "3117058000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uB0A8\uBAA91\uB3D9" }, { "code": "3117059000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uB0A8\uBAA92\uB3D9" }, { "code": "3117060000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uB0A8\uBAA93\uB3D9" }, { "code": "3117054000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uB300\uC1A1\uB3D9" }, { "code": "3117051000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uBC29\uC5B4\uB3D9" }, { "code": "3117052000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC77C\uC0B0\uB3D9" }, { "code": "3117055000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC804\uD5581\uB3D9" }, { "code": "3117056000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC804\uD5582\uB3D9" }, { "code": "3117053000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uD654\uC815\uB3D9" }, { "code": "3120054000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uAC15\uB3D9\uB3D9" }, { "code": "3120051000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB18D\uC18C1\uB3D9" }, { "code": "3120052000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB18D\uC18C2\uB3D9" }, { "code": "3120053000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB18D\uC18C3\uB3D9" }, { "code": "3120057000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC1A1\uC815\uB3D9" }, { "code": "3120058000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC591\uC815\uB3D9" }, { "code": "3120059000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC5FC\uD3EC\uB3D9" }, { "code": "3120056000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uD6A8\uBB38\uB3D9" }, { "code": "3171036000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC6B8\uC8FC\uAD70", "dong": "\uB450\uB3D9\uBA74" }, { "code": "3171037000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC6B8\uC8FC\uAD70", "dong": "\uB450\uC11C\uBA74" }, { "code": "3171025900", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC6B8\uC8FC\uAD70", "dong": "\uBC94\uC11C\uC74D" }, { "code": "3171026500", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC6B8\uC8FC\uAD70", "dong": "\uC0BC\uB0A8\uC74D" }, { "code": "3171040000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC6B8\uC8FC\uAD70", "dong": "\uC0BC\uB3D9\uBA74" }, { "code": "3171038000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC6B8\uC8FC\uAD70", "dong": "\uC0C1\uBD81\uBA74" }, { "code": "3171031000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC6B8\uC8FC\uAD70", "dong": "\uC11C\uC0DD\uBA74" }, { "code": "3171025300", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC6B8\uC8FC\uAD70", "dong": "\uC5B8\uC591\uC74D" }, { "code": "3171025000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC6B8\uC8FC\uAD70", "dong": "\uC628\uC0B0\uC74D" }, { "code": "3171025600", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC6B8\uC8FC\uAD70", "dong": "\uC628\uC591\uC74D" }, { "code": "3171034000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC6B8\uC8FC\uAD70", "dong": "\uC6C5\uCD0C\uBA74" }, { "code": "3171026200", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC6B8\uC8FC\uAD70", "dong": "\uCCAD\uB7C9\uC74D" }, { "code": "3111061000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uB2E4\uC6B4\uB3D9" }, { "code": "3111052000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uBC18\uAD6C1\uB3D9" }, { "code": "3111053000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uBC18\uAD6C2\uB3D9" }, { "code": "3111062000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uBCD1\uC6011\uB3D9" }, { "code": "3111063000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uBCD1\uC6012\uB3D9" }, { "code": "3111055500", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uBCF5\uC0B0\uB3D9" }, { "code": "3111065000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC131\uC548\uB3D9" }, { "code": "3111064000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC57D\uC0AC\uB3D9" }, { "code": "3111059000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC6B0\uC815\uB3D9" }, { "code": "3111058500", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uC911\uC559\uB3D9" }, { "code": "3111060000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uD0DC\uD654\uB3D9" }, { "code": "3111051000", "province": "\uC6B8\uC0B0\uAD11\uC5ED\uC2DC", "district": "\uC911\uAD6C", "dong": "\uD559\uC131\uB3D9" }, { "code": "2871025000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC15\uD654\uAD70", "dong": "\uAC15\uD654\uC74D" }, { "code": "2871040000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC15\uD654\uAD70", "dong": "\uAD50\uB3D9\uBA74" }, { "code": "2871033000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC15\uD654\uAD70", "dong": "\uAE38\uC0C1\uBA74" }, { "code": "2871036000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC15\uD654\uAD70", "dong": "\uB0B4\uAC00\uBA74" }, { "code": "2871032000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC15\uD654\uAD70", "dong": "\uBD88\uC740\uBA74" }, { "code": "2871041000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC15\uD654\uAD70", "dong": "\uC0BC\uC0B0\uBA74" }, { "code": "2871042000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC15\uD654\uAD70", "dong": "\uC11C\uB3C4\uBA74" }, { "code": "2871042500", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC15\uD654\uAD70", "dong": "\uC11C\uB3C4\uBA74\uBCFC\uC74C\uCD9C\uC7A5\uC18C" }, { "code": "2871031000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC15\uD654\uAD70", "dong": "\uC120\uC6D0\uBA74" }, { "code": "2871039000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC15\uD654\uAD70", "dong": "\uC1A1\uD574\uBA74" }, { "code": "2871035000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC15\uD654\uAD70", "dong": "\uC591\uB3C4\uBA74" }, { "code": "2871038000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC15\uD654\uAD70", "dong": "\uC591\uC0AC\uBA74" }, { "code": "2871037000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC15\uD654\uAD70", "dong": "\uD558\uC810\uBA74" }, { "code": "2871034000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC15\uD654\uAD70", "dong": "\uD654\uB3C4\uBA74" }, { "code": "2829051000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC80\uB2E8\uAD6C", "dong": "\uAC80\uB2E8\uB3D9" }, { "code": "2829054000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC80\uB2E8\uAD6C", "dong": "\uB2F9\uD558\uB3D9" }, { "code": "2829056000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC80\uB2E8\uAD6C", "dong": "\uB9C8\uC804\uB3D9" }, { "code": "2829052000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC80\uB2E8\uAD6C", "dong": "\uBD88\uB85C\uB300\uACE1\uB3D9" }, { "code": "2829057000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC80\uB2E8\uAD6C", "dong": "\uC544\uB77C1\uB3D9" }, { "code": "2829058000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC80\uB2E8\uAD6C", "dong": "\uC544\uB77C2\uB3D9" }, { "code": "2829055000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC80\uB2E8\uAD6C", "dong": "\uC624\uB958\uC655\uAE38\uB3D9" }, { "code": "2829053000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uAC80\uB2E8\uAD6C", "dong": "\uC6D0\uB2F9\uB3D9" }, { "code": "2824561100", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uACC4\uC591\uAD6C", "dong": "\uACC4\uC0B01\uB3D9" }, { "code": "2824561200", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uACC4\uC591\uAD6C", "dong": "\uACC4\uC0B02\uB3D9" }, { "code": "2824561300", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uACC4\uC591\uAD6C", "dong": "\uACC4\uC0B03\uB3D9" }, { "code": "2824561400", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uACC4\uC591\uAD6C", "dong": "\uACC4\uC0B04\uB3D9" }, { "code": "2824571000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uACC4\uC591\uAD6C", "dong": "\uACC4\uC5911\uB3D9" }, { "code": "2824572000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uACC4\uC591\uAD6C", "dong": "\uACC4\uC5912\uB3D9" }, { "code": "2824573000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uACC4\uC591\uAD6C", "dong": "\uACC4\uC5913\uB3D9" }, { "code": "2824562100", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uACC4\uC591\uAD6C", "dong": "\uC791\uC8041\uB3D9" }, { "code": "2824562200", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uACC4\uC591\uAD6C", "dong": "\uC791\uC8042\uB3D9" }, { "code": "2824564000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uACC4\uC591\uAD6C", "dong": "\uC791\uC804\uC11C\uC6B4\uB3D9" }, { "code": "2824560100", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uACC4\uC591\uAD6C", "dong": "\uD6A8\uC1311\uB3D9" }, { "code": "2824560200", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uACC4\uC591\uAD6C", "dong": "\uD6A8\uC1312\uB3D9" }, { "code": "2820053000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uAC04\uC11D1\uB3D9" }, { "code": "2820054000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uAC04\uC11D2\uB3D9" }, { "code": "2820055000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uAC04\uC11D3\uB3D9" }, { "code": "2820055100", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uAC04\uC11D4\uB3D9" }, { "code": "2820051000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uAD6C\uC6D41\uB3D9" }, { "code": "2820052000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uAD6C\uC6D42\uB3D9" }, { "code": "2820052100", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uAD6C\uC6D43\uB3D9" }, { "code": "2820052200", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uAD6C\uC6D44\uB3D9" }, { "code": "2820066000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uB0A8\uCD0C\uB3C4\uB9BC\uB3D9" }, { "code": "2820069000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uB17C\uD6041\uB3D9" }, { "code": "2820070000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uB17C\uD6042\uB3D9" }, { "code": "2820071000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uB17C\uD604\uACE0\uC794\uB3D9" }, { "code": "2820056000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uB9CC\uC2181\uB3D9" }, { "code": "2820057000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uB9CC\uC2182\uB3D9" }, { "code": "2820058000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uB9CC\uC2183\uB3D9" }, { "code": "2820058100", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uB9CC\uC2184\uB3D9" }, { "code": "2820058200", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uB9CC\uC2185\uB3D9" }, { "code": "2820058300", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uB9CC\uC2186\uB3D9" }, { "code": "2820065500", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uC11C\uCC3D2\uB3D9" }, { "code": "2820065000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uB0A8\uB3D9\uAD6C", "dong": "\uC7A5\uC218\uC11C\uCC3D\uB3D9" }, { "code": "2817770000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uAD00\uAD50\uB3D9" }, { "code": "2817760000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uB3C4\uD6541\uB3D9" }, { "code": "2817761000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uB3C4\uD6542.3\uB3D9" }, { "code": "2817771000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uBB38\uD559\uB3D9" }, { "code": "2817752000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uC22D\uC7581.3\uB3D9" }, { "code": "2817751000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uC22D\uC7582\uB3D9" }, { "code": "2817753000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uC22D\uC7584\uB3D9" }, { "code": "2817754000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uC6A9\uD6041.4\uB3D9" }, { "code": "2817755000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uC6A9\uD6042\uB3D9" }, { "code": "2817756000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uC6A9\uD6043\uB3D9" }, { "code": "2817757000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uC6A9\uD6045\uB3D9" }, { "code": "2817762000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uC8FC\uC5481\uB3D9" }, { "code": "2817763000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uC8FC\uC5482\uB3D9" }, { "code": "2817764000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uC8FC\uC5483\uB3D9" }, { "code": "2817765000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uC8FC\uC5484\uB3D9" }, { "code": "2817766000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uC8FC\uC5485\uB3D9" }, { "code": "2817767000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uC8FC\uC5486\uB3D9" }, { "code": "2817768000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uC8FC\uC5487\uB3D9" }, { "code": "2817769000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uC8FC\uC5488\uB3D9" }, { "code": "2817758000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uD559\uC7751\uB3D9" }, { "code": "2817759000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBBF8\uCD94\uD640\uAD6C", "dong": "\uD559\uC7752\uB3D9" }, { "code": "2823764100", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uAC08\uC0B01\uB3D9" }, { "code": "2823764200", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uAC08\uC0B02\uB3D9" }, { "code": "2823765000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uBD80\uAC1C1\uB3D9" }, { "code": "2823766000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uBD80\uAC1C2\uB3D9" }, { "code": "2823766100", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uBD80\uAC1C3\uB3D9" }, { "code": "2823751000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uBD80\uD3C91\uB3D9" }, { "code": "2823752000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uBD80\uD3C92\uB3D9" }, { "code": "2823753000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uBD80\uD3C93\uB3D9" }, { "code": "2823754000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uBD80\uD3C94\uB3D9" }, { "code": "2823755000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uBD80\uD3C95\uB3D9" }, { "code": "2823756000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uBD80\uD3C96\uB3D9" }, { "code": "2823757000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uC0B0\uACE11\uB3D9" }, { "code": "2823758000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uC0B0\uACE12\uB3D9" }, { "code": "2823758100", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uC0B0\uACE13\uB3D9" }, { "code": "2823758200", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uC0B0\uACE14\uB3D9" }, { "code": "2823764600", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uC0BC\uC0B01\uB3D9" }, { "code": "2823764800", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uC0BC\uC0B02\uB3D9" }, { "code": "2823768000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uC2ED\uC8151\uB3D9" }, { "code": "2823769000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uC2ED\uC8152\uB3D9" }, { "code": "2823767000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uC77C\uC2E0\uB3D9" }, { "code": "2823759100", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uCCAD\uCC9C1\uB3D9" }, { "code": "2823759200", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uBD80\uD3C9\uAD6C", "dong": "\uCCAD\uCC9C2\uB3D9" }, { "code": "2827554200", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uD574\uAD6C", "dong": "\uAC00\uC8151\uB3D9" }, { "code": "2827554300", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uD574\uAD6C", "dong": "\uAC00\uC8152\uB3D9" }, { "code": "2827554400", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uD574\uAD6C", "dong": "\uAC00\uC8153\uB3D9" }, { "code": "2827558000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uD574\uAD6C", "dong": "\uAC00\uC88C1\uB3D9" }, { "code": "2827559000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uD574\uAD6C", "dong": "\uAC00\uC88C2\uB3D9" }, { "code": "2827560000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uD574\uAD6C", "dong": "\uAC00\uC88C3\uB3D9" }, { "code": "2827561000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uD574\uAD6C", "dong": "\uAC00\uC88C4\uB3D9" }, { "code": "2827551500", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uD574\uAD6C", "dong": "\uAC80\uC554\uACBD\uC11C\uB3D9" }, { "code": "2827555000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uD574\uAD6C", "dong": "\uC11D\uB0A81\uB3D9" }, { "code": "2827556000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uD574\uAD6C", "dong": "\uC11D\uB0A82\uB3D9" }, { "code": "2827556100", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uD574\uAD6C", "dong": "\uC11D\uB0A83\uB3D9" }, { "code": "2827557500", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uD574\uAD6C", "dong": "\uC2E0\uD604\uC6D0\uCC3D\uB3D9" }, { "code": "2827553000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uD574\uAD6C", "dong": "\uC5F0\uD76C\uB3D9" }, { "code": "2827553600", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uD574\uAD6C", "dong": "\uCCAD\uB77C1\uB3D9" }, { "code": "2827553700", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uD574\uAD6C", "dong": "\uCCAD\uB77C2\uB3D9" }, { "code": "2827553900", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC11C\uD574\uAD6C", "dong": "\uCCAD\uB77C3\uB3D9" }, { "code": "2818578000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC218\uAD6C", "dong": "\uB3D9\uCD981\uB3D9" }, { "code": "2818579000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC218\uAD6C", "dong": "\uB3D9\uCD982\uB3D9" }, { "code": "2818579500", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC218\uAD6C", "dong": "\uB3D9\uCD983\uB3D9" }, { "code": "2818575000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC218\uAD6C", "dong": "\uC120\uD559\uB3D9" }, { "code": "2818582000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC218\uAD6C", "dong": "\uC1A1\uB3C41\uB3D9" }, { "code": "2818583000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC218\uAD6C", "dong": "\uC1A1\uB3C42\uB3D9" }, { "code": "2818584000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC218\uAD6C", "dong": "\uC1A1\uB3C43\uB3D9" }, { "code": "2818585000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC218\uAD6C", "dong": "\uC1A1\uB3C44\uB3D9" }, { "code": "2818586000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC218\uAD6C", "dong": "\uC1A1\uB3C45\uB3D9" }, { "code": "2818576100", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC218\uAD6C", "dong": "\uC5F0\uC2181\uB3D9" }, { "code": "2818576200", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC218\uAD6C", "dong": "\uC5F0\uC2182\uB3D9" }, { "code": "2818576300", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC218\uAD6C", "dong": "\uC5F0\uC2183\uB3D9" }, { "code": "2818563000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC218\uAD6C", "dong": "\uC625\uB8281\uB3D9" }, { "code": "2818564000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC218\uAD6C", "dong": "\uC625\uB8282\uB3D9" }, { "code": "2818576600", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC5F0\uC218\uAD6C", "dong": "\uCCAD\uD559\uB3D9" }, { "code": "2815552000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC601\uC885\uAD6C", "dong": "\uC601\uC8851\uB3D9" }, { "code": "2815553000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC601\uC885\uAD6C", "dong": "\uC601\uC8852\uB3D9" }, { "code": "2815551000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC601\uC885\uAD6C", "dong": "\uC601\uC885\uB3D9" }, { "code": "2815556000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC601\uC885\uAD6C", "dong": "\uC6A9\uC720\uB3D9" }, { "code": "2815554000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC601\uC885\uAD6C", "dong": "\uC6B4\uC11C1\uB3D9" }, { "code": "2815555000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC601\uC885\uAD6C", "dong": "\uC6B4\uC11C2\uB3D9" }, { "code": "2872034000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC639\uC9C4\uAD70", "dong": "\uB300\uCCAD\uBA74" }, { "code": "2872034500", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC639\uC9C4\uAD70", "dong": "\uB300\uCCAD\uBA74\uC18C\uCCAD\uCD9C\uC7A5\uC18C" }, { "code": "2872035000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC639\uC9C4\uAD70", "dong": "\uB355\uC801\uBA74" }, { "code": "2872033000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC639\uC9C4\uAD70", "dong": "\uBC31\uB839\uBA74" }, { "code": "2872031000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC639\uC9C4\uAD70", "dong": "\uBD81\uB3C4\uBA74" }, { "code": "2872031500", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC639\uC9C4\uAD70", "dong": "\uBD81\uB3C4\uBA74\uC7A5\uBD09\uCD9C\uC7A5\uC18C" }, { "code": "2872038000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC639\uC9C4\uAD70", "dong": "\uC5F0\uD3C9\uBA74" }, { "code": "2872036000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC639\uC9C4\uAD70", "dong": "\uC601\uD765\uBA74" }, { "code": "2872037000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC639\uC9C4\uAD70", "dong": "\uC790\uC6D4\uBA74" }, { "code": "2872037500", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC639\uC9C4\uAD70", "dong": "\uC790\uC6D4\uBA74\uC774\uC791\uCD9C\uC7A5\uC18C" }, { "code": "2812557000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uAC1C\uD56D\uB3D9" }, { "code": "2812568000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uAE08\uCC3D\uB3D9" }, { "code": "2812554000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uB3C4\uC6D0\uB3D9" }, { "code": "2812556000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uB3D9\uC778\uCC9C\uB3D9" }, { "code": "2812558000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uB9CC\uC11D\uB3D9" }, { "code": "2812563000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uC1A1\uB9BC1\uB3D9" }, { "code": "2812564000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uC1A1\uB9BC2\uB3D9" }, { "code": "2812565000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uC1A1\uB9BC3\xB75\uB3D9" }, { "code": "2812566000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uC1A1\uB9BC4\uB3D9" }, { "code": "2812567000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uC1A1\uB9BC6\uB3D9" }, { "code": "2812561000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uC1A1\uD6041.2\uB3D9" }, { "code": "2812562000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uC1A1\uD6043\uB3D9" }, { "code": "2812551000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uC2E0\uD3EC\uB3D9" }, { "code": "2812553000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uC2E0\uD765\uB3D9" }, { "code": "2812552000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uC5F0\uC548\uB3D9" }, { "code": "2812555000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uC728\uBAA9\uB3D9" }, { "code": "2812559000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uD654\uC2181.\uD654\uD3C9\uB3D9" }, { "code": "2812560000", "province": "\uC778\uCC9C\uAD11\uC5ED\uC2DC", "district": "\uC81C\uBB3C\uD3EC\uAD6C", "dong": "\uD654\uC2182\uB3D9" }, { "code": "1278025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC9C4\uAD70", "dong": "\uAC15\uC9C4\uC74D" }, { "code": "1278031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC9C4\uAD70", "dong": "\uAD70\uB3D9\uBA74" }, { "code": "1278033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC9C4\uAD70", "dong": "\uB300\uAD6C\uBA74" }, { "code": "1278034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC9C4\uAD70", "dong": "\uB3C4\uC554\uBA74" }, { "code": "1278040000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC9C4\uAD70", "dong": "\uB9C8\uB7C9\uBA74" }, { "code": "1278038000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC9C4\uAD70", "dong": "\uBCD1\uC601\uBA74" }, { "code": "1278036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC9C4\uAD70", "dong": "\uC131\uC804\uBA74" }, { "code": "1278035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC9C4\uAD70", "dong": "\uC2E0\uC804\uBA74" }, { "code": "1278039000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC9C4\uAD70", "dong": "\uC634\uCC9C\uBA74" }, { "code": "1278037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC9C4\uAD70", "dong": "\uC791\uCC9C\uBA74" }, { "code": "1278032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAC15\uC9C4\uAD70", "dong": "\uCE60\uB7C9\uBA74" }, { "code": "1274025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uACE0\uD765\uC74D" }, { "code": "1274038000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uACFC\uC5ED\uBA74" }, { "code": "1274033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uAE08\uC0B0\uBA74" }, { "code": "1274039000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uB0A8\uC591\uBA74" }, { "code": "1274041000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uB300\uC11C\uBA74" }, { "code": "1274032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uB3C4\uB355\uBA74" }, { "code": "1274025300", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uB3C4\uC591\uC74D" }, { "code": "1274025400", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uB3C4\uC591\uC74D\uC18C\uB85D\uCD9C\uC7A5\uC18C" }, { "code": "1274025500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uB3C4\uC591\uC74D\uC2DC\uC0B0\uCD9C\uC7A5\uC18C" }, { "code": "1274034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uB3C4\uD654\uBA74" }, { "code": "1274040000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uB3D9\uAC15\uBA74" }, { "code": "1274045000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uB3D9\uC77C\uBA74" }, { "code": "1274042000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uB450\uC6D0\uBA74" }, { "code": "1274036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uBD09\uB798\uBA74" }, { "code": "1274044000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uC601\uB0A8\uBA74" }, { "code": "1274037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uC810\uC554\uBA74" }, { "code": "1274035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uD3EC\uB450\uBA74" }, { "code": "1274031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE0\uD765\uAD70", "dong": "\uD48D\uC591\uBA74" }, { "code": "1272039000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE1\uC131\uAD70", "dong": "\uACB8\uBA74" }, { "code": "1272036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE1\uC131\uAD70", "dong": "\uACE0\uB2EC\uBA74" }, { "code": "1272025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE1\uC131\uAD70", "dong": "\uACE1\uC131\uC74D" }, { "code": "1272034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE1\uC131\uAD70", "dong": "\uBAA9\uC0AC\uB3D9\uBA74" }, { "code": "1272032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE1\uC131\uAD70", "dong": "\uC0BC\uAE30\uBA74" }, { "code": "1272033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE1\uC131\uAD70", "dong": "\uC11D\uACE1\uBA74" }, { "code": "1272031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE1\uC131\uAD70", "dong": "\uC624\uACE1\uBA74" }, { "code": "1272040000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE1\uC131\uAD70", "dong": "\uC624\uC0B0\uBA74" }, { "code": "1272037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE1\uC131\uAD70", "dong": "\uC625\uACFC\uBA74" }, { "code": "1272038000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE1\uC131\uAD70", "dong": "\uC785\uBA74" }, { "code": "1272035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uACE1\uC131\uAD70", "dong": "\uC8FD\uACE1\uBA74" }, { "code": "1233054000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uB3C4\uC0B0\uB3D9" }, { "code": "1233066000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uB3D9\uACE1\uB3D9" }, { "code": "1233069000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uBCF8\uB7C9\uB3D9" }, { "code": "1233062000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uBE44\uC544\uB3D9" }, { "code": "1233068000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uC0BC\uB3C4\uB3D9" }, { "code": "1233051500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uC1A1\uC8151\uB3D9" }, { "code": "1233052500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uC1A1\uC8152\uB3D9" }, { "code": "1233063700", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uC218\uC644\uB3D9" }, { "code": "1233063000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uC2E0\uAC00\uB3D9" }, { "code": "1233070000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uC2E0\uCC3D\uB3D9" }, { "code": "1233055000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uC2E0\uD765\uB3D9" }, { "code": "1233056500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uC5B4\uB8E1\uB3D9" }, { "code": "1233058000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uC6B0\uC0B0\uB3D9" }, { "code": "1233063500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uC6B4\uB0A8\uB3D9" }, { "code": "1233060000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uC6D4\uACE11\uB3D9" }, { "code": "1233061000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uC6D4\uACE12\uB3D9" }, { "code": "1233065000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uC784\uACE1\uB3D9" }, { "code": "1233062400", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uCCA8\uB2E81\uB3D9" }, { "code": "1233062600", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uCCA8\uB2E82\uB3D9" }, { "code": "1233067000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uD3C9\uB3D9" }, { "code": "1233064000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC0B0\uAD6C", "dong": "\uD558\uB0A8\uB3D9" }, { "code": "1219051500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC591\uC2DC", "dong": "\uACE8\uC57D\uB3D9" }, { "code": "1219025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC591\uC2DC", "dong": "\uAD11\uC591\uC74D" }, { "code": "1219054000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC591\uC2DC", "dong": "\uAD11\uC601\uB3D9" }, { "code": "1219055000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC591\uC2DC", "dong": "\uAE08\uD638\uB3D9" }, { "code": "1219036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC591\uC2DC", "dong": "\uB2E4\uC555\uBA74" }, { "code": "1219031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC591\uC2DC", "dong": "\uBD09\uAC15\uBA74" }, { "code": "1219033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC591\uC2DC", "dong": "\uC625\uACE1\uBA74" }, { "code": "1219032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC591\uC2DC", "dong": "\uC625\uB8E1\uBA74" }, { "code": "1219053000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC591\uC2DC", "dong": "\uC911\uB9C8\uB3D9" }, { "code": "1219034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC591\uC2DC", "dong": "\uC9C4\uC0C1\uBA74" }, { "code": "1219035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC591\uC2DC", "dong": "\uC9C4\uC6D4\uBA74" }, { "code": "1219057000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD11\uC591\uC2DC", "dong": "\uD0DC\uC778\uB3D9" }, { "code": "1273032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB840\uAD70", "dong": "\uAC04\uC804\uBA74" }, { "code": "1273035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB840\uAD70", "dong": "\uAD11\uC758\uBA74" }, { "code": "1273025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB840\uAD70", "dong": "\uAD6C\uB840\uC74D" }, { "code": "1273034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB840\uAD70", "dong": "\uB9C8\uC0B0\uBA74" }, { "code": "1273031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB840\uAD70", "dong": "\uBB38\uCC99\uBA74" }, { "code": "1273037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB840\uAD70", "dong": "\uC0B0\uB3D9\uBA74" }, { "code": "1273036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB840\uAD70", "dong": "\uC6A9\uBC29\uBA74" }, { "code": "1273033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uAD6C\uB840\uAD70", "dong": "\uD1A0\uC9C0\uBA74" }, { "code": "1217034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uACF5\uC0B0\uBA74" }, { "code": "1217054000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uAE08\uB0A8\uB3D9" }, { "code": "1217039000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uAE08\uCC9C\uBA74" }, { "code": "1217025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uB0A8\uD3C9\uC74D" }, { "code": "1217038000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uB178\uC548\uBA74" }, { "code": "1217042000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uB2E4\uB3C4\uBA74" }, { "code": "1217036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uB2E4\uC2DC\uBA74" }, { "code": "1217035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uB3D9\uAC15\uBA74" }, { "code": "1217037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uBB38\uD3C9\uBA74" }, { "code": "1217033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uBC18\uB0A8\uBA74" }, { "code": "1217043000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uBD09\uD669\uBA74" }, { "code": "1217062000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uBE5B\uAC00\uB78C\uB3D9" }, { "code": "1217040000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uC0B0\uD3EC\uBA74" }, { "code": "1217055000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uC131\uBD81\uB3D9" }, { "code": "1217031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uC138\uC9C0\uBA74" }, { "code": "1217051000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uC1A1\uC6D4\uB3D9" }, { "code": "1217052000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uC601\uAC15\uB3D9" }, { "code": "1217058000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uC601\uC0B0\uB3D9" }, { "code": "1217032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uC655\uACE1\uBA74" }, { "code": "1217060000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB098\uC8FC\uC2DC", "dong": "\uC774\uCC3D\uB3D9" }, { "code": "1227073000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uB300\uCD0C\uB3D9" }, { "code": "1227052000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uBC29\uB9BC1\uB3D9" }, { "code": "1227053000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uBC29\uB9BC2\uB3D9" }, { "code": "1227067000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uBC31\uC6B41\uB3D9" }, { "code": "1227068000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uBC31\uC6B42\uB3D9" }, { "code": "1227053700", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uBD09\uC1201\uB3D9" }, { "code": "1227053800", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uBD09\uC1202\uB3D9" }, { "code": "1227054500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC0AC\uC9C1\uB3D9" }, { "code": "1227072000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC1A1\uC554\uB3D9" }, { "code": "1227051000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC591\uB9BC\uB3D9" }, { "code": "1227063000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC6D4\uC0B04\uB3D9" }, { "code": "1227064000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC6D4\uC0B05\uB3D9" }, { "code": "1227060500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC6D4\uC0B0\uB3D9" }, { "code": "1227069000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC8FC\uC6D41\uB3D9" }, { "code": "1227070000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC8FC\uC6D42\uB3D9" }, { "code": "1227070500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uC9C4\uC6D4\uB3D9" }, { "code": "1227071000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB0A8\uAD6C", "dong": "\uD6A8\uB355\uB3D9" }, { "code": "1271033500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB2F4\uC591\uAD70", "dong": "\uAC00\uC0AC\uBB38\uD559\uBA74" }, { "code": "1271032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB2F4\uC591\uAD70", "dong": "\uACE0\uC11C\uBA74" }, { "code": "1271037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB2F4\uC591\uAD70", "dong": "\uAE08\uC131\uBA74" }, { "code": "1271025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB2F4\uC591\uAD70", "dong": "\uB2F4\uC591\uC74D" }, { "code": "1271035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB2F4\uC591\uAD70", "dong": "\uB300\uB355\uBA74" }, { "code": "1271041000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB2F4\uC591\uAD70", "dong": "\uB300\uC804\uBA74" }, { "code": "1271036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB2F4\uC591\uAD70", "dong": "\uBB34\uC815\uBA74" }, { "code": "1271031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB2F4\uC591\uAD70", "dong": "\uBD09\uC0B0\uBA74" }, { "code": "1271040000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB2F4\uC591\uAD70", "dong": "\uC218\uBD81\uBA74" }, { "code": "1271038000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB2F4\uC591\uAD70", "dong": "\uC6A9\uBA74" }, { "code": "1271039000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB2F4\uC591\uAD70", "dong": "\uC6D4\uC0B0\uBA74" }, { "code": "1271034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB2F4\uC591\uAD70", "dong": "\uCC3D\uD3C9\uBA74" }, { "code": "1221056000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uACC4\uB9BC1\uB3D9" }, { "code": "1221057000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uACC4\uB9BC2\uB3D9" }, { "code": "1221054500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uB3D9\uBA85\uB3D9" }, { "code": "1221059000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC0B0\uC2181\uB3D9" }, { "code": "1221060000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC0B0\uC2182\uB3D9" }, { "code": "1221065500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC11C\uB0A8\uB3D9" }, { "code": "1221062000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC9C0\uC0B01\uB3D9" }, { "code": "1221063000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC9C0\uC0B02\uB3D9" }, { "code": "1221073000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC9C0\uC6D01\uB3D9" }, { "code": "1221074000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uC9C0\uC6D02\uB3D9" }, { "code": "1221052500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uCDA9\uC7A5\uB3D9" }, { "code": "1221068500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uD559\uB3D9" }, { "code": "1221071000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uB3D9\uAD6C", "dong": "\uD559\uC6B4\uB3D9" }, { "code": "1211056500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uB300\uC131\uB3D9" }, { "code": "1211064000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uB3D9\uBA85\uB3D9" }, { "code": "1211065500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uB9CC\uD638\uB3D9" }, { "code": "1211059500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uBAA9\uC6D0\uB3D9" }, { "code": "1211081000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uBD80\uC8FC\uB3D9" }, { "code": "1211080000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uBD80\uD765\uB3D9" }, { "code": "1211070500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uBD81\uD56D\uB3D9" }, { "code": "1211054500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uC0B0\uC815\uB3D9" }, { "code": "1211064500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uC0BC\uD559\uB3D9" }, { "code": "1211078000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uC0BC\uD5A5\uB3D9" }, { "code": "1211075600", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uC0C1\uB3D9" }, { "code": "1211075800", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uC2E0\uD765\uB3D9" }, { "code": "1211053500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uC5F0\uB3D9" }, { "code": "1211055400", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uC5F0\uC0B0\uB3D9" }, { "code": "1211079000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uC625\uC554\uB3D9" }, { "code": "1211051000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uC6A9\uB2F91\uB3D9" }, { "code": "1211052000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uC6A9\uB2F92\uB3D9" }, { "code": "1211074500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uC6A9\uD574\uB3D9" }, { "code": "1211055800", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uC6D0\uC0B0\uB3D9" }, { "code": "1211066000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uC720\uB2EC\uB3D9" }, { "code": "1211075000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uC774\uB85C\uB3D9" }, { "code": "1211069500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uC8FD\uAD50\uB3D9" }, { "code": "1211075700", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBAA9\uD3EC\uC2DC", "dong": "\uD558\uB2F9\uB3D9" }, { "code": "1281035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBB34\uC548\uAD70", "dong": "\uB9DD\uC6B4\uBA74" }, { "code": "1281032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBB34\uC548\uAD70", "dong": "\uBABD\uD0C4\uBA74" }, { "code": "1281025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBB34\uC548\uAD70", "dong": "\uBB34\uC548\uC74D" }, { "code": "1281025600", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBB34\uC548\uAD70", "dong": "\uC0BC\uD5A5\uC74D" }, { "code": "1281025800", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBB34\uC548\uAD70", "dong": "\uC0BC\uD5A5\uC74D\uB0A8\uC545\uCD9C\uC7A5\uC18C" }, { "code": "1281037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBB34\uC548\uAD70", "dong": "\uC6B4\uB0A8\uBA74" }, { "code": "1281025300", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBB34\uC548\uAD70", "dong": "\uC77C\uB85C\uC74D" }, { "code": "1281033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBB34\uC548\uAD70", "dong": "\uCCAD\uACC4\uBA74" }, { "code": "1281036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBB34\uC548\uAD70", "dong": "\uD574\uC81C\uBA74" }, { "code": "1281034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBB34\uC548\uAD70", "dong": "\uD604\uACBD\uBA74" }, { "code": "1275033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBCF4\uC131\uAD70", "dong": "\uACB8\uBC31\uBA74" }, { "code": "1275031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBCF4\uC131\uAD70", "dong": "\uB178\uB3D9\uBA74" }, { "code": "1275038000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBCF4\uC131\uAD70", "dong": "\uB4DD\uB7C9\uBA74" }, { "code": "1275038500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBCF4\uC131\uAD70", "dong": "\uB4DD\uB7C9\uBA74\uC608\uB2F9\uCD9C\uC7A5\uC18C" }, { "code": "1275036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBCF4\uC131\uAD70", "dong": "\uBB38\uB355\uBA74" }, { "code": "1275032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBCF4\uC131\uAD70", "dong": "\uBBF8\uB825\uBA74" }, { "code": "1275025300", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBCF4\uC131\uAD70", "dong": "\uBC8C\uAD50\uC74D" }, { "code": "1275025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBCF4\uC131\uAD70", "dong": "\uBCF4\uC131\uC74D" }, { "code": "1275035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBCF4\uC131\uAD70", "dong": "\uBCF5\uB0B4\uBA74" }, { "code": "1275040000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBCF4\uC131\uAD70", "dong": "\uC6C5\uCE58\uBA74" }, { "code": "1275034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBCF4\uC131\uAD70", "dong": "\uC728\uC5B4\uBA74" }, { "code": "1275037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBCF4\uC131\uAD70", "dong": "\uC870\uC131\uBA74" }, { "code": "1275039000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBCF4\uC131\uAD70", "dong": "\uD68C\uCC9C\uBA74" }, { "code": "1230069500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uAC74\uAD6D\uB3D9" }, { "code": "1230061500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB3D9\uB9BC\uB3D9" }, { "code": "1230066100", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB450\uC5541\uB3D9" }, { "code": "1230066200", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB450\uC5542\uB3D9" }, { "code": "1230066300", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB450\uC5543\uB3D9" }, { "code": "1230067300", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uB9E4\uACE1\uB3D9" }, { "code": "1230065000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uBB38\uD654\uB3D9" }, { "code": "1230065600", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uBB38\uD7651\uB3D9" }, { "code": "1230065700", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uBB38\uD7652\uB3D9" }, { "code": "1230066600", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC0BC\uAC01\uB3D9" }, { "code": "1230068500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC11D\uACE1\uB3D9" }, { "code": "1230058000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC2E0\uC548\uB3D9" }, { "code": "1230069700", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC2E0\uC6A9\uB3D9" }, { "code": "1230069600", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC591\uC0B0\uB3D9" }, { "code": "1230067600", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC624\uCE581\uB3D9" }, { "code": "1230067700", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC624\uCE582\uB3D9" }, { "code": "1230059000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC6A9\uBD09\uB3D9" }, { "code": "1230062000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC6B0\uC0B0\uB3D9" }, { "code": "1230060100", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC6B4\uC5541\uB3D9" }, { "code": "1230060200", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC6B4\uC5542\uB3D9" }, { "code": "1230060300", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC6B4\uC5543\uB3D9" }, { "code": "1230066900", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC77C\uACE1\uB3D9" }, { "code": "1230057000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC784\uB3D9" }, { "code": "1230055500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC911\uC559\uB3D9" }, { "code": "1230051000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC911\uD7651\uB3D9" }, { "code": "1230053500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uC911\uD765\uB3D9" }, { "code": "1230063500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uBD81\uAD6C", "dong": "\uD48D\uD5A5\uB3D9" }, { "code": "1224073000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uAD11\uCC9C\uB3D9" }, { "code": "1224082100", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uAE08\uD6381\uB3D9" }, { "code": "1224082400", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uAE08\uD6382\uB3D9" }, { "code": "1224065000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB18D\uC1311\uB3D9" }, { "code": "1224066000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB18D\uC1312\uB3D9" }, { "code": "1224084000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uB3D9\uCC9C\uB3D9" }, { "code": "1224075100", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC0C1\uBB341\uB3D9" }, { "code": "1224075200", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC0C1\uBB342\uB3D9" }, { "code": "1224080000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC11C\uCC3D\uB3D9" }, { "code": "1224059000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC5913\uB3D9" }, { "code": "1224057500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC591\uB3D9" }, { "code": "1224074000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uC720\uB355\uB3D9" }, { "code": "1224074500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uCE58\uD3C9\uB3D9" }, { "code": "1224083000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uD48D\uC554\uB3D9" }, { "code": "1224076000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uD654\uC8151\uB3D9" }, { "code": "1224077000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uD654\uC8152\uB3D9" }, { "code": "1224078000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uD654\uC8153\uB3D9" }, { "code": "1224079000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC11C\uAD6C", "dong": "\uD654\uC8154\uB3D9" }, { "code": "1215038000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uB099\uC548\uBA74" }, { "code": "1215059000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uB0A8\uC81C\uB3D9" }, { "code": "1215057000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uB355\uC5F0\uB3D9" }, { "code": "1215063500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uB3C4\uC0AC\uB3D9" }, { "code": "1215054000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uB9E4\uACE1\uB3D9" }, { "code": "1215039000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uBCC4\uB7C9\uBA74" }, { "code": "1215055000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uC0BC\uC0B0\uB3D9" }, { "code": "1215040000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uC0C1\uC0AC\uBA74" }, { "code": "1215032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uC11C\uBA74" }, { "code": "1215036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uC1A1\uAD11\uBA74" }, { "code": "1215025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uC2B9\uC8FC\uC74D" }, { "code": "1215066100", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uC655\uC8701\uB3D9" }, { "code": "1215066500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uC655\uC8702\uB3D9" }, { "code": "1215037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uC678\uC11C\uBA74" }, { "code": "1215034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uC6D4\uB4F1\uBA74" }, { "code": "1215061000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uC7A5\uCC9C\uB3D9" }, { "code": "1215060000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uC800\uC804\uB3D9" }, { "code": "1215056000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uC870\uACE1\uB3D9" }, { "code": "1215035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uC8FC\uC554\uBA74" }, { "code": "1215062000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "1215058000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uD48D\uB355\uB3D9" }, { "code": "1215031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uD574\uB8E1\uBA74" }, { "code": "1215031500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uD574\uB8E1\uBA74\uC0C1\uC0BC\uCD9C\uC7A5\uC18C" }, { "code": "1215031600", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uD574\uB8E1\uBA74\uC2E0\uB300\uCD9C\uC7A5\uC18C" }, { "code": "1215051500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uD5A5\uB3D9" }, { "code": "1215033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC21C\uCC9C\uC2DC", "dong": "\uD669\uC804\uBA74" }, { "code": "1287035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uB3C4\uCD08\uBA74" }, { "code": "1287035500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uB3C4\uCD08\uBA74\uC6B0\uC774\uB3C4\uCD9C\uC7A5\uC18C" }, { "code": "1287034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uBE44\uAE08\uBA74" }, { "code": "1287034500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uBE44\uAE08\uBA74\uC218\uCE58\uB3C4\uCD9C\uC7A5\uC18C" }, { "code": "1287038000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uC2E0\uC758\uBA74" }, { "code": "1287040000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uC548\uC88C\uBA74" }, { "code": "1287042000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uC554\uD0DC\uBA74" }, { "code": "1287025300", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uC555\uD574\uC74D" }, { "code": "1287025500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uC555\uD574\uC74D\uACE0\uC774\uB3C4\uCD9C\uC7A5\uC18C" }, { "code": "1287025400", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uC555\uD574\uC74D\uB9E4\uD654\uCD9C\uC7A5\uC18C" }, { "code": "1287032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uC784\uC790\uBA74" }, { "code": "1287033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uC790\uC740\uBA74" }, { "code": "1287039000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uC7A5\uC0B0\uBA74" }, { "code": "1287031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uC99D\uB3C4\uBA74" }, { "code": "1287031500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uC99D\uB3C4\uBA74\uBCD1\uD48D\uCD9C\uC7A5\uC18C" }, { "code": "1287025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uC9C0\uB3C4\uC74D" }, { "code": "1287025100", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uC9C0\uB3C4\uC74D\uC120\uB3C4\uCD9C\uC7A5\uC18C" }, { "code": "1287041000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uD314\uAE08\uBA74" }, { "code": "1287037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uD558\uC758\uBA74" }, { "code": "1287036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uD751\uC0B0\uBA74" }, { "code": "1287036500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uD751\uC0B0\uBA74\uAC00\uAC70\uB3C4\uCD9C\uC7A5\uC18C" }, { "code": "1287036800", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uD751\uC0B0\uBA74\uB300\uB454\uB3C4\uCD9C\uC7A5\uC18C" }, { "code": "1287036600", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uD751\uC0B0\uBA74\uD0DC\uB3C4\uCD9C\uC7A5\uC18C" }, { "code": "1287036700", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC2E0\uC548\uAD70", "dong": "\uD751\uC0B0\uBA74\uD64D\uB3C4\uCD9C\uC7A5\uC18C" }, { "code": "1213062500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uAD11\uB9BC\uB3D9" }, { "code": "1213067000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uAD6D\uB3D9" }, { "code": "1213034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uB0A8\uBA74" }, { "code": "1213065500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uB300\uAD50\uB3D9" }, { "code": "1213025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uB3CC\uC0B0\uC74D" }, { "code": "1213025100", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uB3CC\uC0B0\uC74D\uC6B0\uB450\uCD9C\uC7A5\uC18C" }, { "code": "1213025200", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uB3CC\uC0B0\uC74D\uC8FD\uD3EC\uCD9C\uC7A5\uC18C" }, { "code": "1213051500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uB3D9\uBB38\uB3D9" }, { "code": "1213074000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uB454\uB355\uB3D9" }, { "code": "1213076500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uB9CC\uB355\uB3D9" }, { "code": "1213083000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uBB18\uB3C4\uB3D9" }, { "code": "1213071000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uBB38\uC218\uB3D9" }, { "code": "1213073000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uBBF8\uD3C9\uB3D9" }, { "code": "1213036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uC0BC\uC0B0\uBA74" }, { "code": "1213082000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uC0BC\uC77C\uB3D9" }, { "code": "1213063500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uC11C\uAC15\uB3D9" }, { "code": "1213031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uC18C\uB77C\uBA74" }, { "code": "1213079000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uC2DC\uC804\uB3D9" }, { "code": "1213078000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uC30D\uBD09\uB3D9" }, { "code": "1213070000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uC5EC\uC11C\uB3D9" }, { "code": "1213080000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uC5EC\uCC9C\uB3D9" }, { "code": "1213068500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uC6D4\uD638\uB3D9" }, { "code": "1213032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uC728\uCD0C\uBA74" }, { "code": "1213081000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uC8FC\uC0BC\uB3D9" }, { "code": "1213057000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "1213060000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uCDA9\uBB34\uB3D9" }, { "code": "1213053500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uD55C\uB824\uB3D9" }, { "code": "1213033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uD654\uC591\uBA74" }, { "code": "1213035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uD654\uC815\uBA74" }, { "code": "1213035600", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC5EC\uC218\uC2DC", "dong": "\uD654\uC815\uBA74\uAC1C\uB3C4\uCD9C\uC7A5\uC18C" }, { "code": "1283035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uAD11\uAD70", "dong": "\uAD70\uB0A8\uBA74" }, { "code": "1283034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uAD11\uAD70", "dong": "\uAD70\uC11C\uBA74" }, { "code": "1283038000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uAD11\uAD70", "dong": "\uB099\uC6D4\uBA74" }, { "code": "1283038500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uAD11\uAD70", "dong": "\uB099\uC6D4\uBA74\uC548\uB9C8\uCD9C\uC7A5\uC18C" }, { "code": "1283031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uAD11\uAD70", "dong": "\uB300\uB9C8\uBA74" }, { "code": "1283032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uAD11\uAD70", "dong": "\uBB18\uB7C9\uBA74" }, { "code": "1283025300", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uAD11\uAD70", "dong": "\uBC31\uC218\uC74D" }, { "code": "1283037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uAD11\uAD70", "dong": "\uBC95\uC131\uBA74" }, { "code": "1283033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uAD11\uAD70", "dong": "\uBD88\uAC11\uBA74" }, { "code": "1283036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uAD11\uAD70", "dong": "\uC5FC\uC0B0\uBA74" }, { "code": "1283025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uAD11\uAD70", "dong": "\uC601\uAD11\uC74D" }, { "code": "1283025600", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uAD11\uAD70", "dong": "\uD64D\uB18D\uC74D" }, { "code": "1280036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uC554\uAD70", "dong": "\uAD70\uC11C\uBA74" }, { "code": "1280032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uC554\uAD70", "dong": "\uAE08\uC815\uBA74" }, { "code": "1280031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uC554\uAD70", "dong": "\uB355\uC9C4\uBA74" }, { "code": "1280035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uC554\uAD70", "dong": "\uB3C4\uD3EC\uBA74" }, { "code": "1280039000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uC554\uAD70", "dong": "\uBBF8\uC554\uBA74" }, { "code": "1280025300", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uC554\uAD70", "dong": "\uC0BC\uD638\uC74D" }, { "code": "1280025400", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uC554\uAD70", "dong": "\uC0BC\uD638\uC74D\uC11C\uBD80\uCD9C\uC7A5\uC18C" }, { "code": "1280037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uC554\uAD70", "dong": "\uC11C\uD638\uBA74" }, { "code": "1280034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uC554\uAD70", "dong": "\uC2DC\uC885\uBA74" }, { "code": "1280033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uC554\uAD70", "dong": "\uC2E0\uBD81\uBA74" }, { "code": "1280025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uC554\uAD70", "dong": "\uC601\uC554\uC74D" }, { "code": "1280038000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC601\uC554\uAD70", "dong": "\uD559\uC0B0\uBA74" }, { "code": "1285033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC644\uB3C4\uAD70", "dong": "\uACE0\uAE08\uBA74" }, { "code": "1285031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC644\uB3C4\uAD70", "dong": "\uAD70\uC678\uBA74" }, { "code": "1285037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC644\uB3C4\uAD70", "dong": "\uAE08\uB2F9\uBA74" }, { "code": "1285025300", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC644\uB3C4\uAD70", "dong": "\uAE08\uC77C\uC74D" }, { "code": "1285025600", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC644\uB3C4\uAD70", "dong": "\uB178\uD654\uC74D" }, { "code": "1285029000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC644\uB3C4\uAD70", "dong": "\uB178\uD654\uC74D\uB119\uB3C4\uCD9C\uC7A5\uC18C" }, { "code": "1285038000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC644\uB3C4\uAD70", "dong": "\uBCF4\uAE38\uBA74" }, { "code": "1285039000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC644\uB3C4\uAD70", "dong": "\uC0DD\uC77C\uBA74" }, { "code": "1285036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC644\uB3C4\uAD70", "dong": "\uC18C\uC548\uBA74" }, { "code": "1285032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC644\uB3C4\uAD70", "dong": "\uC2E0\uC9C0\uBA74" }, { "code": "1285034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC644\uB3C4\uAD70", "dong": "\uC57D\uC0B0\uBA74" }, { "code": "1285025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC644\uB3C4\uAD70", "dong": "\uC644\uB3C4\uC74D" }, { "code": "1285035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC644\uB3C4\uAD70", "dong": "\uCCAD\uC0B0\uBA74" }, { "code": "1285035500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC644\uB3C4\uAD70", "dong": "\uCCAD\uC0B0\uBA74\uBAA8\uB3C4\uCD9C\uC7A5\uC18C" }, { "code": "1284032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uC131\uAD70", "dong": "\uB0A8\uBA74" }, { "code": "1284033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uC131\uAD70", "dong": "\uB3D9\uD654\uBA74" }, { "code": "1284039000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uC131\uAD70", "dong": "\uBD81\uC774\uBA74" }, { "code": "1284038000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uC131\uAD70", "dong": "\uBD81\uC77C\uBA74" }, { "code": "1284040000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uC131\uAD70", "dong": "\uBD81\uD558\uBA74" }, { "code": "1284035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uC131\uAD70", "dong": "\uC0BC\uACC4\uBA74" }, { "code": "1284034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uC131\uAD70", "dong": "\uC0BC\uC11C\uBA74" }, { "code": "1284037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uC131\uAD70", "dong": "\uC11C\uC0BC\uBA74" }, { "code": "1284025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uC131\uAD70", "dong": "\uC7A5\uC131\uC74D" }, { "code": "1284031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uC131\uAD70", "dong": "\uC9C4\uC6D0\uBA74" }, { "code": "1284036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uC131\uAD70", "dong": "\uD669\uB8E1\uBA74" }, { "code": "1277025300", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uD765\uAD70", "dong": "\uAD00\uC0B0\uC74D" }, { "code": "1277025600", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uD765\uAD70", "dong": "\uB300\uB355\uC74D" }, { "code": "1277036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uD765\uAD70", "dong": "\uBD80\uC0B0\uBA74" }, { "code": "1277032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uD765\uAD70", "dong": "\uC548\uC591\uBA74" }, { "code": "1277031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uD765\uAD70", "dong": "\uC6A9\uC0B0\uBA74" }, { "code": "1277035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uD765\uAD70", "dong": "\uC720\uCE58\uBA74" }, { "code": "1277033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uD765\uAD70", "dong": "\uC7A5\uB3D9\uBA74" }, { "code": "1277034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uD765\uAD70", "dong": "\uC7A5\uD3C9\uBA74" }, { "code": "1277025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uD765\uAD70", "dong": "\uC7A5\uD765\uC74D" }, { "code": "1277037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC7A5\uD765\uAD70", "dong": "\uD68C\uC9C4\uBA74" }, { "code": "1286032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC9C4\uB3C4\uAD70", "dong": "\uACE0\uAD70\uBA74" }, { "code": "1286031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC9C4\uB3C4\uAD70", "dong": "\uAD70\uB0B4\uBA74" }, { "code": "1286033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC9C4\uB3C4\uAD70", "dong": "\uC758\uC2E0\uBA74" }, { "code": "1286034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC9C4\uB3C4\uAD70", "dong": "\uC784\uD68C\uBA74" }, { "code": "1286036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC9C4\uB3C4\uAD70", "dong": "\uC870\uB3C4\uBA74" }, { "code": "1286036500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC9C4\uB3C4\uAD70", "dong": "\uC870\uB3C4\uBA74\uAC00\uC0AC\uCD9C\uC7A5\uC18C" }, { "code": "1286036600", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC9C4\uB3C4\uAD70", "dong": "\uC870\uB3C4\uBA74\uAC70\uCC28\uCD9C\uC7A5\uC18C" }, { "code": "1286035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC9C4\uB3C4\uAD70", "dong": "\uC9C0\uC0B0\uBA74" }, { "code": "1286025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uC9C4\uB3C4\uAD70", "dong": "\uC9C4\uB3C4\uC74D" }, { "code": "1282036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD568\uD3C9\uAD70", "dong": "\uB098\uC0B0\uBA74" }, { "code": "1282035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD568\uD3C9\uAD70", "dong": "\uB300\uB3D9\uBA74" }, { "code": "1282031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD568\uD3C9\uAD70", "dong": "\uC190\uBD88\uBA74" }, { "code": "1282032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD568\uD3C9\uAD70", "dong": "\uC2E0\uAD11\uBA74" }, { "code": "1282034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD568\uD3C9\uAD70", "dong": "\uC5C4\uB2E4\uBA74" }, { "code": "1282038000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD568\uD3C9\uAD70", "dong": "\uC6D4\uC57C\uBA74" }, { "code": "1282033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD568\uD3C9\uAD70", "dong": "\uD559\uAD50\uBA74" }, { "code": "1282025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD568\uD3C9\uAD70", "dong": "\uD568\uD3C9\uC74D" }, { "code": "1282037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD568\uD3C9\uAD70", "dong": "\uD574\uBCF4\uBA74" }, { "code": "1279038000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD574\uB0A8\uAD70", "dong": "\uACC4\uACE1\uBA74" }, { "code": "1279039000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD574\uB0A8\uAD70", "dong": "\uB9C8\uC0B0\uBA74" }, { "code": "1279042000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD574\uB0A8\uAD70", "dong": "\uBB38\uB0B4\uBA74" }, { "code": "1279036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD574\uB0A8\uAD70", "dong": "\uBD81\uC77C\uBA74" }, { "code": "1279035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD574\uB0A8\uAD70", "dong": "\uBD81\uD3C9\uBA74" }, { "code": "1279041000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD574\uB0A8\uAD70", "dong": "\uC0B0\uC774\uBA74" }, { "code": "1279031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD574\uB0A8\uAD70", "dong": "\uC0BC\uC0B0\uBA74" }, { "code": "1279034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD574\uB0A8\uAD70", "dong": "\uC1A1\uC9C0\uBA74" }, { "code": "1279037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD574\uB0A8\uAD70", "dong": "\uC625\uCC9C\uBA74" }, { "code": "1279025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD574\uB0A8\uAD70", "dong": "\uD574\uB0A8\uC74D" }, { "code": "1279033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD574\uB0A8\uAD70", "dong": "\uD604\uC0B0\uBA74" }, { "code": "1279032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD574\uB0A8\uAD70", "dong": "\uD654\uC0B0\uBA74" }, { "code": "1279043000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD574\uB0A8\uAD70", "dong": "\uD654\uC6D0\uBA74" }, { "code": "1279040000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD574\uB0A8\uAD70", "dong": "\uD669\uC0B0\uBA74" }, { "code": "1276035000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD654\uC21C\uAD70", "dong": "\uB2A5\uC8FC\uBA74" }, { "code": "1276036000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD654\uC21C\uAD70", "dong": "\uB3C4\uACE1\uBA74" }, { "code": "1276037000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD654\uC21C\uAD70", "dong": "\uB3C4\uC554\uBA74" }, { "code": "1276042000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD654\uC21C\uAD70", "dong": "\uB3D9\uBA74" }, { "code": "1276040000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD654\uC21C\uAD70", "dong": "\uB3D9\uBCF5\uBA74" }, { "code": "1276039500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD654\uC21C\uAD70", "dong": "\uBC31\uC544\uBA74" }, { "code": "1276041500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD654\uC21C\uAD70", "dong": "\uC0AC\uD3C9\uBA74" }, { "code": "1276038000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD654\uC21C\uAD70", "dong": "\uC774\uC11C\uBA74" }, { "code": "1276034000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD654\uC21C\uAD70", "dong": "\uC774\uC591\uBA74" }, { "code": "1276033000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD654\uC21C\uAD70", "dong": "\uCCAD\uD48D\uBA74" }, { "code": "1276032000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD654\uC21C\uAD70", "dong": "\uCD98\uC591\uBA74" }, { "code": "1276031000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD654\uC21C\uAD70", "dong": "\uD55C\uCC9C\uBA74" }, { "code": "1276031500", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD654\uC21C\uAD70", "dong": "\uD55C\uCC9C\uBA74\uC601\uC678\uCD9C\uC7A5\uC18C" }, { "code": "1276025000", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD654\uC21C\uAD70", "dong": "\uD654\uC21C\uC74D" }, { "code": "1276025100", "province": "\uC804\uB0A8\uAD11\uC8FC\uD1B5\uD569\uD2B9\uBCC4\uC2DC", "district": "\uD654\uC21C\uAD70", "dong": "\uD654\uC21C\uC74D\uBBFC\uC6D0\uCD9C\uC7A5\uC18C" }, { "code": "5279031000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uCC3D\uAD70", "dong": "\uACE0\uC218\uBA74" }, { "code": "5279025000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uCC3D\uAD70", "dong": "\uACE0\uCC3D\uC74D" }, { "code": "5279034000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uCC3D\uAD70", "dong": "\uACF5\uC74C\uBA74" }, { "code": "5279038000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uCC3D\uAD70", "dong": "\uB300\uC0B0\uBA74" }, { "code": "5279033000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uCC3D\uAD70", "dong": "\uBB34\uC7A5\uBA74" }, { "code": "5279043000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uCC3D\uAD70", "dong": "\uBD80\uC548\uBA74" }, { "code": "5279035000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uCC3D\uAD70", "dong": "\uC0C1\uD558\uBA74" }, { "code": "5279041000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uCC3D\uAD70", "dong": "\uC131\uB0B4\uBA74" }, { "code": "5279037000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uCC3D\uAD70", "dong": "\uC131\uC1A1\uBA74" }, { "code": "5279042000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uCC3D\uAD70", "dong": "\uC2E0\uB9BC\uBA74" }, { "code": "5279039000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uCC3D\uAD70", "dong": "\uC2EC\uC6D0\uBA74" }, { "code": "5279032000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uCC3D\uAD70", "dong": "\uC544\uC0B0\uBA74" }, { "code": "5279036000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uCC3D\uAD70", "dong": "\uD574\uB9AC\uBA74" }, { "code": "5279040000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uACE0\uCC3D\uAD70", "dong": "\uD765\uB355\uBA74" }, { "code": "5213068000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uAC1C\uC815\uB3D9" }, { "code": "5213036000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uAC1C\uC815\uBA74" }, { "code": "5213066000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uACBD\uC554\uB3D9" }, { "code": "5213067000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uAD6C\uC554\uB3D9" }, { "code": "5213070100", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uB098\uC6B41\uB3D9" }, { "code": "5213070200", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uB098\uC6B42\uB3D9" }, { "code": "5213070300", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uB098\uC6B43\uB3D9" }, { "code": "5213038000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uB098\uD3EC\uBA74" }, { "code": "5213035000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uB300\uC57C\uBA74" }, { "code": "5213072000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uBBF8\uC131\uB3D9" }, { "code": "5213056000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uC0BC\uD559\uB3D9" }, { "code": "5213034000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uC11C\uC218\uBA74" }, { "code": "5213037000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uC131\uC0B0\uBA74" }, { "code": "5213071000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uC18C\uB8E1\uB3D9" }, { "code": "5213069000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uC218\uC1A1\uB3D9" }, { "code": "5213055000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uC2E0\uD48D\uB3D9" }, { "code": "5213025000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uC625\uAD6C\uC74D" }, { "code": "5213039000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uC625\uB3C4\uBA74" }, { "code": "5213031000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uC625\uC0B0\uBA74" }, { "code": "5213040000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uC625\uC11C\uBA74" }, { "code": "5213053000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uC6D4\uBA85\uB3D9" }, { "code": "5213033000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uC784\uD53C\uBA74" }, { "code": "5213065000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uC870\uCD0C\uB3D9" }, { "code": "5213060500", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "5213051500", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uD574\uC2E0\uB3D9" }, { "code": "5213032000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uD68C\uD604\uBA74" }, { "code": "5213064000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAD70\uC0B0\uC2DC", "dong": "\uD765\uB0A8\uB3D9" }, { "code": "5221054000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uAC80\uC0B0\uB3D9" }, { "code": "5221038000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uACF5\uB355\uBA74" }, { "code": "5221046000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uAD11\uD65C\uBA74" }, { "code": "5221058000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uAD50\uC6D4\uB3D9" }, { "code": "5221042000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uAE08\uAD6C\uBA74" }, { "code": "5221045000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uAE08\uC0B0\uBA74" }, { "code": "5221025000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uB9CC\uACBD\uC74D" }, { "code": "5221035000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uBC31\uAD6C\uBA74" }, { "code": "5221033000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uBC31\uC0B0\uBA74" }, { "code": "5221043000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uBD09\uB0A8\uBA74" }, { "code": "5221036000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uBD80\uB7C9\uBA74" }, { "code": "5221040000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uC131\uB355\uBA74" }, { "code": "5221052000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uC2E0\uD48D\uB3D9" }, { "code": "5221051000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uC694\uCD0C\uB3D9" }, { "code": "5221034000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uC6A9\uC9C0\uBA74" }, { "code": "5221032000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uC8FD\uC0B0\uBA74" }, { "code": "5221041000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uC9C4\uBD09\uBA74" }, { "code": "5221039000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uCCAD\uD558\uBA74" }, { "code": "5221044000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uAE40\uC81C\uC2DC", "dong": "\uD669\uC0B0\uBA74" }, { "code": "5219055000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uAE08\uB3D9" }, { "code": "5219035000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uAE08\uC9C0\uBA74" }, { "code": "5219054000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uB178\uC554\uB3D9" }, { "code": "5219036000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uB300\uAC15\uBA74" }, { "code": "5219037000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uB300\uC0B0\uBA74" }, { "code": "5219039000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uB355\uACFC\uBA74" }, { "code": "5219059000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uB3C4\uD1B5\uB3D9" }, { "code": "5219051000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uB3D9\uCDA9\uB3D9" }, { "code": "5219040000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uBCF4\uC808\uBA74" }, { "code": "5219038000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uC0AC\uB9E4\uBA74" }, { "code": "5219046000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uC0B0\uB0B4\uBA74" }, { "code": "5219041000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uC0B0\uB3D9\uBA74" }, { "code": "5219033000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uC1A1\uB3D9\uBA74" }, { "code": "5219032000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uC218\uC9C0\uBA74" }, { "code": "5219045000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uC544\uC601\uBA74" }, { "code": "5219056000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uC655\uC815\uB3D9" }, { "code": "5219025000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uC6B4\uBD09\uC74D" }, { "code": "5219042000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uC774\uBC31\uBA74" }, { "code": "5219047000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uC778\uC6D4\uBA74" }, { "code": "5219034000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uC8FC\uC0DD\uBA74" }, { "code": "5219031000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uC8FC\uCC9C\uBA74" }, { "code": "5219052000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uC8FD\uD56D\uB3D9" }, { "code": "5219057000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uB0A8\uC6D0\uC2DC", "dong": "\uD5A5\uAD50\uB3D9" }, { "code": "5273025000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBB34\uC8FC\uAD70", "dong": "\uBB34\uC8FC\uC74D" }, { "code": "5273031000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBB34\uC8FC\uAD70", "dong": "\uBB34\uD48D\uBA74" }, { "code": "5273035000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBB34\uC8FC\uAD70", "dong": "\uBD80\uB0A8\uBA74" }, { "code": "5273032000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBB34\uC8FC\uAD70", "dong": "\uC124\uCC9C\uBA74" }, { "code": "5273034000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBB34\uC8FC\uAD70", "dong": "\uC548\uC131\uBA74" }, { "code": "5273033000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBB34\uC8FC\uAD70", "dong": "\uC801\uC0C1\uBA74" }, { "code": "5280034000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBD80\uC548\uAD70", "dong": "\uACC4\uD654\uBA74" }, { "code": "5280032000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBD80\uC548\uAD70", "dong": "\uB3D9\uC9C4\uBA74" }, { "code": "5280038000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBD80\uC548\uAD70", "dong": "\uBC31\uC0B0\uBA74" }, { "code": "5280036000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBD80\uC548\uAD70", "dong": "\uBCC0\uC0B0\uBA74" }, { "code": "5280035000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBD80\uC548\uAD70", "dong": "\uBCF4\uC548\uBA74" }, { "code": "5280025000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBD80\uC548\uAD70", "dong": "\uBD80\uC548\uC74D" }, { "code": "5280039000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBD80\uC548\uAD70", "dong": "\uC0C1\uC11C\uBA74" }, { "code": "5280042000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBD80\uC548\uAD70", "dong": "\uC704\uB3C4\uBA74" }, { "code": "5280031000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBD80\uC548\uAD70", "dong": "\uC8FC\uC0B0\uBA74" }, { "code": "5280041000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBD80\uC548\uAD70", "dong": "\uC904\uD3EC\uBA74" }, { "code": "5280037000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBD80\uC548\uAD70", "dong": "\uC9C4\uC11C\uBA74" }, { "code": "5280040000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBD80\uC548\uAD70", "dong": "\uD558\uC11C\uBA74" }, { "code": "5280033000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uBD80\uC548\uAD70", "dong": "\uD589\uC548\uBA74" }, { "code": "5277040000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC21C\uCC3D\uAD70", "dong": "\uAD6C\uB9BC\uBA74" }, { "code": "5277034000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC21C\uCC3D\uAD70", "dong": "\uAE08\uACFC\uBA74" }, { "code": "5277032000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC21C\uCC3D\uAD70", "dong": "\uB3D9\uACC4\uBA74" }, { "code": "5277037000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC21C\uCC3D\uAD70", "dong": "\uBCF5\uD765\uBA74" }, { "code": "5277025000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC21C\uCC3D\uAD70", "dong": "\uC21C\uCC3D\uC74D" }, { "code": "5277036000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC21C\uCC3D\uAD70", "dong": "\uC30D\uCE58\uBA74" }, { "code": "5277039000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC21C\uCC3D\uAD70", "dong": "\uC720\uB4F1\uBA74" }, { "code": "5277031000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC21C\uCC3D\uAD70", "dong": "\uC778\uACC4\uBA74" }, { "code": "5277038000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC21C\uCC3D\uAD70", "dong": "\uC801\uC131\uBA74" }, { "code": "5277035000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC21C\uCC3D\uAD70", "dong": "\uD314\uB355\uBA74" }, { "code": "5277033000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC21C\uCC3D\uAD70", "dong": "\uD48D\uC0B0\uBA74" }, { "code": "5271041000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC644\uC8FC\uAD70", "dong": "\uACBD\uCC9C\uBA74" }, { "code": "5271036000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC644\uC8FC\uAD70", "dong": "\uACE0\uC0B0\uBA74" }, { "code": "5271035000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC644\uC8FC\uAD70", "dong": "\uAD6C\uC774\uBA74" }, { "code": "5271040000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC644\uC8FC\uAD70", "dong": "\uB3D9\uC0C1\uBA74" }, { "code": "5271025300", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC644\uC8FC\uAD70", "dong": "\uBD09\uB3D9\uC74D" }, { "code": "5271037000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC644\uC8FC\uAD70", "dong": "\uBE44\uBD09\uBA74" }, { "code": "5271025000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC644\uC8FC\uAD70", "dong": "\uC0BC\uB840\uC74D" }, { "code": "5271032000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC644\uC8FC\uAD70", "dong": "\uC0C1\uAD00\uBA74" }, { "code": "5271034000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC644\uC8FC\uAD70", "dong": "\uC18C\uC591\uBA74" }, { "code": "5271025600", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC644\uC8FC\uAD70", "dong": "\uC6A9\uC9C4\uC74D" }, { "code": "5271038000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC644\uC8FC\uAD70", "dong": "\uC6B4\uC8FC\uBA74" }, { "code": "5271033000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC644\uC8FC\uAD70", "dong": "\uC774\uC11C\uBA74" }, { "code": "5271039000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC644\uC8FC\uAD70", "dong": "\uD654\uC0B0\uBA74" }, { "code": "5214040000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uAE08\uB9C8\uBA74" }, { "code": "5214059500", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uB0A8\uC911\uB3D9" }, { "code": "5214037000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uB0AD\uC0B0\uBA74" }, { "code": "5214057000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uB3D9\uC0B0\uB3D9" }, { "code": "5214058000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uB9C8\uB3D9" }, { "code": "5214038000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uB9DD\uC131\uBA74" }, { "code": "5214061000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uBAA8\uD604\uB3D9" }, { "code": "5214043000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uC0BC\uAE30\uBA74" }, { "code": "5214069000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uC0BC\uC131\uB3D9" }, { "code": "5214035000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uC131\uB2F9\uBA74" }, { "code": "5214062000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uC1A1\uD559\uB3D9" }, { "code": "5214065600", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uC2E0\uB3D9" }, { "code": "5214065200", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uC5B4\uC591\uB3D9" }, { "code": "5214039000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uC5EC\uC0B0\uBA74" }, { "code": "5214064600", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uC601\uB4F11\uB3D9" }, { "code": "5214064700", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uC601\uB4F12\uB3D9" }, { "code": "5214031000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uC624\uC0B0\uBA74" }, { "code": "5214041000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uC655\uAD81\uBA74" }, { "code": "5214044000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uC6A9\uB3D9\uBA74" }, { "code": "5214036000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uC6A9\uC548\uBA74" }, { "code": "5214034000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uC6C5\uD3EC\uBA74" }, { "code": "5214056000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uC778\uD654\uB3D9" }, { "code": "5214052000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "5214042000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uCD98\uD3EC\uBA74" }, { "code": "5214067000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uD314\uBD09\uB3D9" }, { "code": "5214053000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uD3C9\uD654\uB3D9" }, { "code": "5214033000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uD568\uB77C\uBA74" }, { "code": "5214025000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uD568\uC5F4\uC74D" }, { "code": "5214032000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC775\uC0B0\uC2DC", "dong": "\uD669\uB4F1\uBA74" }, { "code": "5275039000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC784\uC2E4\uAD70", "dong": "\uAC15\uC9C4\uBA74" }, { "code": "5275038000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC784\uC2E4\uAD70", "dong": "\uAD00\uCD0C\uBA74" }, { "code": "5275040000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC784\uC2E4\uAD70", "dong": "\uB355\uCE58\uBA74" }, { "code": "5275037000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC784\uC2E4\uAD70", "dong": "\uC0BC\uACC4\uBA74" }, { "code": "5275034000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC784\uC2E4\uAD70", "dong": "\uC131\uC218\uBA74" }, { "code": "5275036000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC784\uC2E4\uAD70", "dong": "\uC2E0\uB355\uBA74" }, { "code": "5275033000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC784\uC2E4\uAD70", "dong": "\uC2E0\uD3C9\uBA74" }, { "code": "5275035500", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC784\uC2E4\uAD70", "dong": "\uC624\uC218\uBA74" }, { "code": "5275032000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC784\uC2E4\uAD70", "dong": "\uC6B4\uC554\uBA74" }, { "code": "5275025000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC784\uC2E4\uAD70", "dong": "\uC784\uC2E4\uC74D" }, { "code": "5275041000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC784\uC2E4\uAD70", "dong": "\uC9C0\uC0AC\uBA74" }, { "code": "5275031000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC784\uC2E4\uAD70", "dong": "\uCCAD\uC6C5\uBA74" }, { "code": "5274035000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC7A5\uC218\uAD70", "dong": "\uACC4\uB0A8\uBA74" }, { "code": "5274036000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC7A5\uC218\uAD70", "dong": "\uACC4\uBD81\uBA74" }, { "code": "5274032000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC7A5\uC218\uAD70", "dong": "\uBC88\uC554\uBA74" }, { "code": "5274031000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC7A5\uC218\uAD70", "dong": "\uC0B0\uC11C\uBA74" }, { "code": "5274033500", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC7A5\uC218\uAD70", "dong": "\uC7A5\uACC4\uBA74" }, { "code": "5274025000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC7A5\uC218\uAD70", "dong": "\uC7A5\uC218\uC74D" }, { "code": "5274034000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC7A5\uC218\uAD70", "dong": "\uCC9C\uCC9C\uBA74" }, { "code": "5211357500", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uB355\uC9C4\uAD6C", "dong": "\uAE08\uC554\uB3D9" }, { "code": "5211357000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uB355\uC9C4\uAD6C", "dong": "\uB355\uC9C4\uB3D9" }, { "code": "5211364100", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uB355\uC9C4\uAD6C", "dong": "\uC1A1\uCC9C1\uB3D9" }, { "code": "5211364200", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uB355\uC9C4\uAD6C", "dong": "\uC1A1\uCC9C2\uB3D9" }, { "code": "5211364300", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uB355\uC9C4\uAD6C", "dong": "\uC1A1\uCC9C3\uB3D9" }, { "code": "5211366500", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uB355\uC9C4\uAD6C", "dong": "\uC5EC\uC758\uB3D9" }, { "code": "5211361100", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uB355\uC9C4\uAD6C", "dong": "\uC6B0\uC5441\uB3D9" }, { "code": "5211361200", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uB355\uC9C4\uAD6C", "dong": "\uC6B0\uC5442\uB3D9" }, { "code": "5211354000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uB355\uC9C4\uAD6C", "dong": "\uC778\uD6C41\uB3D9" }, { "code": "5211355000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uB355\uC9C4\uAD6C", "dong": "\uC778\uD6C42\uB3D9" }, { "code": "5211356000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uB355\uC9C4\uAD6C", "dong": "\uC778\uD6C43\uB3D9" }, { "code": "5211365000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uB355\uC9C4\uAD6C", "dong": "\uC870\uCD0C\uB3D9" }, { "code": "5211352500", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uB355\uC9C4\uAD6C", "dong": "\uC9C4\uBD81\uB3D9" }, { "code": "5211360000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uB355\uC9C4\uAD6C", "dong": "\uD314\uBCF5\uB3D9" }, { "code": "5211367000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uB355\uC9C4\uAD6C", "dong": "\uD601\uC2E0\uB3D9" }, { "code": "5211362000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uB355\uC9C4\uAD6C", "dong": "\uD638\uC131\uB3D9" }, { "code": "5211160500", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uB178\uC1A1\uB3D9" }, { "code": "5211165000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uB3D9\uC11C\uD559\uB3D9" }, { "code": "5211170100", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uC0BC\uCC9C1\uB3D9" }, { "code": "5211170200", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uC0BC\uCC9C2\uB3D9" }, { "code": "5211170300", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uC0BC\uCC9C3\uB3D9" }, { "code": "5211166000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uC11C\uC11C\uD559\uB3D9" }, { "code": "5211168000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uC11C\uC2E0\uB3D9" }, { "code": "5211163500", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uC644\uC0B0\uB3D9" }, { "code": "5211151000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uC911\uC559\uB3D9" }, { "code": "5211167100", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uC911\uD654\uC0B01\uB3D9" }, { "code": "5211167200", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uC911\uD654\uC0B02\uB3D9" }, { "code": "5211169100", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uD3C9\uD6541\uB3D9" }, { "code": "5211169200", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uD3C9\uD6542\uB3D9" }, { "code": "5211153000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uD48D\uB0A8\uB3D9" }, { "code": "5211171100", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uD6A8\uC7901\uB3D9" }, { "code": "5211171200", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uD6A8\uC7902\uB3D9" }, { "code": "5211171300", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uD6A8\uC7903\uB3D9" }, { "code": "5211171400", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uD6A8\uC7904\uB3D9" }, { "code": "5211173000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC804\uC8FC\uC2DC \uC644\uC0B0\uAD6C", "dong": "\uD6A8\uC7905\uB3D9" }, { "code": "5218040000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uAC10\uACE1\uBA74" }, { "code": "5218034000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uACE0\uBD80\uBA74" }, { "code": "5218053500", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uB0B4\uC7A5\uC0C1\uB3D9" }, { "code": "5218058000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uB18D\uC18C\uB3D9" }, { "code": "5218036000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uB355\uCC9C\uBA74" }, { "code": "5218031000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uBD81\uBA74" }, { "code": "5218043000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uC0B0\uB0B4\uBA74" }, { "code": "5218044000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uC0B0\uC678\uBA74" }, { "code": "5218059500", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uC0C1\uAD50\uB3D9" }, { "code": "5218033000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uC18C\uC131\uBA74" }, { "code": "5218051000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uC218\uC131\uB3D9" }, { "code": "5218054500", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uC2DC\uAE30\uB3D9" }, { "code": "5218025000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uC2E0\uD0DC\uC778\uC74D" }, { "code": "5218057000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uC5F0\uC9C0\uB3D9" }, { "code": "5218035000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uC601\uC6D0\uBA74" }, { "code": "5218041000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uC639\uB3D9\uBA74" }, { "code": "5218037000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uC774\uD3C9\uBA74" }, { "code": "5218032000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uC785\uC554\uBA74" }, { "code": "5218052000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uC7A5\uBA85\uB3D9" }, { "code": "5218038000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uC815\uC6B0\uBA74" }, { "code": "5218056500", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uCD08\uC0B0\uB3D9" }, { "code": "5218042000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uCE60\uBCF4\uBA74" }, { "code": "5218039000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC815\uC74D\uC2DC", "dong": "\uD0DC\uC778\uBA74" }, { "code": "5272033000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC9C4\uC548\uAD70", "dong": "\uB3D9\uD5A5\uBA74" }, { "code": "5272037000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC9C4\uC548\uAD70", "dong": "\uB9C8\uB839\uBA74" }, { "code": "5272035000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC9C4\uC548\uAD70", "dong": "\uBC31\uC6B4\uBA74" }, { "code": "5272038000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC9C4\uC548\uAD70", "dong": "\uBD80\uADC0\uBA74" }, { "code": "5272034000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC9C4\uC548\uAD70", "dong": "\uC0C1\uC804\uBA74" }, { "code": "5272036000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC9C4\uC548\uAD70", "dong": "\uC131\uC218\uBA74" }, { "code": "5272032000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC9C4\uC548\uAD70", "dong": "\uC548\uCC9C\uBA74" }, { "code": "5272031000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC9C4\uC548\uAD70", "dong": "\uC6A9\uB2F4\uBA74" }, { "code": "5272039000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC9C4\uC548\uAD70", "dong": "\uC815\uCC9C\uBA74" }, { "code": "5272040000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC9C4\uC548\uAD70", "dong": "\uC8FC\uCC9C\uBA74" }, { "code": "5272025000", "province": "\uC804\uBD81\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC9C4\uC548\uAD70", "dong": "\uC9C4\uC548\uC74D" }, { "code": "5013025300", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uB0A8\uC6D0\uC74D" }, { "code": "5013059000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uB300\uB95C\uB3D9" }, { "code": "5013025000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uB300\uC815\uC74D" }, { "code": "5013060000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uB300\uCC9C\uB3D9" }, { "code": "5013057000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uB3D9\uD64D\uB3D9" }, { "code": "5013058000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uC11C\uD64D\uB3D9" }, { "code": "5013025900", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uC131\uC0B0\uC74D" }, { "code": "5013051000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uC1A1\uC0B0\uB3D9" }, { "code": "5013031000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uC548\uB355\uBA74" }, { "code": "5013056000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uC601\uCC9C\uB3D9" }, { "code": "5013062000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uC608\uB798\uB3D9" }, { "code": "5013052000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uC815\uBC29\uB3D9" }, { "code": "5013061000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uC911\uBB38\uB3D9" }, { "code": "5013053000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "5013054000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uCC9C\uC9C0\uB3D9" }, { "code": "5013032000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uD45C\uC120\uBA74" }, { "code": "5013055000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC11C\uADC0\uD3EC\uC2DC", "dong": "\uD6A8\uB3C8\uB3D9" }, { "code": "5011059000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uAC74\uC785\uB3D9" }, { "code": "5011025600", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uAD6C\uC88C\uC74D" }, { "code": "5011066000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uB178\uD615\uB3D9" }, { "code": "5011069000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uB3C4\uB450\uB3D9" }, { "code": "5011062000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uBD09\uAC1C\uB3D9" }, { "code": "5011055000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC0BC\uB3C41\uB3D9" }, { "code": "5011056000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC0BC\uB3C42\uB3D9" }, { "code": "5011061000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC0BC\uC591\uB3D9" }, { "code": "5011063000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC544\uB77C\uB3D9" }, { "code": "5011025300", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC560\uC6D4\uC74D" }, { "code": "5011065000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC5F0\uB3D9" }, { "code": "5011064000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC624\uB77C\uB3D9" }, { "code": "5011067000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC678\uB3C4\uB3D9" }, { "code": "5011057000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC6A9\uB2F41\uB3D9" }, { "code": "5011058000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC6A9\uB2F42\uB3D9" }, { "code": "5011033000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC6B0\uB3C4\uBA74" }, { "code": "5011053000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC774\uB3C41\uB3D9" }, { "code": "5011054000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC774\uB3C42\uB3D9" }, { "code": "5011068000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC774\uD638\uB3D9" }, { "code": "5011051000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC77C\uB3C41\uB3D9" }, { "code": "5011052000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC77C\uB3C42\uB3D9" }, { "code": "5011025900", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uC870\uCC9C\uC74D" }, { "code": "5011032000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uCD94\uC790\uBA74" }, { "code": "5011031000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uD55C\uACBD\uBA74" }, { "code": "5011025000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uD55C\uB9BC\uC74D" }, { "code": "5011060000", "province": "\uC81C\uC8FC\uD2B9\uBCC4\uC790\uCE58\uB3C4", "district": "\uC81C\uC8FC\uC2DC", "dong": "\uD654\uBD81\uB3D9" }, { "code": "4425051000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACC4\uB8E1\uC2DC", "dong": "\uAE08\uC554\uB3D9" }, { "code": "4425031000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACC4\uB8E1\uC2DC", "dong": "\uB450\uB9C8\uBA74" }, { "code": "4425033000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACC4\uB8E1\uC2DC", "dong": "\uC2E0\uB3C4\uC548\uBA74" }, { "code": "4425031500", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACC4\uB8E1\uC2DC", "dong": "\uC5C4\uC0AC\uBA74" }, { "code": "4415033000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACF5\uC8FC\uC2DC", "dong": "\uACC4\uB8E1\uBA74" }, { "code": "4415055000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACF5\uC8FC\uC2DC", "dong": "\uAE08\uD559\uB3D9" }, { "code": "4415034000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACF5\uC8FC\uC2DC", "dong": "\uBC18\uD3EC\uBA74" }, { "code": "4415039000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACF5\uC8FC\uC2DC", "dong": "\uC0AC\uACE1\uBA74" }, { "code": "4415057000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACF5\uC8FC\uC2DC", "dong": "\uC2E0\uAD00\uB3D9" }, { "code": "4415040000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACF5\uC8FC\uC2DC", "dong": "\uC2E0\uD48D\uBA74" }, { "code": "4415056000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACF5\uC8FC\uC2DC", "dong": "\uC625\uB8E1\uB3D9" }, { "code": "4415038000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACF5\uC8FC\uC2DC", "dong": "\uC6B0\uC131\uBA74" }, { "code": "4415054000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACF5\uC8FC\uC2DC", "dong": "\uC6C5\uC9C4\uB3D9" }, { "code": "4415059000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACF5\uC8FC\uC2DC", "dong": "\uC6D4\uC1A1\uB3D9" }, { "code": "4415025000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACF5\uC8FC\uC2DC", "dong": "\uC720\uAD6C\uC74D" }, { "code": "4415036000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACF5\uC8FC\uC2DC", "dong": "\uC758\uB2F9\uBA74" }, { "code": "4415031000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACF5\uC8FC\uC2DC", "dong": "\uC774\uC778\uBA74" }, { "code": "4415037000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACF5\uC8FC\uC2DC", "dong": "\uC815\uC548\uBA74" }, { "code": "4415051000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACF5\uC8FC\uC2DC", "dong": "\uC911\uD559\uB3D9" }, { "code": "4415032000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uACF5\uC8FC\uC2DC", "dong": "\uD0C4\uCC9C\uBA74" }, { "code": "4471034000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uAE08\uC0B0\uAD70", "dong": "\uAD70\uBD81\uBA74" }, { "code": "4471025000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uAE08\uC0B0\uAD70", "dong": "\uAE08\uC0B0\uC74D" }, { "code": "4471031000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uAE08\uC0B0\uAD70", "dong": "\uAE08\uC131\uBA74" }, { "code": "4471036000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uAE08\uC0B0\uAD70", "dong": "\uB0A8\uC774\uBA74" }, { "code": "4471035000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uAE08\uC0B0\uAD70", "dong": "\uB0A8\uC77C\uBA74" }, { "code": "4471038000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uAE08\uC0B0\uAD70", "dong": "\uBCF5\uC218\uBA74" }, { "code": "4471033000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uAE08\uC0B0\uAD70", "dong": "\uBD80\uB9AC\uBA74" }, { "code": "4471032000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uAE08\uC0B0\uAD70", "dong": "\uC81C\uC6D0\uBA74" }, { "code": "4471037000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uAE08\uC0B0\uAD70", "dong": "\uC9C4\uC0B0\uBA74" }, { "code": "4471039000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uAE08\uC0B0\uAD70", "dong": "\uCD94\uBD80\uBA74" }, { "code": "4423040000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB17C\uC0B0\uC2DC", "dong": "\uAC00\uC57C\uACE1\uBA74" }, { "code": "4423025000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB17C\uC0B0\uC2DC", "dong": "\uAC15\uACBD\uC74D" }, { "code": "4423032000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB17C\uC0B0\uC2DC", "dong": "\uAD11\uC11D\uBA74" }, { "code": "4423033000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB17C\uC0B0\uC2DC", "dong": "\uB178\uC131\uBA74" }, { "code": "4423038000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB17C\uC0B0\uC2DC", "dong": "\uBC8C\uACE1\uBA74" }, { "code": "4423035000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB17C\uC0B0\uC2DC", "dong": "\uBD80\uC801\uBA74" }, { "code": "4423052000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB17C\uC0B0\uC2DC", "dong": "\uBD80\uCC3D\uB3D9" }, { "code": "4423034000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB17C\uC0B0\uC2DC", "dong": "\uC0C1\uC6D4\uBA74" }, { "code": "4423031000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB17C\uC0B0\uC2DC", "dong": "\uC131\uB3D9\uBA74" }, { "code": "4423039000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB17C\uC0B0\uC2DC", "dong": "\uC591\uCD0C\uBA74" }, { "code": "4423025300", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB17C\uC0B0\uC2DC", "dong": "\uC5F0\uBB34\uC74D" }, { "code": "4423036000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB17C\uC0B0\uC2DC", "dong": "\uC5F0\uC0B0\uBA74" }, { "code": "4423041000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB17C\uC0B0\uC2DC", "dong": "\uC740\uC9C4\uBA74" }, { "code": "4423042000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB17C\uC0B0\uC2DC", "dong": "\uCC44\uC6B4\uBA74" }, { "code": "4423051000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB17C\uC0B0\uC2DC", "dong": "\uCDE8\uC554\uB3D9" }, { "code": "4427031000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB2F9\uC9C4\uC2DC", "dong": "\uACE0\uB300\uBA74" }, { "code": "4427051000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB2F9\uC9C4\uC2DC", "dong": "\uB2F9\uC9C41\uB3D9" }, { "code": "4427052000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB2F9\uC9C4\uC2DC", "dong": "\uB2F9\uC9C42\uB3D9" }, { "code": "4427053000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB2F9\uC9C4\uC2DC", "dong": "\uB2F9\uC9C43\uB3D9" }, { "code": "4427033000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB2F9\uC9C4\uC2DC", "dong": "\uB300\uD638\uC9C0\uBA74" }, { "code": "4427035000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB2F9\uC9C4\uC2DC", "dong": "\uBA74\uCC9C\uBA74" }, { "code": "4427032000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB2F9\uC9C4\uC2DC", "dong": "\uC11D\uBB38\uBA74" }, { "code": "4427039000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB2F9\uC9C4\uC2DC", "dong": "\uC1A1\uC0B0\uBA74" }, { "code": "4427025300", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB2F9\uC9C4\uC2DC", "dong": "\uC1A1\uC545\uC74D" }, { "code": "4427036000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB2F9\uC9C4\uC2DC", "dong": "\uC21C\uC131\uBA74" }, { "code": "4427038000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB2F9\uC9C4\uC2DC", "dong": "\uC2E0\uD3C9\uBA74" }, { "code": "4427037000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB2F9\uC9C4\uC2DC", "dong": "\uC6B0\uAC15\uBA74" }, { "code": "4427034000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB2F9\uC9C4\uC2DC", "dong": "\uC815\uBBF8\uBA74" }, { "code": "4427025000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uB2F9\uC9C4\uC2DC", "dong": "\uD569\uB355\uC74D" }, { "code": "4418036000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uB0A8\uD3EC\uBA74" }, { "code": "4418051500", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uB300\uCC9C1\uB3D9" }, { "code": "4418052500", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uB300\uCC9C2\uB3D9" }, { "code": "4418053500", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uB300\uCC9C3\uB3D9" }, { "code": "4418054500", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uB300\uCC9C4\uB3D9" }, { "code": "4418056500", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uB300\uCC9C5\uB3D9" }, { "code": "4418039000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uBBF8\uC0B0\uBA74" }, { "code": "4418040000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uC131\uC8FC\uBA74" }, { "code": "4418032000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uC624\uCC9C\uBA74" }, { "code": "4418032500", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uC624\uCC9C\uBA74\uC5B4\uD56D\uCD9C\uC7A5\uC18C" }, { "code": "4418025000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uC6C5\uCC9C\uC74D" }, { "code": "4418032900", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uC6D0\uC0B0\uCD9C\uC7A5\uC18C" }, { "code": "4418041000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uC8FC\uAD50\uBA74" }, { "code": "4418038000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uC8FC\uC0B0\uBA74" }, { "code": "4418031000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uC8FC\uD3EC\uBA74" }, { "code": "4418033000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uCC9C\uBD81\uBA74" }, { "code": "4418035000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uCCAD\uB77C\uBA74" }, { "code": "4418034000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBCF4\uB839\uC2DC", "dong": "\uCCAD\uC18C\uBA74" }, { "code": "4476035000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBD80\uC5EC\uAD70", "dong": "\uAD6C\uB8E1\uBA74" }, { "code": "4476031000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBD80\uC5EC\uAD70", "dong": "\uADDC\uC554\uBA74" }, { "code": "4476038000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBD80\uC5EC\uAD70", "dong": "\uB0A8\uBA74" }, { "code": "4476034000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBD80\uC5EC\uAD70", "dong": "\uB0B4\uC0B0\uBA74" }, { "code": "4476025000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBD80\uC5EC\uAD70", "dong": "\uBD80\uC5EC\uC74D" }, { "code": "4476044000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBD80\uC5EC\uAD70", "dong": "\uC11D\uC131\uBA74" }, { "code": "4476043000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBD80\uC5EC\uAD70", "dong": "\uC138\uB3C4\uBA74" }, { "code": "4476040000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBD80\uC5EC\uAD70", "dong": "\uC591\uD654\uBA74" }, { "code": "4476037000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBD80\uC5EC\uAD70", "dong": "\uC625\uC0B0\uBA74" }, { "code": "4476033000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBD80\uC5EC\uAD70", "dong": "\uC678\uC0B0\uBA74" }, { "code": "4476032000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBD80\uC5EC\uAD70", "dong": "\uC740\uC0B0\uBA74" }, { "code": "4476041000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBD80\uC5EC\uAD70", "dong": "\uC784\uCC9C\uBA74" }, { "code": "4476042000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBD80\uC5EC\uAD70", "dong": "\uC7A5\uC554\uBA74" }, { "code": "4476045000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBD80\uC5EC\uAD70", "dong": "\uCD08\uCD0C\uBA74" }, { "code": "4476039000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBD80\uC5EC\uAD70", "dong": "\uCDA9\uD654\uBA74" }, { "code": "4476036000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uBD80\uC5EC\uAD70", "dong": "\uD64D\uC0B0\uBA74" }, { "code": "4421040000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uC0B0\uC2DC", "dong": "\uACE0\uBD81\uBA74" }, { "code": "4421025000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uC0B0\uC2DC", "dong": "\uB300\uC0B0\uC74D" }, { "code": "4421052500", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uC0B0\uC2DC", "dong": "\uB3D9\uBB381\uB3D9" }, { "code": "4421053500", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uC0B0\uC2DC", "dong": "\uB3D9\uBB382\uB3D9" }, { "code": "4421032000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uC0B0\uC2DC", "dong": "\uBD80\uC11D\uBA74" }, { "code": "4421051000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uC0B0\uC2DC", "dong": "\uBD80\uCD98\uB3D9" }, { "code": "4421055000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uC0B0\uC2DC", "dong": "\uC11D\uB0A8\uB3D9" }, { "code": "4421036000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uC0B0\uC2DC", "dong": "\uC131\uC5F0\uBA74" }, { "code": "4421054000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uC0B0\uC2DC", "dong": "\uC218\uC11D\uB3D9" }, { "code": "4421038000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uC0B0\uC2DC", "dong": "\uC6B4\uC0B0\uBA74" }, { "code": "4421037000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uC0B0\uC2DC", "dong": "\uC74C\uC554\uBA74" }, { "code": "4421031000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uC0B0\uC2DC", "dong": "\uC778\uC9C0\uBA74" }, { "code": "4421034000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uC0B0\uC2DC", "dong": "\uC9C0\uACE1\uBA74" }, { "code": "4421033000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uC0B0\uC2DC", "dong": "\uD314\uBD09\uBA74" }, { "code": "4421039000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uC0B0\uC2DC", "dong": "\uD574\uBBF8\uBA74" }, { "code": "4477033000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uCC9C\uAD70", "dong": "\uAE30\uC0B0\uBA74" }, { "code": "4477035000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uCC9C\uAD70", "dong": "\uB9C8\uC0B0\uBA74" }, { "code": "4477031000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uCC9C\uAD70", "dong": "\uB9C8\uC11C\uBA74" }, { "code": "4477037000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uCC9C\uAD70", "dong": "\uBB38\uC0B0\uBA74" }, { "code": "4477040000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uCC9C\uAD70", "dong": "\uBE44\uC778\uBA74" }, { "code": "4477041000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uCC9C\uAD70", "dong": "\uC11C\uBA74" }, { "code": "4477025300", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uCC9C\uAD70", "dong": "\uC11C\uCC9C\uC74D" }, { "code": "4477036000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uCC9C\uAD70", "dong": "\uC2DC\uCD08\uBA74" }, { "code": "4477025000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uCC9C\uAD70", "dong": "\uC7A5\uD56D\uC74D" }, { "code": "4477039000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uCC9C\uAD70", "dong": "\uC885\uCC9C\uBA74" }, { "code": "4477038000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uCC9C\uAD70", "dong": "\uD310\uAD50\uBA74" }, { "code": "4477034000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uCC9C\uAD70", "dong": "\uD55C\uC0B0\uBA74" }, { "code": "4477032000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC11C\uCC9C\uAD70", "dong": "\uD654\uC591\uBA74" }, { "code": "4420040000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uB3C4\uACE0\uBA74" }, { "code": "4420036000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uB454\uD3EC\uBA74" }, { "code": "4420025300", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uBC30\uBC29\uC74D" }, { "code": "4420039000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uC120\uC7A5\uBA74" }, { "code": "4420031000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uC1A1\uC545\uBA74" }, { "code": "4420041000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uC2E0\uCC3D\uBA74" }, { "code": "4420025000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uC5FC\uCE58\uC74D" }, { "code": "4420037000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uC601\uC778\uBA74" }, { "code": "4420057000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uC628\uC5911\uB3D9" }, { "code": "4420058000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uC628\uC5912\uB3D9" }, { "code": "4420059000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uC628\uC5913\uB3D9" }, { "code": "4420060000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uC628\uC5914\uB3D9" }, { "code": "4420061000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uC628\uC5915\uB3D9" }, { "code": "4420062000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uC628\uC5916\uB3D9" }, { "code": "4420035000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uC74C\uBD09\uBA74" }, { "code": "4420038000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uC778\uC8FC\uBA74" }, { "code": "4420033000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC544\uC0B0\uC2DC", "dong": "\uD0D5\uC815\uBA74" }, { "code": "4481038000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC608\uC0B0\uAD70", "dong": "\uACE0\uB355\uBA74" }, { "code": "4481033000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC608\uC0B0\uAD70", "dong": "\uAD11\uC2DC\uBA74" }, { "code": "4481031000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC608\uC0B0\uAD70", "dong": "\uB300\uC220\uBA74" }, { "code": "4481034000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC608\uC0B0\uAD70", "dong": "\uB300\uD765\uBA74" }, { "code": "4481036000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC608\uC0B0\uAD70", "dong": "\uB355\uC0B0\uBA74" }, { "code": "4481037000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC608\uC0B0\uAD70", "dong": "\uBD09\uC0B0\uBA74" }, { "code": "4481025300", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC608\uC0B0\uAD70", "dong": "\uC0BD\uAD50\uC74D" }, { "code": "4481039000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC608\uC0B0\uAD70", "dong": "\uC2E0\uC554\uBA74" }, { "code": "4481032000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC608\uC0B0\uAD70", "dong": "\uC2E0\uC591\uBA74" }, { "code": "4481025000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC608\uC0B0\uAD70", "dong": "\uC608\uC0B0\uC74D" }, { "code": "4481040000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC608\uC0B0\uAD70", "dong": "\uC624\uAC00\uBA74" }, { "code": "4481035000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uC608\uC0B0\uAD70", "dong": "\uC751\uBD09\uBA74" }, { "code": "4413132000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uAD11\uB355\uBA74" }, { "code": "4413137000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uB3D9\uBA74" }, { "code": "4413125000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uBAA9\uCC9C\uC74D" }, { "code": "4413152000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uBB38\uC131\uB3D9" }, { "code": "4413136000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uBCD1\uCC9C\uBA74" }, { "code": "4413155000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uBD09\uBA85\uB3D9" }, { "code": "4413133000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uBD81\uBA74" }, { "code": "4413134000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uC131\uB0A8\uBA74" }, { "code": "4413135000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uC218\uC2E0\uBA74" }, { "code": "4413157000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uC2E0\uBC29\uB3D9" }, { "code": "4413159000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uC2E0\uC548\uB3D9" }, { "code": "4413153000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uC6D0\uC1311\uB3D9" }, { "code": "4413154000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uC6D0\uC1312\uB3D9" }, { "code": "4413156000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uC77C\uBD09\uB3D9" }, { "code": "4413151000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uC911\uC559\uB3D9" }, { "code": "4413158000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uCCAD\uB8E1\uB3D9" }, { "code": "4413131000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uB3D9\uB0A8\uAD6C", "dong": "\uD48D\uC138\uBA74" }, { "code": "4413356000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uC11C\uBD81\uAD6C", "dong": "\uBC31\uC11D\uB3D9" }, { "code": "4413358000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uC11C\uBD81\uAD6C", "dong": "\uBD80\uC1311\uB3D9" }, { "code": "4413359000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uC11C\uBD81\uAD6C", "dong": "\uBD80\uC1312\uB3D9" }, { "code": "4413356600", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uC11C\uBD81\uAD6C", "dong": "\uBD88\uB2F91\uB3D9" }, { "code": "4413356700", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uC11C\uBD81\uAD6C", "dong": "\uBD88\uB2F92\uB3D9" }, { "code": "4413325300", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uC11C\uBD81\uAD6C", "dong": "\uC131\uAC70\uC74D" }, { "code": "4413351000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uC11C\uBD81\uAD6C", "dong": "\uC131\uC8151\uB3D9" }, { "code": "4413352000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uC11C\uBD81\uAD6C", "dong": "\uC131\uC8152\uB3D9" }, { "code": "4413325000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uC11C\uBD81\uAD6C", "dong": "\uC131\uD658\uC74D" }, { "code": "4413353000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uC11C\uBD81\uAD6C", "dong": "\uC30D\uC6A91\uB3D9" }, { "code": "4413354000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uC11C\uBD81\uAD6C", "dong": "\uC30D\uC6A92\uB3D9" }, { "code": "4413355000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uC11C\uBD81\uAD6C", "dong": "\uC30D\uC6A93\uB3D9" }, { "code": "4413331000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uC11C\uBD81\uAD6C", "dong": "\uC785\uC7A5\uBA74" }, { "code": "4413325600", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCC9C\uC548\uC2DC \uC11C\uBD81\uAD6C", "dong": "\uC9C1\uC0B0\uC74D" }, { "code": "4479037000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCCAD\uC591\uAD70", "dong": "\uB0A8\uC591\uBA74" }, { "code": "4479032000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCCAD\uC591\uAD70", "dong": "\uB300\uCE58\uBA74" }, { "code": "4479034000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCCAD\uC591\uAD70", "dong": "\uBAA9\uBA74" }, { "code": "4479039000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCCAD\uC591\uAD70", "dong": "\uBE44\uBD09\uBA74" }, { "code": "4479031000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCCAD\uC591\uAD70", "dong": "\uC6B4\uACE1\uBA74" }, { "code": "4479036000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCCAD\uC591\uAD70", "dong": "\uC7A5\uD3C9\uBA74" }, { "code": "4479033000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCCAD\uC591\uAD70", "dong": "\uC815\uC0B0\uBA74" }, { "code": "4479035000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCCAD\uC591\uAD70", "dong": "\uCCAD\uB0A8\uBA74" }, { "code": "4479025000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCCAD\uC591\uAD70", "dong": "\uCCAD\uC591\uC74D" }, { "code": "4479038000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uCCAD\uC591\uAD70", "dong": "\uD654\uC131\uBA74" }, { "code": "4482531000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD0DC\uC548\uAD70", "dong": "\uACE0\uB0A8\uBA74" }, { "code": "4482533000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD0DC\uC548\uAD70", "dong": "\uADFC\uD765\uBA74" }, { "code": "4482532000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD0DC\uC548\uAD70", "dong": "\uB0A8\uBA74" }, { "code": "4482534000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD0DC\uC548\uAD70", "dong": "\uC18C\uC6D0\uBA74" }, { "code": "4482525300", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD0DC\uC548\uAD70", "dong": "\uC548\uBA74\uC74D" }, { "code": "4482535000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD0DC\uC548\uAD70", "dong": "\uC6D0\uBD81\uBA74" }, { "code": "4482536000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD0DC\uC548\uAD70", "dong": "\uC774\uC6D0\uBA74" }, { "code": "4482525000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD0DC\uC548\uAD70", "dong": "\uD0DC\uC548\uC74D" }, { "code": "4480038000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD64D\uC131\uAD70", "dong": "\uAC08\uC0B0\uBA74" }, { "code": "4480036000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD64D\uC131\uAD70", "dong": "\uACB0\uC131\uBA74" }, { "code": "4480025300", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD64D\uC131\uAD70", "dong": "\uAD11\uCC9C\uC74D" }, { "code": "4480039000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD64D\uC131\uAD70", "dong": "\uAD6C\uD56D\uBA74" }, { "code": "4480032000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD64D\uC131\uAD70", "dong": "\uAE08\uB9C8\uBA74" }, { "code": "4480037000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD64D\uC131\uAD70", "dong": "\uC11C\uBD80\uBA74" }, { "code": "4480035000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD64D\uC131\uAD70", "dong": "\uC740\uD558\uBA74" }, { "code": "4480034000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD64D\uC131\uAD70", "dong": "\uC7A5\uACE1\uBA74" }, { "code": "4480033000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD64D\uC131\uAD70", "dong": "\uD64D\uB3D9\uBA74" }, { "code": "4480025600", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD64D\uC131\uAD70", "dong": "\uD64D\uBD81\uC74D" }, { "code": "4480025000", "province": "\uCDA9\uCCAD\uB0A8\uB3C4", "district": "\uD64D\uC131\uAD70", "dong": "\uD64D\uC131\uC74D" }, { "code": "4376031000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uAD34\uC0B0\uAD70", "dong": "\uAC10\uBB3C\uBA74" }, { "code": "4376025000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uAD34\uC0B0\uAD70", "dong": "\uAD34\uC0B0\uC74D" }, { "code": "4376035000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uAD34\uC0B0\uAD70", "dong": "\uBB38\uAD11\uBA74" }, { "code": "4376041000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uAD34\uC0B0\uAD70", "dong": "\uBD88\uC815\uBA74" }, { "code": "4376039000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uAD34\uC0B0\uAD70", "dong": "\uC0AC\uB9AC\uBA74" }, { "code": "4376040000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uAD34\uC0B0\uAD70", "dong": "\uC18C\uC218\uBA74" }, { "code": "4376033000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uAD34\uC0B0\uAD70", "dong": "\uC5F0\uD48D\uBA74" }, { "code": "4376032000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uAD34\uC0B0\uAD70", "dong": "\uC7A5\uC5F0\uBA74" }, { "code": "4376037000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uAD34\uC0B0\uAD70", "dong": "\uCCAD\uC548\uBA74" }, { "code": "4376036000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uAD34\uC0B0\uAD70", "dong": "\uCCAD\uCC9C\uBA74" }, { "code": "4376034000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uAD34\uC0B0\uAD70", "dong": "\uCE60\uC131\uBA74" }, { "code": "4380032000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uB2E8\uC591\uAD70", "dong": "\uAC00\uACE1\uBA74" }, { "code": "4380036000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uB2E8\uC591\uAD70", "dong": "\uB2E8\uC131\uBA74" }, { "code": "4380025000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uB2E8\uC591\uAD70", "dong": "\uB2E8\uC591\uC74D" }, { "code": "4380031000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uB2E8\uC591\uAD70", "dong": "\uB300\uAC15\uBA74" }, { "code": "4380025300", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uB2E8\uC591\uAD70", "dong": "\uB9E4\uD3EC\uC74D" }, { "code": "4380034000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uB2E8\uC591\uAD70", "dong": "\uC5B4\uC0C1\uCC9C\uBA74" }, { "code": "4380033000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uB2E8\uC591\uAD70", "dong": "\uC601\uCD98\uBA74" }, { "code": "4380035000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uB2E8\uC591\uAD70", "dong": "\uC801\uC131\uBA74" }, { "code": "4372039000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uBCF4\uC740\uAD70", "dong": "\uB0B4\uBD81\uBA74" }, { "code": "4372033000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uBCF4\uC740\uAD70", "dong": "\uB9C8\uB85C\uBA74" }, { "code": "4372025000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uBCF4\uC740\uAD70", "dong": "\uBCF4\uC740\uC74D" }, { "code": "4372040000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uBCF4\uC740\uAD70", "dong": "\uC0B0\uC678\uBA74" }, { "code": "4372035000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uBCF4\uC740\uAD70", "dong": "\uC0BC\uC2B9\uBA74" }, { "code": "4372031500", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uBCF4\uC740\uAD70", "dong": "\uC18D\uB9AC\uC0B0\uBA74" }, { "code": "4372036000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uBCF4\uC740\uAD70", "dong": "\uC218\uD55C\uBA74" }, { "code": "4372032500", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uBCF4\uC740\uAD70", "dong": "\uC7A5\uC548\uBA74" }, { "code": "4372034000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uBCF4\uC740\uAD70", "dong": "\uD0C4\uBD80\uBA74" }, { "code": "4372037000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uBCF4\uC740\uAD70", "dong": "\uD68C\uB0A8\uBA74" }, { "code": "4372038500", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uBCF4\uC740\uAD70", "dong": "\uD68C\uC778\uBA74" }, { "code": "4374034000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC601\uB3D9\uAD70", "dong": "\uB9E4\uACE1\uBA74" }, { "code": "4374035000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC601\uB3D9\uAD70", "dong": "\uC0C1\uCD0C\uBA74" }, { "code": "4374040000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC601\uB3D9\uAD70", "dong": "\uC2EC\uCC9C\uBA74" }, { "code": "4374036000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC601\uB3D9\uAD70", "dong": "\uC591\uAC15\uBA74" }, { "code": "4374039000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC601\uB3D9\uAD70", "dong": "\uC591\uC0B0\uBA74" }, { "code": "4374025000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC601\uB3D9\uAD70", "dong": "\uC601\uB3D9\uC74D" }, { "code": "4374031000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC601\uB3D9\uAD70", "dong": "\uC6A9\uC0B0\uBA74" }, { "code": "4374037000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC601\uB3D9\uAD70", "dong": "\uC6A9\uD654\uBA74" }, { "code": "4374033500", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC601\uB3D9\uAD70", "dong": "\uCD94\uD48D\uB839\uBA74" }, { "code": "4374038000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC601\uB3D9\uAD70", "dong": "\uD559\uC0B0\uBA74" }, { "code": "4374032000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC601\uB3D9\uAD70", "dong": "\uD669\uAC04\uBA74" }, { "code": "4373038000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC625\uCC9C\uAD70", "dong": "\uAD70\uBD81\uBA74" }, { "code": "4373037000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC625\uCC9C\uAD70", "dong": "\uAD70\uC11C\uBA74" }, { "code": "4373031000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC625\uCC9C\uAD70", "dong": "\uB3D9\uC774\uBA74" }, { "code": "4373032000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC625\uCC9C\uAD70", "dong": "\uC548\uB0A8\uBA74" }, { "code": "4373033000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC625\uCC9C\uAD70", "dong": "\uC548\uB0B4\uBA74" }, { "code": "4373025000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC625\uCC9C\uAD70", "dong": "\uC625\uCC9C\uC74D" }, { "code": "4373036000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC625\uCC9C\uAD70", "dong": "\uC774\uC6D0\uBA74" }, { "code": "4373035000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC625\uCC9C\uAD70", "dong": "\uCCAD\uC0B0\uBA74" }, { "code": "4373034000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC625\uCC9C\uAD70", "dong": "\uCCAD\uC131\uBA74" }, { "code": "4377037000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC74C\uC131\uAD70", "dong": "\uAC10\uACE1\uBA74" }, { "code": "4377025300", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC74C\uC131\uAD70", "dong": "\uAE08\uC655\uC74D" }, { "code": "4377025600", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC74C\uC131\uAD70", "dong": "\uB300\uC18C\uC74D" }, { "code": "4377026100", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC74C\uC131\uAD70", "dong": "\uB300\uC18C\uC74D\uC131\uBCF8\uC0B0\uC5C5\uB2E8\uC9C0\uCD9C\uC7A5\uC18C" }, { "code": "4377033000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC74C\uC131\uAD70", "dong": "\uB9F9\uB3D9\uBA74" }, { "code": "4377033500", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC74C\uC131\uAD70", "dong": "\uB9F9\uB3D9\uBA74\uD601\uC2E0\uB3C4\uC2DC\uCD9C\uC7A5\uC18C" }, { "code": "4377035000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC74C\uC131\uAD70", "dong": "\uC0BC\uC131\uBA74" }, { "code": "4377036000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC74C\uC131\uAD70", "dong": "\uC0DD\uADF9\uBA74" }, { "code": "4377031000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC74C\uC131\uAD70", "dong": "\uC18C\uC774\uBA74" }, { "code": "4377032000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC74C\uC131\uAD70", "dong": "\uC6D0\uB0A8\uBA74" }, { "code": "4377025000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC74C\uC131\uAD70", "dong": "\uC74C\uC131\uC74D" }, { "code": "4315051000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uAD50\uB3D9" }, { "code": "4315031000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uAE08\uC131\uBA74" }, { "code": "4315053700", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uB0A8\uD604\uB3D9" }, { "code": "4315034000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uB355\uC0B0\uBA74" }, { "code": "4315036000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uBC31\uC6B4\uBA74" }, { "code": "4315025000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uBD09\uC591\uC74D" }, { "code": "4315038000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uC1A1\uD559\uBA74" }, { "code": "4315033000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uC218\uC0B0\uBA74" }, { "code": "4315057700", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uC2E0\uBC31\uB3D9" }, { "code": "4315054700", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uC601\uC11C\uB3D9" }, { "code": "4315056000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uC6A9\uB450\uB3D9" }, { "code": "4315051800", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uC758\uB9BC\uC9C0\uB3D9" }, { "code": "4315052800", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uC911\uC559\uB3D9" }, { "code": "4315059000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uCCAD\uC804\uB3D9" }, { "code": "4315032000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uCCAD\uD48D\uBA74" }, { "code": "4315035000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uD55C\uC218\uBA74" }, { "code": "4315060500", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC81C\uCC9C\uC2DC", "dong": "\uD654\uC0B0\uB3D9" }, { "code": "4374531000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC99D\uD3C9\uAD70", "dong": "\uB3C4\uC548\uBA74" }, { "code": "4374525000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC99D\uD3C9\uAD70", "dong": "\uC99D\uD3C9\uC74D" }, { "code": "4375037000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC9C4\uCC9C\uAD70", "dong": "\uAD11\uD61C\uC6D0\uBA74" }, { "code": "4375025300", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC9C4\uCC9C\uAD70", "dong": "\uB355\uC0B0\uC74D" }, { "code": "4375025400", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC9C4\uCC9C\uAD70", "dong": "\uB355\uC0B0\uC74D\uD601\uC2E0\uB3C4\uC2DC\uCD9C\uC7A5\uC18C" }, { "code": "4375033000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC9C4\uCC9C\uAD70", "dong": "\uBB38\uBC31\uBA74" }, { "code": "4375034000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC9C4\uCC9C\uAD70", "dong": "\uBC31\uACE1\uBA74" }, { "code": "4375035000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC9C4\uCC9C\uAD70", "dong": "\uC774\uC6D4\uBA74" }, { "code": "4375025000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC9C4\uCC9C\uAD70", "dong": "\uC9C4\uCC9C\uC74D" }, { "code": "4375032000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uC9C4\uCC9C\uAD70", "dong": "\uCD08\uD3C9\uBA74" }, { "code": "4311133000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC0C1\uB2F9\uAD6C", "dong": "\uAC00\uB355\uBA74" }, { "code": "4311168000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC0C1\uB2F9\uAD6C", "dong": "\uAE08\uCC9C\uB3D9" }, { "code": "4311134000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC0C1\uB2F9\uAD6C", "dong": "\uB0A8\uC77C\uBA74" }, { "code": "4311131000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC0C1\uB2F9\uAD6C", "dong": "\uB0AD\uC131\uBA74" }, { "code": "4311135000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC0C1\uB2F9\uAD6C", "dong": "\uBB38\uC758\uBA74" }, { "code": "4311132000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC0C1\uB2F9\uAD6C", "dong": "\uBBF8\uC6D0\uBA74" }, { "code": "4311154500", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC0C1\uB2F9\uAD6C", "dong": "\uC131\uC548\uB3D9" }, { "code": "4311167000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC0C1\uB2F9\uAD6C", "dong": "\uC601\uC6B4\uB3D9" }, { "code": "4311169000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC0C1\uB2F9\uAD6C", "dong": "\uC6A9\uB2F4.\uBA85\uC554.\uC0B0\uC131\uB3D9" }, { "code": "4311172000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC0C1\uB2F9\uAD6C", "dong": "\uC6A9\uC5541\uB3D9" }, { "code": "4311173000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC0C1\uB2F9\uAD6C", "dong": "\uC6A9\uC5542\uB3D9" }, { "code": "4311152500", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC0C1\uB2F9\uAD6C", "dong": "\uC911\uC559\uB3D9" }, { "code": "4311162000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC0C1\uB2F9\uAD6C", "dong": "\uD0D1\uB300\uC131\uB3D9" }, { "code": "4311231000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC11C\uC6D0\uAD6C", "dong": "\uB0A8\uC774\uBA74" }, { "code": "4311254000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC11C\uC6D0\uAD6C", "dong": "\uBAA8\uCDA9\uB3D9" }, { "code": "4311256000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC11C\uC6D0\uAD6C", "dong": "\uBD84\uD3C9\uB3D9" }, { "code": "4311251000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC11C\uC6D0\uAD6C", "dong": "\uC0AC\uC9C11\uB3D9" }, { "code": "4311252000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC11C\uC6D0\uAD6C", "dong": "\uC0AC\uC9C12\uB3D9" }, { "code": "4311253000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC11C\uC6D0\uAD6C", "dong": "\uC0AC\uCC3D\uB3D9" }, { "code": "4311255000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC11C\uC6D0\uAD6C", "dong": "\uC0B0\uB0A8\uB3D9" }, { "code": "4311259000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC11C\uC6D0\uAD6C", "dong": "\uC131\uD654.\uAC1C\uC2E0.\uC8FD\uB9BC\uB3D9" }, { "code": "4311257000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC11C\uC6D0\uAD6C", "dong": "\uC218\uACE11\uB3D9" }, { "code": "4311258000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC11C\uC6D0\uAD6C", "dong": "\uC218\uACE12\uB3D9" }, { "code": "4311232000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uC11C\uC6D0\uAD6C", "dong": "\uD604\uB3C4\uBA74" }, { "code": "4311452000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uCCAD\uC6D0\uAD6C", "dong": "\uB0B4\uB3551\uB3D9" }, { "code": "4311453000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uCCAD\uC6D0\uAD6C", "dong": "\uB0B4\uB3552\uB3D9" }, { "code": "4311425000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uCCAD\uC6D0\uAD6C", "dong": "\uB0B4\uC218\uC74D" }, { "code": "4311431000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uCCAD\uC6D0\uAD6C", "dong": "\uBD81\uC774\uBA74" }, { "code": "4311455000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uCCAD\uC6D0\uAD6C", "dong": "\uC624\uADFC\uC7A5\uB3D9" }, { "code": "4311425300", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uCCAD\uC6D0\uAD6C", "dong": "\uC624\uCC3D\uC74D" }, { "code": "4311451000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uCCAD\uC6D0\uAD6C", "dong": "\uC6B0\uC554\uB3D9" }, { "code": "4311454000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uCCAD\uC6D0\uAD6C", "dong": "\uC728\uB7C9.\uC0AC\uCC9C\uB3D9" }, { "code": "4311374700", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uD765\uB355\uAD6C", "dong": "\uAC00\uACBD\uB3D9" }, { "code": "4311331000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uD765\uB355\uAD6C", "dong": "\uAC15\uB0B4\uBA74" }, { "code": "4311376000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uD765\uB355\uAD6C", "dong": "\uAC15\uC11C\uC81C1\uB3D9" }, { "code": "4311377000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uD765\uB355\uAD6C", "dong": "\uAC15\uC11C\uC81C2\uB3D9" }, { "code": "4311374100", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uD765\uB355\uAD6C", "dong": "\uBCF5\uB3001\uB3D9" }, { "code": "4311374200", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uD765\uB355\uAD6C", "dong": "\uBCF5\uB3002\uB3D9" }, { "code": "4311375100", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uD765\uB355\uAD6C", "dong": "\uBD09\uBA851\uB3D9" }, { "code": "4311375600", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uD765\uB355\uAD6C", "dong": "\uBD09\uBA852.\uC1A1\uC815\uB3D9" }, { "code": "4311325000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uD765\uB355\uAD6C", "dong": "\uC624\uC1A1\uC74D" }, { "code": "4311332000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uD765\uB355\uAD6C", "dong": "\uC625\uC0B0\uBA74" }, { "code": "4311370000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCCAD\uC8FC\uC2DC \uD765\uB355\uAD6C", "dong": "\uC6B4\uCC9C.\uC2E0\uBD09\uB3D9" }, { "code": "4313053500", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uAD50\uD604.\uC548\uB9BC\uB3D9" }, { "code": "4313054000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uAD50\uD6042\uB3D9" }, { "code": "4313039000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uAE08\uAC00\uBA74" }, { "code": "4313036000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uB178\uC740\uBA74" }, { "code": "4313060500", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uB2EC\uCC9C\uB3D9" }, { "code": "4313033500", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uB300\uC18C\uC6D0\uBA74" }, { "code": "4313040000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uB3D9\uB7C9\uBA74" }, { "code": "4313064000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uBAA9\uD589.\uC6A9\uD0C4\uB3D9" }, { "code": "4313057100", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uBB38\uD654\uB3D9" }, { "code": "4313061000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uBD09\uBC29\uB3D9" }, { "code": "4313041000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uC0B0\uCC99\uBA74" }, { "code": "4313031000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uC0B4\uBBF8\uBA74" }, { "code": "4313051500", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uC131\uB0B4.\uCDA9\uC778\uB3D9" }, { "code": "4313043000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uC18C\uD0DC\uBA74" }, { "code": "4313032500", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uC218\uC548\uBCF4\uBA74" }, { "code": "4313035000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uC2E0\uB2C8\uBA74" }, { "code": "4313037000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uC559\uC131\uBA74" }, { "code": "4313042000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uC5C4\uC815\uBA74" }, { "code": "4313063000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uC5F0\uC218\uB3D9" }, { "code": "4313055000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uC6A9\uC0B0\uB3D9" }, { "code": "4313025000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uC8FC\uB355\uC74D" }, { "code": "4313038500", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uC911\uC559\uD0D1\uBA74" }, { "code": "4313056000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uC9C0\uD604\uB3D9" }, { "code": "4313062500", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uCE60\uAE08.\uAE08\uB989\uB3D9" }, { "code": "4313058000", "province": "\uCDA9\uCCAD\uBD81\uB3C4", "district": "\uCDA9\uC8FC\uC2DC", "dong": "\uD638\uC554.\uC9C1\uB3D9" }];

// packages/region-picker/src/regions.ts
var sortKorean = (left, right) => left.localeCompare(right, "ko");
var provinceNames = Array.from(new Set(adminRegions.map((region) => region.province))).sort(sortKorean);
var regionsByCode = new Map(adminRegions.map((region) => [region.code, region]));
var NATIONWIDE_REGION_TARGET_CODE = "__nationwide__";
var DISTRICT_TARGET_PREFIX = "__district__:";
var PROVINCE_TARGET_PREFIX = "__province__:";
var administrativeRegions = provinceNames.map((name) => {
  const provinceRows = adminRegions.filter((region) => region.province === name);
  const districtNames = Array.from(new Set(provinceRows.map((region) => region.district))).sort(sortKorean);
  return {
    name,
    districts: districtNames.map((districtName) => ({
      name: districtName,
      towns: provinceRows.filter((region) => region.district === districtName).map((region) => region.dong).sort(sortKorean)
    }))
  };
});
var regionSearchIndex = adminRegions.map((region) => ({
  ...region,
  path: `${region.province} ${region.district} ${region.dong}`
}));
function getAdminProvinces() {
  return provinceNames;
}
function getAdminDistricts(province) {
  return Array.from(new Set(adminRegions.filter((region) => region.province === province).map((region) => region.district))).sort(sortKorean);
}
function findAdminRegionByCode(code) {
  return regionsByCode.get(code);
}
function isAdminRegionCode(value) {
  return /^\d{10}$/.test(value) && regionsByCode.has(value);
}
function districtRegionTargetCode(province, district) {
  return `${DISTRICT_TARGET_PREFIX}${province}:${district}`;
}
function provinceRegionTargetCode(province) {
  if (!provinceNames.includes(province)) throw new TypeError("\uC815\uBCF8 \uC2DC\xB7\uB3C4 \uC774\uB984\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.");
  return `${PROVINCE_TARGET_PREFIX}${province}`;
}
function buildAdminRegionHierarchy() {
  return Object.fromEntries(administrativeRegions.map((province) => [
    province.name,
    Object.fromEntries(province.districts.map((district) => [district.name, district.towns]))
  ]));
}
var KOREAN_REGION_HIERARCHY = buildAdminRegionHierarchy();

// shared/store-category.ts
var STANDARD_STORE_CATEGORIES = [
  "\uC2DD\uB2F9\xB7\uB9DB\uC9D1",
  "\uCE74\uD398\xB7\uB514\uC800\uD2B8",
  "\uACE8\uD504",
  "\uC6B4\uB3D9\xB7\uD5EC\uC2A4",
  "\uBDF0\uD2F0\xB7\uBBF8\uC6A9",
  "\uC0DD\uD65C\xB7\uD3B8\uC758",
  "\uBCD1\uC6D0\xB7\uC57D\uAD6D",
  "\uC8FC\uB958/\uC720\uD765",
  "\uC219\uBC15"
];
var OTHER_STORE_CATEGORY = "\uAE30\uD0C0";
var STORE_CATEGORY_SUBCATEGORIES = {
  "\uC2DD\uB2F9\xB7\uB9DB\uC9D1": ["\uD55C\uC2DD", "\uC911\uC2DD", "\uC77C\uC2DD", "\uC591\uC2DD", "\uACE0\uAE30", "\uCE58\uD0A8", "\uD53C\uC790", "\uBD84\uC2DD", "\uC8FC\uC810", "\uBC18\uCC2C", "\uAE30\uD0C0"],
  "\uCE74\uD398\xB7\uB514\uC800\uD2B8": ["\uCE74\uD398", "\uBCA0\uC774\uCEE4\uB9AC", "\uB514\uC800\uD2B8", "\uB5A1\uC9D1", "\uC544\uC774\uC2A4\uD06C\uB9BC\xB7\uBE59\uC218", "\uC74C\uB8CC", "\uAE30\uD0C0"],
  "\uACE8\uD504": ["\uC2A4\uD06C\uB9B0\uACE8\uD504", "\uACE8\uD504\uC5F0\uC2B5\uC7A5", "\uACE8\uD504\uB808\uC2A8", "\uACE8\uD504\uC7A5 \uBD80\uD0B9", "\uAE30\uD0C0"],
  "\uC6B4\uB3D9\xB7\uD5EC\uC2A4": ["\uD5EC\uC2A4/PT", "\uD544\uB77C\uD14C\uC2A4", "\uC694\uAC00", "\uD14C\uB2C8\uC2A4", "\uC218\uC601", "\uD06C\uB85C\uC2A4\uD54F\xB7\uBCF5\uC2F1", "\uAC1C\uC778 \uB808\uC2A8", "\uAE30\uD0C0"],
  "\uBDF0\uD2F0\xB7\uBBF8\uC6A9": ["\uBBF8\uC6A9\uC2E4", "\uB124\uC77C", "\uD53C\uBD80\uAD00\uB9AC\uC2E4", "\uB9C8\uC0AC\uC9C0", "\uC18D\uB208\uC379", "\uC641\uC2F1", "\uBC14\uBC84\uC0F5", "\uAE30\uD0C0"],
  "\uC0DD\uD65C\xB7\uD3B8\uC758": ["\uC138\uD0C1\uC18C", "\uBE68\uB798\uBC29", "\uC637\uC218\uC120", "\uCCAD\uC18C", "\uBC18\uB824\uB3D9\uBB3C", "\uC548\uACBD", "\uD559\uC6D0", "\uC138\uCC28", "\uCE74\uC13C\uD130\xB7\uC815\uBE44", "\uC778\uD14C\uB9AC\uC5B4\xB7\uC5F4\uC1E0", "\uAE30\uD0C0"],
  "\uBCD1\uC6D0\xB7\uC57D\uAD6D": ["\uD53C\uBD80\uACFC", "\uC131\uD615\uC678\uACFC", "\uCE58\uACFC", "\uC548\uACFC", "\uC815\uD615\uC678\uACFC", "\uB0B4\uACFC", "\uD55C\uC758\uC6D0", "\uB3D9\uB124 \uC57D\uAD6D", "\uC774\uBE44\uC778\uD6C4\uACFC", "\uC0B0\uBD80\uC778\uACFC", "\uC18C\uC544\uACFC", "\uB3D9\uBB3C\uBCD1\uC6D0", "\uAE30\uD0C0"],
  "\uC8FC\uB958/\uC720\uD765": ["\uD638\uD504/\uB9E5\uC8FC\uD38D", "\uC774\uC790\uCE74\uC57C", "\uC694\uB9AC\uC8FC\uC810/\uD3EC\uCC28", "\uBC14(Bar)/\uC640\uC778", "\uAC10\uC131\uC8FC\uC810/\uC720\uD765"],
  "\uC219\uBC15": ["\uD638\uD154/\uB9AC\uC870\uD2B8", "\uBAA8\uD154", "\uD39C\uC158/\uD480\uBE4C\uB77C", "\uAC8C\uC2A4\uD2B8\uD558\uC6B0\uC2A4", "\uCEA0\uD551/\uAE00\uB7A8\uD551"],
  "\uAE30\uD0C0": ["\uAE30\uD0C0"]
};
var normalizeKey = (value) => String(value ?? "").normalize("NFC").trim().toLocaleLowerCase("ko-KR").replace(/[\s·・/\\()[\]{}_:-]+/g, "");
var categoryAliases = {};
var addAliases = (category, values) => {
  for (const value of values) categoryAliases[normalizeKey(value)] = category;
};
addAliases("\uC2DD\uB2F9\xB7\uB9DB\uC9D1", [
  ...STORE_CATEGORY_SUBCATEGORIES["\uC2DD\uB2F9\xB7\uB9DB\uC9D1"],
  "\uC74C\uC2DD",
  "\uC74C\uC2DD\uC810",
  "\uC74C\uC2DD\uC810\uC5C5",
  "\uC74C\uC2DD\uC810/\uB9DB\uC9D1",
  "\uC8FC\uC810\xB7\uD3EC\uCC28",
  "\uD55C\uC2DD\xB7\uACE0\uAE30",
  "\uC77C\uC2DD\xB7\uC911\uC2DD\xB7\uC591\uC2DD",
  "FOOD",
  "RESTAURANT",
  "RESTAURANTS"
]);
addAliases("\uCE74\uD398\xB7\uB514\uC800\uD2B8", [
  ...STORE_CATEGORY_SUBCATEGORIES["\uCE74\uD398\xB7\uB514\uC800\uD2B8"],
  "\uCE74\uD398",
  "\uCE74\uD398/\uB514\uC800\uD2B8",
  "\uCE74\uD398\xB7\uBCA0\uC774\uCEE4\uB9AC",
  "\uCEE4\uD53C\uC804\uBB38\uC810",
  "\uCEE4\uD53C",
  "\uC81C\uACFC",
  "\uB514\uC800\uD2B8\xB7\uBCA0\uC774\uCEE4\uB9AC",
  "CAFE",
  "COFFEE",
  "DESSERT",
  "BAKERY"
]);
addAliases("\uACE8\uD504", [
  ...STORE_CATEGORY_SUBCATEGORIES.\uACE8\uD504,
  "\uC2A4\uD06C\uB9B0 \uACE8\uD504",
  "\uC2E4\uB0B4\xB7\uC57C\uC678 \uC5F0\uC2B5\uC7A5",
  "1:1 \uD504\uB85C \uB808\uC2A8",
  "\uACE8\uD504\uC6A9\uD488\xB7\uD53C\uD305",
  "\uACE8\uD504 \uBD80\uD0B9",
  "\uACE8\uD504\uC7A5 \uC608\uC57D",
  "\uACE8\uD504 \uC608\uC57D",
  "GOLF"
]);
addAliases("\uC6B4\uB3D9\xB7\uD5EC\uC2A4", [
  ...STORE_CATEGORY_SUBCATEGORIES["\uC6B4\uB3D9\xB7\uD5EC\uC2A4"],
  "\uC6B4\uB3D9",
  "\uC6B4\uB3D9\xB7\uB808\uC800",
  "\uD5EC\uC2A4\xB7\uC2A4\uD3EC\uCE20",
  "\uC2A4\uD3EC\uCE20",
  "\uD53C\uD2B8\uB2C8\uC2A4",
  "\uD544\uB77C\uD14C\uC2A4\xB7\uC694\uAC00",
  "\uD53C\uD2B8\uB2C8\uC2A4\xB7\uC6B4\uB3D9",
  "\uD5EC\uC2A4\xB7\uC694\uAC00",
  "FITNESS",
  "SPORTS",
  "EXERCISE",
  "HEALTH_FITNESS"
]);
addAliases("\uBDF0\uD2F0\xB7\uBBF8\uC6A9", [
  ...STORE_CATEGORY_SUBCATEGORIES["\uBDF0\uD2F0\xB7\uBBF8\uC6A9"],
  "\uBDF0\uD2F0",
  "\uBDF0\uD2F0/\uBBF8\uC6A9",
  "\uBBF8\uC6A9",
  "\uD5E4\uC5B4",
  "\uB124\uC77C\xB7\uD328\uB514",
  "\uB124\uC77C\xB7\uC18D\uB208\uC379",
  "\uD53C\uBD80\xB7\uC5D0\uC2A4\uD14C\uD2F1",
  "\uD53C\uBD80\uAD00\uB9AC",
  "\uC18D\uB208\uC379\xB7\uC641\uC2F1",
  "BEAUTY"
]);
addAliases("\uC0DD\uD65C\xB7\uD3B8\uC758", [
  ...STORE_CATEGORY_SUBCATEGORIES["\uC0DD\uD65C\xB7\uD3B8\uC758"],
  "\uC0DD\uD65C",
  "\uC0DD\uD65C/\uD3B8\uC758",
  "\uC0DD\uD65C\uC11C\uBE44\uC2A4",
  "\uC138\uD0C1",
  "\uC138\uD0C1\xB7\uC218\uC120",
  "\uC138\uD0C1/\uC218\uC120",
  "\uC218\uC120",
  "\uD3AB",
  "\uAD50\uC721/\uD559\uC6D0",
  "\uAD50\uC721\xB7\uD559\uC6D0",
  "\uC138\uCC28/\uB514\uD14C\uC77C\uB9C1",
  "\uCE74\uC13C\uD130/\uC815\uBE44",
  "\uC778\uD14C\uB9AC\uC5B4/\uC5F4\uC1E0",
  "LIFESTYLE",
  "LIFE",
  "CONVENIENCE"
]);
addAliases("\uBCD1\uC6D0\xB7\uC57D\uAD6D", [
  ...STORE_CATEGORY_SUBCATEGORIES["\uBCD1\uC6D0\xB7\uC57D\uAD6D"],
  "\uBCD1\uC6D0",
  "\uBCD1\uC758\uC6D0",
  "\uBCD1\uC758\uC6D0/\uAC74\uAC15",
  "\uC758\uB8CC",
  "\uC758\uC6D0",
  "\uD53C\uBD80\uACFC\xB7\uC131\uD615\uC678\uACFC",
  "\uD55C\uBC29\uBCD1\uC6D0",
  "\uC57D\uAD6D",
  "\uB3D9\uB124\uC57D\uAD6D",
  "HEALTHCARE",
  "MEDICAL",
  "PHARMACY"
]);
addAliases("\uC8FC\uB958/\uC720\uD765", [
  ...STORE_CATEGORY_SUBCATEGORIES["\uC8FC\uB958/\uC720\uD765"],
  "\uC8FC\uB958",
  "\uC720\uD765",
  "\uD638\uD504\uC9D1",
  "\uB9E5\uC8FC\uD38D",
  "\uC694\uB9AC\uC8FC\uC810",
  "\uD3EC\uCC28",
  "\uC640\uC778\uBC14",
  "\uAC10\uC131\uC8FC\uC810",
  "BAR",
  "NIGHTLIFE",
  "ALCOHOL"
]);
addAliases("\uC219\uBC15", [
  ...STORE_CATEGORY_SUBCATEGORIES["\uC219\uBC15"],
  "\uC219\uBC15\uC5C5",
  "\uD638\uD154",
  "\uB9AC\uC870\uD2B8",
  "\uD39C\uC158",
  "\uD480\uBE4C\uB77C",
  "\uCEA0\uD551",
  "\uAE00\uB7A8\uD551",
  "LODGING",
  "ACCOMMODATION"
]);
for (const category of STANDARD_STORE_CATEGORIES) addAliases(category, [category]);
addAliases(OTHER_STORE_CATEGORY, ["\uAE30\uD0C0", "OTHER", "OTHERS", "ETC", "UNCLASSIFIED"]);
var categoryByKey = new Map(Object.entries(categoryAliases));
function normalizeStoreCategory(value, legacyDetail) {
  const primary = categoryByKey.get(normalizeKey(value));
  const detail = categoryByKey.get(normalizeKey(legacyDetail));
  if (detail === "\uBCD1\uC6D0\xB7\uC57D\uAD6D" && primary !== "\uBCD1\uC6D0\xB7\uC57D\uAD6D") return "\uBCD1\uC6D0\xB7\uC57D\uAD6D";
  if (primary && primary !== OTHER_STORE_CATEGORY) return primary;
  if (detail && detail !== OTHER_STORE_CATEGORY) return detail;
  return primary ?? OTHER_STORE_CATEGORY;
}
function normalizeStoreSubcategory(category, value) {
  const canonicalCategory = normalizeStoreCategory(category);
  const options = STORE_CATEGORY_SUBCATEGORIES[canonicalCategory];
  const raw = String(value ?? "").trim();
  if (!raw) return options[0];
  const key = normalizeKey(raw);
  const exact = options.find((option) => normalizeKey(option) === key);
  if (exact) return exact;
  const legacyMinor = categoryByKey.get(key);
  const categorySpecificAliases = {
    "\uC8FC\uB958/\uC720\uD765": { \uD638\uD504: "\uD638\uD504/\uB9E5\uC8FC\uD38D", \uD638\uD504\uC9D1: "\uD638\uD504/\uB9E5\uC8FC\uD38D", \uB9E5\uC8FC\uD38D: "\uD638\uD504/\uB9E5\uC8FC\uD38D", \uC694\uB9AC\uC8FC\uC810: "\uC694\uB9AC\uC8FC\uC810/\uD3EC\uCC28", \uD3EC\uCC28: "\uC694\uB9AC\uC8FC\uC810/\uD3EC\uCC28", \uC640\uC778\uBC14: "\uBC14(Bar)/\uC640\uC778" },
    "\uC219\uBC15": { \uD638\uD154: "\uD638\uD154/\uB9AC\uC870\uD2B8", \uB9AC\uC870\uD2B8: "\uD638\uD154/\uB9AC\uC870\uD2B8", \uD39C\uC158: "\uD39C\uC158/\uD480\uBE4C\uB77C", \uD480\uBE4C\uB77C: "\uD39C\uC158/\uD480\uBE4C\uB77C", \uCEA0\uD551: "\uCEA0\uD551/\uAE00\uB7A8\uD551", \uAE00\uB7A8\uD551: "\uCEA0\uD551/\uAE00\uB7A8\uD551" }
  };
  if (legacyMinor === canonicalCategory || categorySpecificAliases[canonicalCategory]?.[key]) {
    const aliases = {
      \uCEE4\uD53C\uC804\uBB38\uC810: "\uCE74\uD398",
      \uCEE4\uD53C: "\uCE74\uD398",
      \uC81C\uACFC: "\uBCA0\uC774\uCEE4\uB9AC",
      "\uB514\uC800\uD2B8\uBCA0\uC774\uCEE4\uB9AC": "\uBCA0\uC774\uCEE4\uB9AC",
      "\uC77C\uBC18\uC8FC\uC810": "\uC8FC\uC810",
      \uD3EC\uCC28: "\uC8FC\uC810",
      \uC640\uC778\uBC14: "\uC8FC\uC810",
      "\uD55C\uC2DD\uC2DD\uC0AC\uB958": "\uD55C\uC2DD",
      "\uACE0\uAE30\uAD6C\uC774": "\uACE0\uAE30",
      "\uCE58\uD0A8\uD53C\uC790": "\uCE58\uD0A8",
      "\uCE58\uD0A8\uD328\uC2A4\uD2B8\uD478\uB4DC": "\uCE58\uD0A8",
      "\uD53C\uD2B8\uB2C8\uC2A4\uC6B4\uB3D9": "\uD5EC\uC2A4/PT",
      "\uD5EC\uC2A4\uC694\uAC00": "\uD5EC\uC2A4/PT",
      "\uD544\uB77C\uD14C\uC2A4\uC694\uAC00": "\uD544\uB77C\uD14C\uC2A4",
      "\uC138\uD0C1\uC218\uC120": "\uC138\uD0C1\uC18C",
      \uC0DD\uD65C\uC11C\uBE44\uC2A4: "\uCCAD\uC18C",
      "\uBCF4\uC2B5\uD559\uC6D0": "\uD559\uC6D0",
      \uC5B4\uD559\uC6D0: "\uD559\uC6D0",
      "\uAD50\uC721\uD559\uC6D0": "\uD559\uC6D0",
      "\uC2A4\uD06C\uB9B0\uACE8\uD504": "\uC2A4\uD06C\uB9B0\uACE8\uD504",
      "\uACE8\uD504\uC5F0\uC2B5": "\uACE8\uD504\uC5F0\uC2B5\uC7A5",
      "11\uC218\uC5C5": "\uAC1C\uC778 \uB808\uC2A8",
      "11\uD504\uB85C\uB808\uC2A8": "\uACE8\uD504\uB808\uC2A8",
      "\uACE8\uD504\uC608\uC57D": "\uACE8\uD504\uC7A5 \uBD80\uD0B9",
      "\uACE8\uD504\uBD80\uD0B9": "\uACE8\uD504\uC7A5 \uBD80\uD0B9",
      "\uD53C\uBD80\uAD00\uB9AC": "\uD53C\uBD80\uAD00\uB9AC\uC2E4",
      \uC5D0\uC2A4\uD14C\uD2F1: "\uD53C\uBD80\uAD00\uB9AC\uC2E4",
      "\uB3D9\uB124\uC57D\uAD6D": "\uB3D9\uB124 \uC57D\uAD6D",
      "\uD55C\uBC29\uBCD1\uC6D0": "\uD55C\uC758\uC6D0",
      "\uCE74\uC13C\uD130\uC815\uBE44": "\uCE74\uC13C\uD130\xB7\uC815\uBE44",
      "\uC778\uD14C\uB9AC\uC5B4\uC5F4\uC1E0": "\uC778\uD14C\uB9AC\uC5B4\xB7\uC5F4\uC1E0"
    };
    const mapped = categorySpecificAliases[canonicalCategory]?.[key] ?? aliases[key];
    if (mapped && options.includes(mapped)) return mapped;
  }
  return OTHER_STORE_CATEGORY;
}
function isStoreAdultRestricted(category, isAdultOnly) {
  return normalizeStoreCategory(category) === "\uC8FC\uB958/\uC720\uD765" || isAdultOnly === true;
}

// merchant/server/admin-charge-management-model.ts
function parseDateKey(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new TypeError("\uAE30\uAC04 \uB0A0\uC9DC\uB294 YYYY-MM-DD \uD615\uC2DD\uC774\uC5B4\uC57C \uD569\uB2C8\uB2E4.");
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (year < 1 || year > 9999 || parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
    throw new TypeError("\uC720\uD6A8\uD558\uC9C0 \uC54A\uC740 \uAE30\uAC04 \uB0A0\uC9DC\uC785\uB2C8\uB2E4.");
  }
  return { year, month, day };
}
function addCalendarDays(dateKey, amount) {
  const { year, month, day } = parseDateKey(dateKey);
  return new Date(Date.UTC(year, month - 1, day + amount)).toISOString().slice(0, 10);
}
function safeKrw(value) {
  if (typeof value === "number") return Number.isSafeInteger(value) && value >= 0 ? value : null;
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null;
}
function safeAdd2(left, right) {
  const sum = left + right;
  return Number.isSafeInteger(sum) ? sum : null;
}
function getSeoulChargeWindow(period) {
  if (period.mode === "month") {
    if (!/^\d{4}-\d{2}$/.test(period.monthKey)) throw new TypeError("\uC6D4 \uAE30\uAC04\uC740 YYYY-MM \uD615\uC2DD\uC774\uC5B4\uC57C \uD569\uB2C8\uB2E4.");
    const result = getSeoulPeriodWindow("month", period.monthKey);
    return { key: result.key, start: result.start, end: result.end, timezone: "Asia/Seoul" };
  }
  const from = parseDateKey(period.fromDate);
  const to = parseDateKey(period.toDate);
  const fromUtc = Date.UTC(from.year, from.month - 1, from.day);
  const toUtc = Date.UTC(to.year, to.month - 1, to.day);
  if (toUtc < fromUtc) throw new TypeError("\uC885\uB8CC\uC77C\uC740 \uC2DC\uC791\uC77C\uBCF4\uB2E4 \uBE60\uB97C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
  const inclusiveDays = Math.floor((toUtc - fromUtc) / 864e5) + 1;
  if (inclusiveDays > 366) throw new TypeError("\uC870\uD68C \uAE30\uAC04\uC740 \uCD5C\uB300 366\uC77C\uC785\uB2C8\uB2E4.");
  return {
    key: `${period.fromDate}~${period.toDate}`,
    start: /* @__PURE__ */ new Date(`${period.fromDate}T00:00:00.000+09:00`),
    end: /* @__PURE__ */ new Date(`${addCalendarDays(period.toDate, 1)}T00:00:00.000+09:00`),
    timezone: "Asia/Seoul"
  };
}
function canonicalChargeCategory(fields) {
  const majorCategory = normalizeStoreCategory(fields.category, fields.businessType);
  return {
    majorCategory,
    minorCategory: normalizeStoreSubcategory(majorCategory, fields.businessType)
  };
}
function matchesChargeCategory(fields, selection) {
  const normalized = canonicalChargeCategory(fields);
  return (!selection.majorCategory || normalized.majorCategory === selection.majorCategory) && (!selection.minorCategory || normalized.minorCategory === selection.minorCategory);
}
function calculateChargeSummary(topups, walletRows, sourceCapped) {
  let confirmedTopupKrw = 0;
  let confirmedTopupCount = 0;
  let actualUsageDeductionKrw = 0;
  let actualUsageCount = 0;
  let complete = !sourceCapped;
  for (const row of topups) {
    if (row.status !== "succeeded") continue;
    if (!row.providerTransactionId || !row.confirmedAt) {
      complete = false;
      continue;
    }
    const amount = safeKrw(row.amount);
    const next = amount === null ? null : safeAdd2(confirmedTopupKrw, amount);
    if (next === null) complete = false;
    else {
      confirmedTopupKrw = next;
      confirmedTopupCount += 1;
    }
  }
  for (const row of walletRows) {
    if (row.entryType !== "settlement") continue;
    const amount = safeKrw(row.amount);
    const next = amount === null ? null : safeAdd2(actualUsageDeductionKrw, amount);
    if (next === null) complete = false;
    else {
      actualUsageDeductionKrw = next;
      actualUsageCount += 1;
    }
  }
  return {
    complete,
    confirmedTopupKrw: complete ? confirmedTopupKrw : null,
    confirmedTopupCount: complete ? confirmedTopupCount : null,
    actualUsageDeductionKrw: complete ? actualUsageDeductionKrw : null,
    actualUsageCount: complete ? actualUsageCount : null,
    unavailableReason: complete ? null : sourceCapped ? "\uC6D0\uCC9C \uAE30\uB85D \uC0C1\uD55C\uC5D0 \uB3C4\uB2EC\uD558\uC5EC \uC815\uD655\uD55C \uD569\uACC4\uB97C \uD45C\uC2DC\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." : "PG \uD655\uC815 \uADFC\uAC70 \uB610\uB294 \uC548\uC804\uD55C \uC6D0 \uB2E8\uC704 \uAE08\uC561\uC774 \uB204\uB77D\uB418\uC5B4 \uC815\uD655\uD55C \uD569\uACC4\uB97C \uD45C\uC2DC\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4."
  };
}

// merchant/server/admin-charge-management.ts
var storeCategoryValues = [...STANDARD_STORE_CATEGORIES, OTHER_STORE_CATEGORY];
var periodSchema = z7.discriminatedUnion("mode", [
  z7.object({ mode: z7.literal("month"), monthKey: z7.string().regex(/^\d{4}-\d{2}$/) }).strict(),
  z7.object({ mode: z7.literal("range"), fromDate: z7.string().regex(/^\d{4}-\d{2}-\d{2}$/), toDate: z7.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).strict()
]);
var reportInput = z7.object({
  period: periodSchema,
  province: z7.string().trim().min(1).max(80).optional(),
  district: z7.string().trim().min(1).max(80).optional(),
  dongCode: z7.string().regex(/^\d{10}$/).optional(),
  majorCategory: z7.enum(storeCategoryValues).optional(),
  minorCategory: z7.string().trim().min(1).max(120).optional(),
  searchText: z7.string().trim().max(120).optional(),
  page: z7.number().int().min(1).max(50).default(1)
}).strict().superRefine((input, context) => {
  try {
    getSeoulChargeWindow(input.period);
  } catch (error) {
    context.addIssue({ code: "custom", path: ["period"], message: error instanceof Error ? error.message : "\uAE30\uAC04\uC744 \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
  }
  if (input.district && (!input.province || input.province === "\uC804\uAD6D" || !getAdminDistricts(input.province).includes(input.district))) {
    context.addIssue({ code: "custom", path: ["district"], message: "\uC2DC\xB7\uB3C4\uC5D0 \uC18D\uD55C \uC2DC\xB7\uAD70\xB7\uAD6C\uB97C \uC120\uD0DD\uD574 \uC8FC\uC138\uC694." });
  }
  if (input.province && input.province !== "\uC804\uAD6D" && !getAdminProvinces().includes(input.province)) {
    context.addIssue({ code: "custom", path: ["province"], message: "\uC815\uC2DD \uC2DC\xB7\uB3C4 \uAC12\uC744 \uC120\uD0DD\uD574 \uC8FC\uC138\uC694." });
  }
  if (input.dongCode) {
    const region = isAdminRegionCode(input.dongCode) ? findAdminRegionByCode(input.dongCode) : void 0;
    if (!region || input.province && input.province !== "\uC804\uAD6D" && region.province !== input.province || input.district && region.district !== input.district) {
      context.addIssue({ code: "custom", path: ["dongCode"], message: "\uC120\uD0DD\uD55C \uC74D\xB7\uBA74\xB7\uB3D9\uC774 \uC0C1\uC704 \uC9C0\uC5ED\uACFC \uC77C\uCE58\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." });
    }
  }
  if (input.minorCategory && !input.majorCategory) {
    context.addIssue({ code: "custom", path: ["minorCategory"], message: "\uC18C\uBD84\uB958\uB97C \uC870\uD68C\uD558\uB824\uBA74 \uB300\uBD84\uB958\uB97C \uBA3C\uC800 \uC120\uD0DD\uD574 \uC8FC\uC138\uC694." });
  }
  if (input.majorCategory && input.minorCategory && !STORE_CATEGORY_SUBCATEGORIES[input.majorCategory].includes(input.minorCategory)) {
    context.addIssue({ code: "custom", path: ["minorCategory"], message: "\uC120\uD0DD\uD55C \uB300\uBD84\uB958\uC5D0 \uC18D\uD558\uC9C0 \uC54A\uB294 \uC18C\uBD84\uB958\uC785\uB2C8\uB2E4." });
  }
});
var reportSourceLimit = 5e3;
var pageSize = 100;
function whereRegion(input) {
  const filters = [];
  if (input.province && input.province !== "\uC804\uAD6D") filters.push(eq11(stores.province, input.province));
  if (input.district) filters.push(eq11(stores.district, input.district));
  if (input.dongCode) filters.push(eq11(stores.dongCode, input.dongCode));
  return filters;
}
function maskReference(value) {
  if (!value) return "\u2014";
  return `\u2022\u2022\u2022\u2022${value.slice(-4)}`;
}
function providerLabel(value) {
  if (value === "portone") return "\uD3EC\uD2B8\uC6D0";
  if (value === "danal") return "\uB2E4\uB0A0";
  if (value === "bank") return "\uC740\uD589";
  return "\uD655\uC778 \uD544\uC694";
}
function paymentStatusLabel(row) {
  if (row.status === "succeeded" && row.providerTransactionId && row.confirmedAt) return "PG \uC2B9\uC778 \uD655\uC778";
  if (row.status === "succeeded") return "\uD655\uC815 \uADFC\uAC70 \uB204\uB77D";
  if (row.status === "pending") return "\uCC98\uB9AC \uB300\uAE30";
  return "\uC2E4\uD328";
}
function makeChargeReportRouter(scopeGuard) {
  const ensureScope = async (ctx) => {
    if (scopeGuard) await scopeGuard(ctx);
  };
  return router({
    report: adminProcedure.input(reportInput).query(async ({ ctx, input }) => {
      await ensureScope(ctx);
      const db = await requireDatabase();
      const window = getSeoulChargeWindow(input.period);
      const regions = whereRegion(input);
      const paymentTime = or2(
        and8(isNotNull5(businessPaymentTransactions.confirmedAt), gte4(businessPaymentTransactions.confirmedAt, window.start), lt2(businessPaymentTransactions.confirmedAt, window.end)),
        and8(isNull2(businessPaymentTransactions.confirmedAt), gte4(businessPaymentTransactions.createdAt, window.start), lt2(businessPaymentTransactions.createdAt, window.end))
      );
      const [paymentSourceRows, walletSourceRows] = await Promise.all([
        db.select({
          publicId: businessPaymentTransactions.publicId,
          orderId: businessPaymentTransactions.orderId,
          provider: businessPaymentTransactions.provider,
          providerTransactionId: businessPaymentTransactions.providerTransactionId,
          transactionType: businessPaymentTransactions.transactionType,
          amount: businessPaymentTransactions.amount,
          status: businessPaymentTransactions.status,
          confirmedAt: businessPaymentTransactions.confirmedAt,
          createdAt: businessPaymentTransactions.createdAt,
          businessName: businessAccounts.businessName,
          storeName: stores.name,
          category: stores.category,
          businessType: stores.businessType,
          province: stores.province,
          district: stores.district,
          dong: stores.dong
        }).from(businessPaymentTransactions).innerJoin(stores, eq11(businessPaymentTransactions.storeId, stores.id)).innerJoin(businessAccounts, eq11(businessPaymentTransactions.accountId, businessAccounts.id)).where(and8(eq11(businessPaymentTransactions.transactionType, "wallet_topup"), paymentTime, ...regions)).orderBy(desc5(sql`COALESCE(${businessPaymentTransactions.confirmedAt}, ${businessPaymentTransactions.createdAt})`)).limit(reportSourceLimit + 1),
        db.select({
          publicId: businessCouponWalletLedger.publicId,
          entryType: businessCouponWalletLedger.entryType,
          amount: businessCouponWalletLedger.amount,
          createdAt: businessCouponWalletLedger.createdAt,
          businessName: businessAccounts.businessName,
          storeName: stores.name,
          category: stores.category,
          businessType: stores.businessType,
          province: stores.province,
          district: stores.district,
          dong: stores.dong,
          couponPublicId: coupons.publicId,
          couponTitle: coupons.title
        }).from(businessCouponWalletLedger).innerJoin(stores, eq11(businessCouponWalletLedger.storeId, stores.id)).innerJoin(businessAccounts, eq11(businessCouponWalletLedger.accountId, businessAccounts.id)).innerJoin(coupons, eq11(businessCouponWalletLedger.couponId, coupons.id)).where(and8(gte4(businessCouponWalletLedger.createdAt, window.start), lt2(businessCouponWalletLedger.createdAt, window.end), ...regions)).orderBy(desc5(businessCouponWalletLedger.createdAt)).limit(reportSourceLimit + 1)
      ]);
      const sourceCapped = paymentSourceRows.length > reportSourceLimit || walletSourceRows.length > reportSourceLimit;
      const paymentRows = paymentSourceRows.slice(0, reportSourceLimit);
      const walletRows = walletSourceRows.slice(0, reportSourceLimit);
      const selection = { majorCategory: input.majorCategory, minorCategory: input.minorCategory };
      const matchesSearch3 = (row, eventLabel) => {
        const query = input.searchText?.toLocaleLowerCase("ko-KR");
        if (!query) return true;
        const category = canonicalChargeCategory(row);
        return [row.businessName, row.storeName, row.province, row.district, row.dong, category.majorCategory, category.minorCategory, eventLabel].some((value) => value.toLocaleLowerCase("ko-KR").includes(query));
      };
      const filteredPayments = paymentRows.filter((row) => matchesChargeCategory(row, selection) && matchesSearch3(row, "PG \uCDA9\uC804"));
      const filteredWalletRows = walletRows.filter((row) => matchesChargeCategory(row, selection) && matchesSearch3(row, row.entryType === "settlement" ? "\uC2E4\uC81C \uC0AC\uC6A9 \uCC28\uAC10" : row.entryType === "hold" ? "\uCFE0\uD3F0 \uBC1C\uD589 \uBCF4\uB958" : "\uBBF8\uC0AC\uC6A9 \uC608\uCE58\uAE08 \uBCF5\uC6D0"));
      const summary = calculateChargeSummary(filteredPayments, filteredWalletRows, sourceCapped);
      const rows = [
        ...filteredPayments.map((row) => ({
          eventId: `pg:${row.publicId}`,
          occurredAt: row.confirmedAt ?? row.createdAt,
          eventType: "topup",
          eventLabel: "PG \uCDA9\uC804",
          businessName: row.businessName,
          storeName: row.storeName,
          majorCategory: canonicalChargeCategory(row).majorCategory,
          minorCategory: canonicalChargeCategory(row).minorCategory,
          province: row.province,
          district: row.district,
          dong: row.dong,
          amountKrw: row.amount,
          providerLabel: providerLabel(row.provider),
          statusLabel: paymentStatusLabel(row),
          referenceMasked: maskReference(row.orderId)
        })),
        ...filteredWalletRows.map((row) => ({
          eventId: `wallet:${row.publicId}`,
          occurredAt: row.createdAt,
          eventType: row.entryType,
          eventLabel: row.entryType === "settlement" ? "\uCFE0\uD3F0 \uC2E4\uC81C \uC0AC\uC6A9 \uCC28\uAC10" : row.entryType === "hold" ? "\uCFE0\uD3F0 \uBC1C\uD589 \uBCF4\uB958" : "\uBBF8\uC0AC\uC6A9 \uC608\uCE58\uAE08 \uBCF5\uC6D0",
          businessName: row.businessName,
          storeName: row.storeName,
          majorCategory: canonicalChargeCategory(row).majorCategory,
          minorCategory: canonicalChargeCategory(row).minorCategory,
          province: row.province,
          district: row.district,
          dong: row.dong,
          amountKrw: row.amount,
          providerLabel: "\uC11C\uBC84 \uC6D0\uC7A5",
          statusLabel: "\uC6D0\uC7A5 \uAE30\uB85D",
          referenceMasked: maskReference(row.couponPublicId)
        }))
      ].sort((left, right) => right.occurredAt.getTime() - left.occurredAt.getTime());
      const offset = (input.page - 1) * pageSize;
      return {
        period: { key: window.key, start: window.start, end: window.end, timezone: window.timezone },
        summary,
        rows: rows.slice(offset, offset + pageSize),
        rowCount: sourceCapped ? null : rows.length,
        page: input.page,
        pageSize,
        hasNext: rows.length > offset + pageSize || sourceCapped && input.page < 50,
        sourceCapped,
        asOf: /* @__PURE__ */ new Date(),
        semantics: {
          topup: "PG \uAC70\uB798 \uC0C1\uD0DC succeeded, providerTransactionId \uBC0F confirmedAt\uC774 \uBAA8\uB450 \uC788\uB294 \uCDA9\uC804\uB9CC \uD655\uC815 \uCDA9\uC804 \uD569\uACC4\uC5D0 \uD3EC\uD568\uD569\uB2C8\uB2E4.",
          usage: "\uCFE0\uD3F0 \uC9C0\uAC11 \uC6D0\uC7A5\uC758 settlement\uB9CC \uC2E4\uC81C \uC0AC\uC6A9 \uCC28\uAC10\uC561\uC5D0 \uD3EC\uD568\uD569\uB2C8\uB2E4. hold\uC640 release\uB294 \uC0AC\uC6A9 \uBE44\uC6A9\uC774 \uC544\uB2D9\uB2C8\uB2E4.",
          round: "\uD604\uC7AC \uC2A4\uD0A4\uB9C8\uC5D0 \uC6B4\uC601 \uD68C\uCC28 ID\uAC00 \uC5C6\uC5B4 \uD68C\uCC28\uBCC4 \uD544\uD130/\uD569\uACC4\uB294 \uC81C\uACF5\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4."
        }
      };
    })
  });
}
var adminChargeManagementRouter = makeChargeReportRouter();
var stagingAdminChargeManagementRouter = makeChargeReportRouter((ctx) => requireStagingAdminMonitoring(ctx));

// merchant/server/business/coupons.ts
import { and as and12, count as count3, desc as desc8, eq as eq15, gt as gt2, gte as gte5, inArray as inArray5, isNull as isNull4, lt as lt4, lte as lte2, or as or3, sql as sql3 } from "drizzle-orm";
import { TRPCError as TRPCError12 } from "@trpc/server";
import { z as z8 } from "zod";

// merchant/shared/const.ts
var ONE_YEAR_MS2 = 1e3 * 60 * 60 * 24 * 365;
var UNAUTHED_ERR_MSG2 = "Please login (10001)";
var NOT_ADMIN_ERR_MSG2 = "You do not have required permission (10002)";

// merchant/server/_core/trpc.ts
import { initTRPC as initTRPC2, TRPCError as TRPCError8 } from "@trpc/server";
import superjson2 from "superjson";
var t2 = initTRPC2.context().create({
  transformer: superjson2
});
var router2 = t2.router;
var publicProcedure2 = t2.procedure;
var requireUser2 = t2.middleware(async (opts) => {
  const { ctx, next } = opts;
  if (!ctx.user) {
    throw new TRPCError8({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG2 });
  }
  return next({
    ctx: {
      ...ctx,
      user: ctx.user
    }
  });
});
var protectedProcedure2 = t2.procedure.use(requireUser2);
var adminProcedure2 = t2.procedure.use(
  t2.middleware(async (opts) => {
    const { ctx, next } = opts;
    if (!ctx.user || ctx.user.role !== "admin") {
      throw new TRPCError8({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG2 });
    }
    return next({
      ctx: {
        ...ctx,
        user: ctx.user
      }
    });
  })
);

// server/_core/domain-events.ts
var listeners = /* @__PURE__ */ new Set();
function emitBusinessDomainEvent(event) {
  const complete = { ...event, at: event.at ?? (/* @__PURE__ */ new Date()).toISOString() };
  for (const listener of listeners) {
    try {
      listener(complete);
    } catch (error) {
      console.error("Business domain event listener failed", error);
    }
  }
  return complete;
}

// merchant/server/business/idempotency.ts
import { and as and9, eq as eq12 } from "drizzle-orm";
import { TRPCError as TRPCError9 } from "@trpc/server";
async function getIdempotentResource(db, actorUserId, scope, key, request) {
  const [record] = await db.select().from(idempotencyKeys).where(and9(
    eq12(idempotencyKeys.actorUserId, actorUserId),
    eq12(idempotencyKeys.scope, scope),
    eq12(idempotencyKeys.key, key)
  )).limit(1);
  if (!record) return null;
  if (record.requestHash !== hashRequestPayload(request)) {
    throw new TRPCError9({ code: "CONFLICT", message: "\uAC19\uC740 \uC694\uCCAD \uD0A4\uAC00 \uB2E4\uB978 \uB0B4\uC6A9\uC73C\uB85C \uC7AC\uC0AC\uC6A9\uB418\uC5C8\uC2B5\uB2C8\uB2E4." });
  }
  return { resourceType: record.resourceType, resourceId: record.resourceId };
}

// packages/region-picker/src/coupon-target.ts
var COUPON_TARGET_SCOPES = ["nationwide", "district", "dong", "none"];
var areaByKey = /* @__PURE__ */ new Map();
var areaByPath = /* @__PURE__ */ new Map();
var areaCodeByPath = /* @__PURE__ */ new Map();
function addArea(level, code, name, regionCode, province) {
  const path = level === "sido" ? `sido:${name}` : `sigungu:${province}:${name}`;
  const key = `${level}:${code}`;
  const pathArea = areaByPath.get(path);
  if (pathArea && pathArea.code !== code) {
    throw new Error(`\uC815\uBCF8 \uD589\uC815\uAD6C\uC5ED \uACBD\uB85C\uC5D0 \uC11C\uB85C \uB2E4\uB978 \uCF54\uB4DC\uAC00 \uC5F0\uACB0\uB418\uC5B4 \uC788\uC2B5\uB2C8\uB2E4: ${path}`);
  }
  const current = areaByKey.get(key);
  if (current && (current.name !== name || current.province !== province)) {
    throw new Error(`\uC815\uBCF8 \uD589\uC815\uAD6C\uC5ED \uCF54\uB4DC\uC5D0 \uC11C\uB85C \uB2E4\uB978 \uC774\uB984\uC774 \uC5F0\uACB0\uB418\uC5B4 \uC788\uC2B5\uB2C8\uB2E4: ${key}`);
  }
  const area = current ?? { level, code, name, ...province ? { province } : {}, dongCodes: [] };
  area.dongCodes.push(regionCode);
  areaByKey.set(key, area);
  areaByPath.set(path, area);
  areaCodeByPath.set(path, code);
}
for (const region of adminRegions) {
  const sidoCode = region.code.slice(0, 2);
  const sigunguCode = region.code.slice(0, 5);
  addArea("sido", sidoCode, region.province, region.code);
  addArea("sigungu", sigunguCode, region.district, region.code, region.province);
}
for (const area of areaByKey.values()) {
  area.dongCodes = Array.from(new Set(area.dongCodes));
}
function findCouponTargetArea(level, code) {
  const area = areaByKey.get(`${level}:${code}`);
  return area ? { ...area, dongCodes: [...area.dongCodes] } : void 0;
}
function findCouponTargetAreaCode(level, province, district) {
  if (level === "sido") return areaCodeByPath.get(`sido:${province}`);
  if (!district || !getAdminDistricts(province).includes(district)) return void 0;
  return areaCodeByPath.get(`sigungu:${province}:${district}`);
}
function createNationwideCouponTarget() {
  return { targetScope: "nationwide", targetAreaLevel: null, targetDistrictCode: null, targetDongCodes: [] };
}
function createNoneCouponTarget() {
  return { targetScope: "none", targetAreaLevel: null, targetDistrictCode: null, targetDongCodes: [] };
}
function isCouponStoreRadiusTarget(value, couponType) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const target = value;
  return (couponType === void 0 || couponType === "special") && target.targetMode === "store_radius" && target.targetScope === null && target.targetAreaLevel === null && target.targetDistrictCode === null && Array.isArray(target.targetDongCodes) && target.targetDongCodes.length === 0 && target.radiusKm === 5;
}
function createDistrictCouponTarget(level, code) {
  if (!findCouponTargetArea(level, code)) throw new TypeError("\uC815\uBCF8 \uD589\uC815\uAD6C\uC5ED\uC758 \uC2DC\xB7\uB3C4 \uB610\uB294 \uC2DC\xB7\uAD70\xB7\uAD6C \uCF54\uB4DC\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4.");
  return { targetScope: "district", targetAreaLevel: level, targetDistrictCode: code, targetDongCodes: [] };
}
function createDongCouponTarget(codes) {
  if (!Array.isArray(codes) || codes.length === 0 || codes.some((code) => typeof code !== "string" || !isAdminRegionCode(code))) {
    throw new TypeError("\uB3D9 \uD0C0\uAE43\uC740 \uC815\uBCF8 \uD589\uC815\uB3D9 10\uC790\uB9AC \uBB38\uC790\uC5F4 \uCF54\uB4DC\uAC00 \uD55C \uACF3 \uC774\uC0C1 \uD544\uC694\uD569\uB2C8\uB2E4.");
  }
  if (new Set(codes).size !== codes.length) throw new TypeError("\uB3D9 \uD0C0\uAE43 \uD589\uC815\uB3D9 \uCF54\uB4DC\uB294 \uC911\uBCF5\uB420 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
  return { targetScope: "dong", targetAreaLevel: null, targetDistrictCode: null, targetDongCodes: [...codes] };
}
function isCouponRegionTarget(value, options = {}) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const target = value;
  if (!COUPON_TARGET_SCOPES.includes(target.targetScope)) return false;
  if (!Array.isArray(target.targetDongCodes) || target.targetDongCodes.some((code) => typeof code !== "string")) return false;
  if (target.targetScope === "none" && !options.allowNone) return false;
  if (target.targetScope === "nationwide" || target.targetScope === "none") {
    return target.targetAreaLevel === null && target.targetDistrictCode === null && target.targetDongCodes.length === 0;
  }
  if (target.targetScope === "district") {
    return (target.targetAreaLevel === "sido" || target.targetAreaLevel === "sigungu") && typeof target.targetDistrictCode === "string" && Boolean(findCouponTargetArea(target.targetAreaLevel, target.targetDistrictCode)) && target.targetDongCodes.length === 0;
  }
  return target.targetAreaLevel === null && target.targetDistrictCode === null && target.targetDongCodes.length > 0 && target.targetDongCodes.every(isAdminRegionCode) && new Set(target.targetDongCodes).size === target.targetDongCodes.length;
}
function normalizeCouponRegionTarget(value, options = {}) {
  if (!isCouponRegionTarget(value, options)) throw new TypeError("\uCFE0\uD3F0 \uB300\uC0C1 \uC9C0\uC5ED \uC2A4\uCF54\uD504\uC640 \uCF54\uB4DC \uC870\uD569\uC774 \uC720\uD6A8\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
  return {
    targetScope: value.targetScope,
    targetAreaLevel: value.targetAreaLevel,
    targetDistrictCode: value.targetDistrictCode,
    targetDongCodes: [...value.targetDongCodes]
  };
}
function couponRegionTargetMatches(targetValue, selectedDongCode) {
  if (!isCouponRegionTarget(targetValue, { allowNone: true })) return false;
  const target = targetValue;
  const hasLocation = typeof selectedDongCode === "string" && isAdminRegionCode(selectedDongCode);
  if (!hasLocation) return target.targetScope === "nationwide" || target.targetScope === "none";
  if (target.targetScope === "nationwide") return true;
  if (target.targetScope === "none") return false;
  if (target.targetScope === "dong") return target.targetDongCodes.includes(selectedDongCode);
  const area = findCouponTargetArea(target.targetAreaLevel, target.targetDistrictCode);
  return Boolean(area?.dongCodes.includes(selectedDongCode));
}
function couponRegionTargetFromLegacyCodes(values, options = {}) {
  if (!Array.isArray(values)) throw new TypeError("\uAE30\uC874 \uB300\uC0C1 \uC9C0\uC5ED \uBAA9\uB85D\uC774 \uBC30\uC5F4\uC774\uC5B4\uC57C \uD569\uB2C8\uB2E4.");
  if (values.some((value) => typeof value !== "string")) throw new TypeError("\uB300\uC0C1 \uC9C0\uC5ED \uCF54\uB4DC\uB294 \uBB38\uC790\uC5F4\uC774\uC5B4\uC57C \uD569\uB2C8\uB2E4.");
  const codes = Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));
  if (codes.length === 0) {
    if (options.emptyScope === "nationwide") return createNationwideCouponTarget();
    if (options.emptyScope === "none" && options.allowNone) return createNoneCouponTarget();
    throw new TypeError("\uBE48 \uC9C0\uC5ED \uCF54\uB4DC \uBAA9\uB85D\uC740 \uC804\uAD6D \uD0C0\uAE43\uC774\uB098 none \uD0C0\uAE43\uC73C\uB85C \uCD94\uC815\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
  }
  if (codes.includes(NATIONWIDE_REGION_TARGET_CODE)) {
    if (codes.length !== 1) throw new TypeError("\uC804\uAD6D \uD0C0\uAE43\uC740 \uB2E4\uB978 \uC9C0\uC5ED \uCF54\uB4DC\uC640 \uD568\uAED8 \uC9C0\uC815\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    return createNationwideCouponTarget();
  }
  const provinceCodes = codes.filter((code) => code.startsWith("__province__:"));
  if (provinceCodes.length) {
    if (codes.length !== 1 || provinceCodes.length !== 1) throw new TypeError("\uC2DC\xB7\uB3C4 \uC804\uCCB4 \uD0C0\uAE43\uC740 \uB2E4\uB978 \uC9C0\uC5ED \uCF54\uB4DC\uC640 \uD568\uAED8 \uC9C0\uC815\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    const match = /^__province__:(.+)$/.exec(provinceCodes[0]);
    if (!match) throw new TypeError("\uAE30\uC874 \uC2DC\xB7\uB3C4 \uC804\uCCB4 \uD0C0\uAE43 \uD615\uC2DD\uC774 \uC720\uD6A8\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
    const code = findCouponTargetAreaCode("sido", match[1]);
    if (!code) throw new TypeError("\uAE30\uC874 \uC2DC\xB7\uB3C4 \uC804\uCCB4 \uD0C0\uAE43\uC744 \uC815\uBCF8 \uCF54\uB4DC\uB85C \uBCC0\uD658\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    return createDistrictCouponTarget("sido", code);
  }
  const districtCodes = codes.filter((code) => code.startsWith("__district__:"));
  if (districtCodes.length) {
    if (codes.length !== 1 || districtCodes.length !== 1) throw new TypeError("\uAD6C \uC804\uCCB4 \uD0C0\uAE43\uC740 \uB3D9 \uCF54\uB4DC\uC640 \uD568\uAED8 \uC9C0\uC815\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    const match = /^__district__:([^:]+):([^:]+)$/.exec(districtCodes[0]);
    if (!match) throw new TypeError("\uAE30\uC874 \uAD6C \uC804\uCCB4 \uD0C0\uAE43 \uD615\uC2DD\uC774 \uC720\uD6A8\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
    const code = findCouponTargetAreaCode("sigungu", match[1], match[2]);
    if (!code) throw new TypeError("\uAE30\uC874 \uAD6C \uC804\uCCB4 \uD0C0\uAE43\uC744 \uC815\uBCF8 \uCF54\uB4DC\uB85C \uBCC0\uD658\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    return createDistrictCouponTarget("sigungu", code);
  }
  if (codes.every(isAdminRegionCode)) return createDongCouponTarget(codes);
  throw new TypeError("\uB300\uC0C1 \uC9C0\uC5ED \uBAA9\uB85D\uC5D0 \uC815\uBCF8 10\uC790\uB9AC \uD589\uC815\uB3D9 \uCF54\uB4DC\uAC00 \uC544\uB2CC \uAC12\uC774 \uD3EC\uD568\uB418\uC5B4 \uC788\uC2B5\uB2C8\uB2E4.");
}
function couponRegionTargetToLegacyCodes(targetValue) {
  const target = normalizeCouponRegionTarget(targetValue, { allowNone: true });
  if (target.targetScope === "nationwide") return [NATIONWIDE_REGION_TARGET_CODE];
  if (target.targetScope === "none") return [];
  if (target.targetScope === "dong") return [...target.targetDongCodes];
  const area = findCouponTargetArea(target.targetAreaLevel, target.targetDistrictCode);
  if (!area) throw new TypeError("\uC815\uBCF8 \uD589\uC815\uAD6C\uC5ED \uD0C0\uAE43\uC744 \uBCC0\uD658\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
  if (area.level === "sido") return [provinceRegionTargetCode(area.name)];
  return [districtRegionTargetCode(area.province, area.name)];
}

// merchant/server/business/coupon-target.ts
function equalTargets(left, right) {
  return left.targetScope === right.targetScope && left.targetAreaLevel === right.targetAreaLevel && left.targetDistrictCode === right.targetDistrictCode && left.targetDongCodes.length === right.targetDongCodes.length && left.targetDongCodes.every((code, index6) => code === right.targetDongCodes[index6]);
}
function resolveBusinessCouponTarget(explicitValue, legacyCodes, couponType, storeDongCode) {
  if (!explicitValue || typeof explicitValue !== "object" || Array.isArray(explicitValue)) {
    throw new TypeError("\uC2E0\uADDC \uCFE0\uD3F0\uC5D0\uB294 targetMode\uC640 \uBA85\uC2DC\uC801 \uD0C0\uAE43 \uD544\uB4DC\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4.");
  }
  const explicit = explicitValue;
  if (explicit.targetMode !== "region") throw new TypeError("\uC2E0\uADDC \uCFE0\uD3F0\uC740 \uD589\uC815\uAD6C\uC5ED \uD0C0\uAE43\uB9CC \uC0AC\uC6A9\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.");
  if (!isCouponRegionTarget(explicit)) throw new TypeError("\uCFE0\uD3F0 \uB300\uC0C1 \uC9C0\uC5ED \uC2A4\uCF54\uD504\uAC00 \uC720\uD6A8\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
  const normalized = normalizeCouponRegionTarget(explicit);
  if (!Array.isArray(legacyCodes) || legacyCodes.length === 0) throw new TypeError("\uC9C0\uC5ED \uD0C0\uAE43\uACFC \uD638\uD658 \uCF54\uB4DC\uAC00 \uBAA8\uB450 \uD544\uC694\uD569\uB2C8\uB2E4.");
  const legacy = couponRegionTargetFromLegacyCodes(legacyCodes);
  if (!equalTargets(normalized, legacy)) throw new TypeError("\uBA85\uC2DC\uC801 \uC9C0\uC5ED \uD0C0\uAE43\uACFC \uD638\uD658 \uCF54\uB4DC\uAC00 \uC77C\uCE58\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
  if (couponType === "special" && (typeof storeDongCode !== "string" || !isAdminRegionCode(storeDongCode) || normalized.targetScope !== "dong" || normalized.targetDongCodes.length !== 1 || normalized.targetDongCodes[0] !== storeDongCode)) {
    throw new TypeError("\uB2F9\uC77C \uD2B9\uAC00\uB294 \uB9E4\uC7A5\uC5D0 \uB4F1\uB85D\uB41C \uC815\uBCF8 \uD589\uC815\uB3D9\uC73C\uB85C\uB9CC \uB178\uCD9C\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.");
  }
  return { ...normalized, targetMode: "region" };
}
function parseStoredCouponTarget(value) {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}
function decodeStoredBusinessCouponTarget(value, storeDongCode) {
  value = parseStoredCouponTarget(value);
  if (isCouponStoreRadiusTarget(value, "special")) {
    if (typeof storeDongCode === "string" && isAdminRegionCode(storeDongCode)) {
      return { ...createDongCouponTarget([storeDongCode]), targetMode: "region" };
    }
    return { ...createNoneCouponTarget(), targetMode: "region" };
  }
  if (isCouponRegionTarget(value, { allowNone: true })) {
    return { ...normalizeCouponRegionTarget(value, { allowNone: true }), targetMode: "region" };
  }
  try {
    return { ...couponRegionTargetFromLegacyCodes(value, { emptyScope: "none", allowNone: true }), targetMode: "region" };
  } catch {
    return { ...createNoneCouponTarget(), targetMode: "region" };
  }
}
function businessCouponTargetLegacyCodes(value, storeDongCode) {
  return couponRegionTargetToLegacyCodes(decodeStoredBusinessCouponTarget(value, storeDongCode));
}
function businessCouponTargetMatchesClaim(value, selectedDongCode, _couponType, storeDongCode) {
  const target = decodeStoredBusinessCouponTarget(value, storeDongCode);
  if (target.targetScope === "none") return false;
  return couponRegionTargetMatches(target, selectedDongCode);
}

// merchant/server/business/coupon-pin-activation-policy.ts
import { TRPCError as TRPCError10 } from "@trpc/server";
function assertStorePinReadyForCouponStatus(status, isSet, isCurrentFormat) {
  if (status !== "active" || isSet && isCurrentFormat) return;
  throw new TRPCError10({
    code: "PRECONDITION_FAILED",
    message: isSet ? STORE_PIN_RESET_REQUIRED_MESSAGE : STORE_PIN_REQUIRED_MESSAGE
  });
}

// merchant/server/business/consumerEligibility.ts
import { TRPCError as TRPCError11 } from "@trpc/server";
function assertConsumerCouponClaimEligibility(profile, isMemberOfCouponBusiness, isAuthorizedStagingTestIdentity = false) {
  const providerVerified = profile.identitySource === "provider" && Boolean(profile.phoneCiphertext && profile.phoneVerifiedAt);
  const authorizedStagingTest = profile.identitySource === "staging_test" && isAuthorizedStagingTestIdentity;
  if (!providerVerified && !authorizedStagingTest) {
    throw new TRPCError11({
      code: "PRECONDITION_FAILED",
      message: "\uD734\uB300\uD3F0 \uBCF8\uC778\uC778\uC99D\uC774 \uC644\uB8CC\uB41C \uC18C\uBE44\uC790 \uACC4\uC815\uB9CC \uCFE0\uD3F0\uC744 \uBC1B\uC744 \uC218 \uC788\uC2B5\uB2C8\uB2E4. \uD604\uC7AC \uC778\uC99D \uC5F0\uB3D9\uC740 \uC900\uBE44 \uC911\uC785\uB2C8\uB2E4."
    });
  }
  if (isMemberOfCouponBusiness) {
    throw new TRPCError11({
      code: "FORBIDDEN",
      message: "\uBCF8\uC778\uC774 \uC18C\uC18D\uB41C \uC0AC\uC5C5\uC790 \uACC4\uC815\uC758 \uCFE0\uD3F0\uC740 \uC18C\uBE44\uC790 \uACC4\uC815\uC73C\uB85C \uBC1B\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4."
    });
  }
}

// merchant/server/business/pin-attempt-policy.ts
var PIN_ATTEMPT_WINDOW_MS = 15 * 60 * 1e3;
var MAX_PIN_FAILURES_PER_ACTOR = 5;
var MAX_PIN_FAILURES_PER_STORE = 20;
function isPinAttemptLimitReached(counts) {
  return counts.actorFailureCount >= MAX_PIN_FAILURES_PER_ACTOR || counts.storeFailureCount >= MAX_PIN_FAILURES_PER_STORE;
}

// merchant/server/business/coupon-scope.ts
function couponBelongsToScope(coupon, scope) {
  return Boolean(coupon && coupon.accountId === scope.accountId && coupon.storeId === scope.storeId);
}
function claimBelongsToCouponScope(claim, coupon, scope) {
  return Boolean(
    claim && coupon && claim.storeId === scope.storeId && claim.couponId === coupon.id && couponBelongsToScope(coupon, scope)
  );
}
function redemptionBelongsToScope(snapshot, scope) {
  return Boolean(
    snapshot && snapshot.store.storeId === scope.storeId && snapshot.store.accountId === scope.accountId && snapshot.businessAccountId === scope.accountId && claimBelongsToCouponScope(snapshot.claim, snapshot.coupon, scope)
  );
}
async function runScopedPinWorkflow(actions, request) {
  if (!await actions.lockStoreForAuthenticatedAccount(request.scope)) return { kind: "not_found" };
  const snapshot = await actions.loadScope(request.claimPublicId);
  if (!redemptionBelongsToScope(snapshot, request.scope)) return { kind: "not_found" };
  if (!snapshot) return { kind: "not_found" };
  const replay = await actions.findReplay(snapshot, request.actorUserId, request.idempotencyKey);
  if (replay !== null) return { kind: "replayed", value: replay };
  const now = request.now();
  await actions.assertRedeemable(snapshot, now);
  const windowStartedAt = new Date(now.getTime() - PIN_ATTEMPT_WINDOW_MS);
  const counts = await actions.readRecentFailures(request.scope, request.actorUserId, windowStartedAt);
  if (isPinAttemptLimitReached(counts)) return { kind: "rate_limited" };
  const succeeded = await actions.verifyPin(request.scope.storeId, request.pin);
  await actions.recordAttempt(request.scope, request.actorUserId, succeeded, now);
  if (!succeeded) return { kind: "invalid_pin" };
  return {
    kind: "redeemed",
    value: await actions.redeem(snapshot, request.actorUserId, request.idempotencyKey)
  };
}

// shared/coupon-inventory.ts
function couponDistributionCapacity(quantity, distributionMultiplier, freeDistributionMode) {
  if (!Number.isSafeInteger(quantity) || quantity < 0) return 0;
  if (freeDistributionMode === "subscription") return quantity;
  if (!Number.isSafeInteger(distributionMultiplier) || distributionMultiplier < 0) return 0;
  const capacity = quantity * distributionMultiplier;
  return Number.isSafeInteger(capacity) ? capacity : 0;
}
function couponRemainingIssueCapacity(quantity, distributionMultiplier, issuedCount, freeDistributionMode) {
  if (!Number.isSafeInteger(issuedCount) || issuedCount < 0) return 0;
  return Math.max(0, couponDistributionCapacity(quantity, distributionMultiplier, freeDistributionMode) - issuedCount);
}
function hasCouponIssueCapacity(state) {
  return Number.isSafeInteger(state.issuedCount) && state.issuedCount >= 0 && Number.isSafeInteger(state.remaining) && state.remaining > 0 && state.issuedCount < couponDistributionCapacity(state.quantity, state.distributionMultiplier, state.freeDistributionMode);
}

// shared/free-distribution-policy.ts
var MONTHLY_SUBSCRIPTION_FREE_COUPON_LIMIT = 50;
var SUBSCRIPTION_FREE_COUPON_BENEFIT_LIMIT_KRW = 5e3;
var HQ_REVIEW_MINIMUM_BENEFIT_KRW = 5e3;
function calculateFreeCouponBenefitKrw(mode, discountValue, originalPrice) {
  if (!Number.isFinite(discountValue) || !Number.isFinite(originalPrice) || discountValue < 0 || originalPrice < 0) return null;
  if (mode === "service") return originalPrice;
  if (mode === "amount") return discountValue;
  if (mode === "rate" && discountValue <= 100) return Math.round(originalPrice * discountValue / 100);
  return null;
}

// shared/coupon-moderation-policy.ts
function isAdultCouponReviewCategory(storeCategory) {
  return normalizeStoreCategory(storeCategory) === "\uC8FC\uB958/\uC720\uD765";
}
function requiresAdultOnlyCouponReview(isAdultStoreCategory) {
  return isAdultStoreCategory === true;
}
function requiresHeadquartersCouponReview(couponType, freeDistributionMode) {
  const mode = freeDistributionMode ?? (couponType === "hq_free" ? "hq" : null);
  return mode === "hq" || mode === "hq_review";
}

// shared/content-policy.ts
var DEFAULT_BLOCKED_TERMS = [
  "\uC528\uBC1C",
  "\uC2DC\uBC1C",
  "\u3145\u3142",
  "\uBCD1\uC2E0",
  "\u3142\u3145",
  "\uAC1C\uC0C8\uB07C",
  "\uC886",
  "\uC883",
  "\uC887",
  "\uC9C0\uB784",
  "\uC5FC\uBCD1",
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "bastard",
  "cunt"
];
function normalizeModerationText(value) {
  return value.normalize("NFKC").toLocaleLowerCase("ko-KR").normalize("NFKD").replace(/[\p{P}\p{Z}\p{C}\p{S}]/gu, "");
}
var normalizedBlockedTerms = DEFAULT_BLOCKED_TERMS.map(normalizeModerationText).filter(Boolean);
function containsBlockedTerm(value) {
  const normalized = normalizeModerationText(value);
  if (!normalized) return false;
  return normalizedBlockedTerms.some((term) => normalized.includes(term));
}
function isAllowedUserContent(value) {
  return !containsBlockedTerm(value);
}
var CONTENT_POLICY_ERROR_MESSAGE = "\uAE08\uC9C0\uC5B4\uAC00 \uD3EC\uD568\uB418\uC5B4 \uC788\uC5B4 \uB4F1\uB85D\uD558\uAC70\uB098 \uC804\uC1A1\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.";

// shared/coupon-lifecycle.ts
var COUPON_UNIT_CHARGE_KRW = 1e3;
var ADULT_REVIEW_WINDOW_MS = 48 * 60 * 60 * 1e3;
function couponIssueHoldKrw(input) {
  if (!Number.isSafeInteger(input.quantity) || input.quantity < 0) return 0;
  if (input.discountMode === "service" || input.couponType === "hq_free" || input.freeDistributionMode === "hq" || input.freeDistributionMode === "hq_review") return 0;
  const amount = input.quantity * COUPON_UNIT_CHARGE_KRW;
  return Number.isSafeInteger(amount) ? amount : 0;
}
function couponUnredeemedHoldKrw(held, settled, released) {
  if (![held, settled, released].every(Number.isSafeInteger) || held < 0 || settled < 0 || released < 0) return 0;
  return Math.max(0, held - settled - released);
}
function couponTerminalReleaseKrw(status, held, settled, released) {
  if (status !== "ended" && status !== "closed") return 0;
  return couponUnredeemedHoldKrw(held, settled, released);
}
function couponHoldShortfallKrw(input) {
  const counts = [input.quantity, input.redeemedCount, input.held, input.settled, input.released];
  if (!counts.every((value) => Number.isSafeInteger(value) && value >= 0) || input.redeemedCount > input.quantity || input.held < input.settled + input.released) {
    throw new RangeError("Invalid coupon wallet lifecycle state.");
  }
  const remainingBaseQuantity = input.quantity - input.redeemedCount;
  const required = couponIssueHoldKrw({
    quantity: remainingBaseQuantity,
    couponType: input.couponType,
    discountMode: input.discountMode,
    freeDistributionMode: input.freeDistributionMode
  });
  return Math.max(0, required - couponUnredeemedHoldKrw(input.held, input.settled, input.released));
}
function deriveAdultRestricted(category, minorRestricted) {
  return isStoreAdultRestricted(category, minorRestricted);
}
function adultReviewDeadline(liveAt) {
  return new Date(liveAt.getTime() + ADULT_REVIEW_WINDOW_MS);
}
function couponRedemptionCanProceed(input) {
  return Number.isSafeInteger(input.redeemedCount) && Number.isSafeInteger(input.quantity) && input.quantity > 0 && input.redeemedCount >= 0 && input.redeemedCount < input.quantity && input.status === "active" && !input.adminPausedAt;
}

// consumer/server/identity-verification.ts
import { and as and11, desc as desc7, eq as eq14 } from "drizzle-orm";
init_schema();

// consumer/server/db.ts
init_schema();
import { and as and10, count as count2, desc as desc6, eq as eq13, gt, inArray as inArray4, isNull as isNull3, lt as lt3, ne, sql as sql2 } from "drizzle-orm";
import { drizzle as drizzle3 } from "drizzle-orm/mysql2";

// consumer/server/_core/env.ts
var ENV3 = {
  appId: process.env.MANUS_PROJECT_ID ?? process.env.VITE_APP_ID ?? "",
  cookieSecret: process.env.MANUS_JWT_SECRET ?? process.env.JWT_SECRET ?? "",
  databaseUrl: process.env.DATABASE_URL ?? "",
  oAuthServerUrl: process.env.MANUS_OAUTH_API_URL ?? process.env.OAUTH_SERVER_URL ?? "",
  ownerOpenId: process.env.OWNER_OPEN_ID ?? "",
  isProduction: process.env.NODE_ENV === "production",
  forgeApiUrl: process.env.BUILT_IN_FORGE_API_URL ?? "",
  forgeApiKey: process.env.BUILT_IN_FORGE_API_KEY ?? ""
};

// consumer/server/db.ts
var _db3 = null;
async function getDb3() {
  if (!_db3 && process.env.DATABASE_URL) {
    try {
      _db3 = drizzle3(applyStagingDatabasePoolLimit(process.env.DATABASE_URL));
    } catch {
      console.warn("[Database] Failed to initialize database client.");
      _db3 = null;
    }
  }
  return _db3;
}

// consumer/server/identity-verification.ts
async function getProviderVerifiedPhoneIdentity(userOpenId) {
  const db = await getDb3();
  if (!db || !userOpenId) return void 0;
  const rows = await db.select({
    ageBand: consumerPhoneIdentities3.ageBand,
    identitySource: consumerPhoneIdentities3.identitySource,
    verifiedAt: consumerPhoneIdentities3.verifiedAt,
    couponMembershipExemptionUntil: consumerPhoneIdentities3.couponMembershipExemptionUntil
  }).from(consumerPhoneIdentities3).where(eq14(consumerPhoneIdentities3.userOpenId, userOpenId)).limit(1);
  return rows[0];
}
async function isVerifiedAdultPhoneUser(userOpenId, _requestHost) {
  return isProviderVerifiedAdultPhoneIdentity(await getProviderVerifiedPhoneIdentity(userOpenId));
}

// merchant/server/business/coupons.ts
var idempotencyKey = z8.string().trim().min(8).max(128);
var publicId = z8.string().uuid();
var couponInput = z8.object({
  storePublicId: publicId,
  idempotencyKey,
  title: z8.string().trim().min(1).max(160).refine(isAllowedUserContent, CONTENT_POLICY_ERROR_MESSAGE),
  description: z8.string().trim().max(4e3).default(""),
  couponType: z8.enum(["special", "discount", "trial", "hq_free", "meetup"]),
  freeDistributionMode: z8.enum(["hq", "subscription", "hq_review"]).optional(),
  discountMode: z8.enum(["rate", "amount", "service"]),
  discountValue: z8.number().int().min(0).max(1e7).default(0),
  originalPrice: z8.number().int().min(0).max(1e8).default(0),
  serviceGift: z8.string().trim().max(255).default(""),
  startsOn: z8.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endsOn: z8.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quantity: z8.number().int().min(1).max(1e6),
  distributionMultiplier: z8.number().int().min(3).max(5).default(3),
  targetRegions: z8.array(z8.string().trim().min(1).max(32)).max(100).optional(),
  targetRegionCodes: z8.array(z8.string().trim().min(1).max(32)).max(100).optional(),
  targetMode: z8.enum(["region"]),
  targetScope: z8.enum(["nationwide", "district", "dong", "none"]).nullable().optional(),
  targetAreaLevel: z8.enum(["sido", "sigungu"]).nullable().optional(),
  targetDistrictCode: z8.string().nullable().optional(),
  targetDongCodes: z8.array(z8.string()).optional(),
  targetGender: z8.enum(["all", "female", "male"]).default("all"),
  targetAges: z8.array(z8.string().trim().min(1).max(16)).max(20).default([]),
  minorRestricted: z8.boolean().default(false),
  isAdultOnly: z8.boolean().default(false),
  mediaAssetPublicIds: z8.array(publicId).max(20).default([])
}).strict();
var couponDraftUpdateInput = z8.object({
  storePublicId: publicId,
  couponPublicId: publicId,
  idempotencyKey: idempotencyKey.optional(),
  title: z8.string().trim().min(1).max(160).refine(isAllowedUserContent, CONTENT_POLICY_ERROR_MESSAGE),
  description: z8.string().trim().max(4e3).default(""),
  discountValue: z8.number().int().min(0).max(1e7),
  originalPrice: z8.number().int().min(0).max(1e8),
  serviceGift: z8.string().trim().max(255).default(""),
  startsOn: z8.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endsOn: z8.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quantity: z8.number().int().min(1).max(1e6),
  distributionMultiplier: z8.number().int().min(3).max(5).default(3),
  targetRegionCodes: z8.array(z8.string().trim().min(1).max(32)).max(100).optional(),
  targetGender: z8.enum(["all", "female", "male"]).default("all"),
  targetAges: z8.array(z8.string().trim().min(1).max(16)).max(20).default([])
}).strict();
var couponStatusInput = z8.object({
  storePublicId: publicId,
  couponPublicId: publicId,
  status: z8.enum(["active", "paused", "ended", "closed"])
}).strict();
var couponColumns = {
  publicId: coupons.publicId,
  storePublicId: stores.publicId,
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
  remaining: coupons.remaining,
  freeDistributionMode: coupons.freeDistributionMode,
  freeDistributionStatus: coupons.freeDistributionStatus,
  freeDistributionRejectionReason: coupons.freeDistributionRejectionReason,
  freeDistributionReviewedAt: coupons.freeDistributionReviewedAt,
  targetRegions: coupons.targetRegions,
  targetGender: coupons.targetGender,
  targetAges: coupons.targetAges,
  minorRestricted: coupons.minorRestricted,
  isAdultOnly: coupons.isAdultOnly,
  adultApprovalStatus: coupons.adultApprovalStatus,
  adultApprovalRejectionReason: coupons.adultApprovalRejectionReason,
  adultApprovalReviewedAt: coupons.adultApprovalReviewedAt,
  storeDongCode: stores.dongCode,
  mediaAssetPublicIds: coupons.mediaAssetPublicIds,
  status: coupons.status,
  createdAt: coupons.createdAt,
  updatedAt: coupons.updatedAt
};
function seoulDateParts(now = /* @__PURE__ */ new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return { year: values.year ?? "", month: values.month ?? "", day: values.day ?? "" };
}
function seoulDateKey(now = /* @__PURE__ */ new Date()) {
  const { year, month, day } = seoulDateParts(now);
  return `${year}-${month}-${day}`;
}
function seoulMonthKey(now = /* @__PURE__ */ new Date()) {
  const { year, month } = seoulDateParts(now);
  return `${year}-${month}`;
}
function seoulMonthBounds(now = /* @__PURE__ */ new Date()) {
  const { year, month } = seoulDateParts(now);
  const yearNumber = Number(year);
  const monthNumber = Number(month);
  return {
    start: new Date(Date.UTC(yearNumber, monthNumber - 1, 1) - 9 * 60 * 60 * 1e3),
    end: new Date(Date.UTC(yearNumber, monthNumber, 1) - 9 * 60 * 60 * 1e3)
  };
}
async function hasActiveStoreSubscription(db, storeId, now = /* @__PURE__ */ new Date()) {
  const today = /* @__PURE__ */ new Date(`${seoulDateKey(now)}T00:00:00.000Z`);
  const [subscription] = await db.select({ id: storeSubscriptions.id }).from(storeSubscriptions).where(and12(
    eq15(storeSubscriptions.storeId, storeId),
    eq15(storeSubscriptions.status, "active"),
    lte2(storeSubscriptions.currentPeriodStartedAt, now),
    gte5(storeSubscriptions.currentPeriodEndsOn, today)
  )).limit(1);
  return Boolean(subscription);
}
function projectCouponTarget(row) {
  const target = decodeStoredBusinessCouponTarget(row.targetRegions, row.storeDongCode);
  return { ...row, ...target, targetRegionCodes: businessCouponTargetLegacyCodes(row.targetRegions, row.storeDongCode) };
}
var couponsRouter = router2({
  list: protectedProcedure2.input(z8.object({ storePublicId: publicId }).optional()).query(async ({ ctx, input }) => {
    const db = await requireDatabase();
    if (input?.storePublicId) {
      const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "read");
      const rows2 = await db.select(couponColumns).from(coupons).innerJoin(stores, and12(
        eq15(coupons.storeId, stores.id),
        eq15(coupons.accountId, stores.accountId)
      )).where(and12(eq15(coupons.storeId, access.storeId), eq15(coupons.accountId, access.accountId)));
      return rows2.map(projectCouponTarget);
    }
    const accountMemberships = await db.select().from(businessAccountMembers).where(eq15(businessAccountMembers.userId, ctx.user.id));
    const wideIds = accountMemberships.filter((item) => item.role === "owner" || item.role === "admin").map((item) => item.accountId);
    const memberships = await db.select().from(storeMembers).where(eq15(storeMembers.userId, ctx.user.id));
    const storeIds = memberships.map((item) => item.storeId);
    const filters = [];
    if (wideIds.length) filters.push(inArray5(stores.accountId, wideIds));
    if (storeIds.length) filters.push(inArray5(stores.id, storeIds));
    if (filters.length === 0) return [];
    const condition = filters.length === 1 ? filters[0] : or3(...filters);
    if (!condition) return [];
    const rows = await db.select(couponColumns).from(coupons).innerJoin(stores, and12(
      eq15(coupons.storeId, stores.id),
      eq15(coupons.accountId, stores.accountId)
    )).where(inArray5(coupons.storeId, db.select({ id: stores.id }).from(stores).where(condition)));
    return rows.map(projectCouponTarget);
  }),
  create: protectedProcedure2.input(couponInput).mutation(async ({ ctx, input }) => {
    if (input.endsOn < input.startsOn) throw new TRPCError12({ code: "BAD_REQUEST", message: "\uCFE0\uD3F0 \uC885\uB8CC\uC77C\uC740 \uC2DC\uC791\uC77C\uBCF4\uB2E4 \uBE60\uB97C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
    if (input.couponType !== "hq_free" && input.freeDistributionMode !== void 0) {
      throw new TRPCError12({ code: "BAD_REQUEST", message: "\uBB34\uB8CC \uBC1C\uC1A1 \uBC29\uC2DD\uC740 \uBCF8\uC0AC/\uAD6C\uB3C5 \uBB34\uB8CC \uCFE0\uD3F0\uC5D0\uC11C\uB9CC \uC9C0\uC815\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4." });
    }
    const freeDistributionMode = input.couponType === "hq_free" ? input.freeDistributionMode ?? "hq" : null;
    if (input.couponType === "hq_free") {
      const benefitKrw = calculateFreeCouponBenefitKrw(input.discountMode, input.discountValue, input.originalPrice);
      if (freeDistributionMode === "hq") {
        if (input.discountMode !== "rate" || input.discountValue !== 100 || input.originalPrice < 1 || !input.serviceGift.trim()) {
          throw new TRPCError12({ code: "BAD_REQUEST", message: "\uBCF8\uC0AC \uBD80\uB2F4 \uBB34\uB8CC \uCFE0\uD3F0\uC740 \uC0C1\uD488\uBA85, \uC815\uC0C1\uAC00\uACA9, 100% \uD560\uC778\uC73C\uB85C \uB4F1\uB85D\uD574 \uC8FC\uC138\uC694." });
        }
      } else if (freeDistributionMode === "subscription") {
        if (benefitKrw === null || benefitKrw < 1 || benefitKrw > SUBSCRIPTION_FREE_COUPON_BENEFIT_LIMIT_KRW) {
          throw new TRPCError12({ code: "BAD_REQUEST", message: "\uC6D4 \uAD6C\uB3C5 \uBB34\uB8CC \uCFE0\uD3F0\uC758 \uC2E4\uC81C \uD61C\uD0DD \uAE08\uC561\uC740 5,000\uC6D0 \uC774\uD558\uC5EC\uC57C \uD569\uB2C8\uB2E4." });
        }
        if (input.discountMode === "service" && !input.serviceGift.trim()) {
          throw new TRPCError12({ code: "BAD_REQUEST", message: "\uC11C\uBE44\uC2A4 \uBB34\uB8CC \uCFE0\uD3F0\uC758 \uC0C1\uD488\uBA85\uC744 \uC785\uB825\uD574 \uC8FC\uC138\uC694." });
        }
      } else if (benefitKrw === null || benefitKrw <= HQ_REVIEW_MINIMUM_BENEFIT_KRW || !input.serviceGift.trim()) {
        throw new TRPCError12({ code: "BAD_REQUEST", message: "\uBCF8\uC0AC \uC2EC\uC0AC \uC694\uCCAD \uCFE0\uD3F0\uC740 \uC0C1\uD488\uBA85\uACFC 5,000\uC6D0\uC744 \uCD08\uACFC\uD558\uB294 \uD61C\uD0DD \uAE08\uC561\uC774 \uD544\uC694\uD569\uB2C8\uB2E4." });
      }
    }
    const access = await requireCouponStoreAccess(ctx.user.id, input.storePublicId, "write", ctx.user.role === "admin" && ctx.kmAdminBridgeVerified === true);
    const [storeRegion] = await access.db.select({ dongCode: stores.dongCode, category: stores.category }).from(stores).where(eq15(stores.id, access.storeId)).limit(1);
    if (!storeRegion || !isAdminRegionCode(storeRegion.dongCode)) throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uB9E4\uC7A5\uC5D0 \uB4F1\uB85D\uB41C \uC815\uBCF8 \uD589\uC815\uB3D9\uC744 \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
    const stagingMode = await getStagingModeForRequest(ctx.user.openId, ctx.req.headers.host);
    const adultRestricted = deriveAdultRestricted(storeRegion.category, input.minorRestricted);
    if (!isAdultCouponAllowedByStagingMode(stagingMode, adultRestricted)) {
      throw new TRPCError12({ code: "FORBIDDEN", message: "\uC77C\uBC18 \uCFE0\uD3F0 \uBAA8\uB4DC\uC5D0\uC11C\uB294 \uC131\uC778 \uB300\uC0C1 \uC5C5\uC885 \uCFE0\uD3F0\uC744 \uB9CC\uB4E4 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uC131\uC778 \uCFE0\uD3F0 \uBAA8\uB4DC\uB85C \uB2E4\uC2DC \uB4E4\uC5B4\uC640 \uC8FC\uC138\uC694." });
    }
    const explicitFields = [input.targetScope, input.targetAreaLevel, input.targetDistrictCode, input.targetDongCodes];
    const hasExplicitTarget = input.targetMode !== void 0 || explicitFields.some((value) => value !== void 0);
    if (hasExplicitTarget && explicitFields.some((value) => value === void 0)) throw new TRPCError12({ code: "BAD_REQUEST", message: "\uBA85\uC2DC\uC801 \uC9C0\uC5ED \uD0C0\uAE43 \uD544\uB4DC\uAC00 \uBAA8\uB450 \uD544\uC694\uD569\uB2C8\uB2E4." });
    const explicitTarget = hasExplicitTarget ? {
      targetMode: input.targetMode,
      targetScope: input.targetScope,
      targetAreaLevel: input.targetAreaLevel,
      targetDistrictCode: input.targetDistrictCode,
      targetDongCodes: input.targetDongCodes
    } : void 0;
    let target;
    try {
      target = input.couponType === "special" ? { ...createDongCouponTarget([storeRegion.dongCode]), targetMode: "region" } : resolveBusinessCouponTarget(explicitTarget, input.targetRegionCodes ?? input.targetRegions, input.couponType, storeRegion.dongCode);
    } catch {
      throw new TRPCError12({ code: "BAD_REQUEST", message: "\uCFE0\uD3F0 \uB300\uC0C1 \uC9C0\uC5ED \uC2A4\uCF54\uD504\uC640 \uD638\uD658 \uCF54\uB4DC\uAC00 \uC720\uD6A8\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." });
    }
    const storedTargetCodes = businessCouponTargetLegacyCodes(target);
    const storedTargetValue = target;
    const { storePublicId, idempotencyKey: key, ...payload } = input;
    const request = { storePublicId, ...payload, ...target, targetRegions: storedTargetValue, targetRegionCodes: storedTargetCodes };
    const replay = await getIdempotentResource(access.db, ctx.user.id, "coupon.create", key, request);
    if (replay) return { publicId: replay.resourceId, replayed: true };
    if (input.mediaAssetPublicIds.length) {
      const assets = await access.db.select({ publicId: storeAssets.publicId }).from(storeAssets).where(and12(
        eq15(storeAssets.accountId, access.accountId),
        eq15(storeAssets.storeId, access.storeId),
        inArray5(storeAssets.publicId, input.mediaAssetPublicIds),
        isNull4(storeAssets.deletedAt)
      ));
      if (assets.length !== new Set(input.mediaAssetPublicIds).size) throw new TRPCError12({ code: "FORBIDDEN", message: "\uD604\uC7AC \uB9E4\uC7A5\uC5D0\uC11C \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uB294 \uBBF8\uB514\uC5B4\uAC00 \uD3EC\uD568\uB418\uC5B4 \uC788\uC2B5\uB2C8\uB2E4." });
    }
    const couponPublicId = newPublicId();
    const hqReviewRequired = requiresHeadquartersCouponReview(input.couponType, freeDistributionMode);
    const result = await access.db.transaction(async (tx) => {
      const [lockedStore] = await tx.select({ id: stores.id, category: stores.category }).from(stores).where(and12(
        eq15(stores.id, access.storeId),
        eq15(stores.accountId, access.accountId)
      )).limit(1).for("update");
      if (!lockedStore) throw new TRPCError12({ code: "NOT_FOUND", message: "\uB9E4\uC7A5\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
      const lockedAdultRestricted = deriveAdultRestricted(lockedStore.category, input.minorRestricted);
      if (!isAdultCouponAllowedByStagingMode(stagingMode, lockedAdultRestricted)) {
        throw new TRPCError12({ code: "FORBIDDEN", message: "\uC77C\uBC18 \uCFE0\uD3F0 \uBAA8\uB4DC\uC5D0\uC11C\uB294 \uC131\uC778 \uB300\uC0C1 \uC5C5\uC885 \uCFE0\uD3F0\uC744 \uB9CC\uB4E4 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uC131\uC778 \uCFE0\uD3F0 \uBAA8\uB4DC\uB85C \uB2E4\uC2DC \uB4E4\uC5B4\uC640 \uC8FC\uC138\uC694." });
      }
      const lockedAdultReviewRequired = requiresAdultOnlyCouponReview(isAdultCouponReviewCategory(lockedStore.category));
      const [prior] = await tx.select().from(idempotencyKeys).where(and12(
        eq15(idempotencyKeys.actorUserId, ctx.user.id),
        eq15(idempotencyKeys.scope, "coupon.create"),
        eq15(idempotencyKeys.key, key)
      )).limit(1);
      if (prior) {
        if (prior.requestHash !== hashRequestPayload(request)) {
          throw new TRPCError12({ code: "CONFLICT", message: "\uAC19\uC740 \uC694\uCCAD \uD0A4\uAC00 \uB2E4\uB978 \uB0B4\uC6A9\uC73C\uB85C \uC7AC\uC0AC\uC6A9\uB418\uC5C8\uC2B5\uB2C8\uB2E4." });
        }
        return { publicId: prior.resourceId, replayed: true };
      }
      const now = /* @__PURE__ */ new Date();
      const today = /* @__PURE__ */ new Date(`${seoulDateKey(now)}T00:00:00.000Z`);
      const [activeSubscription] = await tx.select({ id: storeSubscriptions.id }).from(storeSubscriptions).where(and12(
        eq15(storeSubscriptions.storeId, access.storeId),
        eq15(storeSubscriptions.status, "active"),
        lte2(storeSubscriptions.currentPeriodStartedAt, now),
        gte5(storeSubscriptions.currentPeriodEndsOn, today)
      )).for("update").limit(1);
      if (!activeSubscription) {
        throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uCFE0\uD3F0\uC744 \uB9CC\uB4E4\uB824\uBA74 \uC815\uD68C\uC6D0 \uAC00\uC785\uC774 \uD544\uC694\uD569\uB2C8\uB2E4. \uC6D4 10,000\uC6D0 \uC815\uD68C\uC6D0 \uD61C\uD0DD\uC744 \uBA3C\uC800 \uD65C\uC131\uD654\uD574 \uC8FC\uC138\uC694." });
      }
      if (freeDistributionMode === "subscription") {
        const [subscription] = await tx.select({
          status: storeSubscriptions.status,
          currentPeriodStartedAt: storeSubscriptions.currentPeriodStartedAt,
          currentPeriodEndsOn: storeSubscriptions.currentPeriodEndsOn
        }).from(storeSubscriptions).where(eq15(storeSubscriptions.storeId, access.storeId)).limit(1).for("update");
        const today2 = /* @__PURE__ */ new Date(`${seoulDateKey(now)}T00:00:00.000Z`);
        if (!subscription || subscription.status !== "active" || !subscription.currentPeriodStartedAt || !subscription.currentPeriodEndsOn || subscription.currentPeriodStartedAt > now || subscription.currentPeriodEndsOn < today2) {
          throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uC6D4 \uAD6C\uB3C5 \uBB34\uB8CC \uCFE0\uD3F0\uC740 \uC0AC\uC5C5\uC790 \uC815\uAE30\uAD6C\uB3C5\uC774 \uC720\uD6A8\uD55C \uB9E4\uC7A5\uB9CC \uBC1C\uD589\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4." });
        }
        const { start, end } = seoulMonthBounds(now);
        const monthlyCoupons = await tx.select({ quantity: coupons.quantity }).from(coupons).where(and12(
          eq15(coupons.storeId, access.storeId),
          eq15(coupons.freeDistributionMode, "subscription"),
          gte5(coupons.createdAt, start),
          lt4(coupons.createdAt, end)
        ));
        const usedQuantity = monthlyCoupons.reduce((total, item) => total + Math.max(0, Math.trunc(item.quantity)), 0);
        const requestedQuantity = couponDistributionCapacity(input.quantity, input.distributionMultiplier, freeDistributionMode);
        if (requestedQuantity > MONTHLY_SUBSCRIPTION_FREE_COUPON_LIMIT - usedQuantity) {
          throw new TRPCError12({ code: "PRECONDITION_FAILED", message: `\uB2F9\uC6D4 \uBB34\uB8CC \uCFE0\uD3F0 \uD55C\uB3C4(\uCD1D 50\uAC74)\uB97C \uCD08\uACFC\uD588\uC2B5\uB2C8\uB2E4. \uB0A8\uC740 \uBC1C\uAE09 \uAC00\uB2A5 \uC218\uB7C9\uC740 ${Math.max(0, MONTHLY_SUBSCRIPTION_FREE_COUPON_LIMIT - usedQuantity)}\uAC74\uC785\uB2C8\uB2E4. \uC218\uB7C9\uC744 \uC870\uC815\uD574 \uC8FC\uC138\uC694.` });
        }
      }
      await tx.insert(coupons).values({
        publicId: couponPublicId,
        accountId: access.accountId,
        storeId: access.storeId,
        title: input.title,
        description: input.description,
        couponType: input.couponType,
        discountMode: input.discountMode,
        discountValue: input.discountValue,
        originalPrice: input.originalPrice,
        serviceGift: input.serviceGift,
        startsOn: /* @__PURE__ */ new Date(`${input.startsOn}T00:00:00.000Z`),
        endsOn: /* @__PURE__ */ new Date(`${input.endsOn}T00:00:00.000Z`),
        quantity: input.quantity,
        distributionMultiplier: input.distributionMultiplier,
        issuedCount: 0,
        remaining: couponRemainingIssueCapacity(input.quantity, input.distributionMultiplier, 0, freeDistributionMode),
        targetRegions: storedTargetValue,
        radiusKm: 0,
        freeDistributionMode,
        freeDistributionStatus: hqReviewRequired ? "pending_review" : "not_required",
        targetGender: input.targetGender,
        targetAges: input.targetAges,
        minorRestricted: input.minorRestricted,
        isAdultOnly: lockedAdultRestricted,
        adultApprovalStatus: lockedAdultReviewRequired ? "pending_approval" : "not_required",
        mediaAssetPublicIds: input.mediaAssetPublicIds,
        status: "draft",
        createdByUserId: ctx.user.id,
        updatedByUserId: ctx.user.id
      });
      await tx.insert(idempotencyKeys).values({ actorUserId: ctx.user.id, scope: "coupon.create", key, requestHash: hashRequestPayload(request), resourceType: "coupon", resourceId: couponPublicId });
      await writeAuditEvent(tx, ctx.user.id, access.accountId, access.storeId, "coupon.created", "coupon", couponPublicId, { status: "draft", adultRestricted: lockedAdultRestricted });
      return { publicId: couponPublicId, replayed: false };
    });
    if (!result.replayed) emitBusinessDomainEvent({ entity: "coupon", action: "created", couponPublicId: result.publicId, storePublicId: input.storePublicId });
    return result;
  }),
  updateDraft: protectedProcedure2.input(couponDraftUpdateInput).mutation(async ({ ctx, input }) => {
    if (input.endsOn < input.startsOn) throw new TRPCError12({ code: "BAD_REQUEST", message: "\uCFE0\uD3F0 \uC885\uB8CC\uC77C\uC740 \uC2DC\uC791\uC77C\uBCF4\uB2E4 \uBE60\uB97C \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
    const access = await requireCouponStoreAccess(ctx.user.id, input.storePublicId, "write", ctx.user.role === "admin" && ctx.kmAdminBridgeVerified === true);
    const { idempotencyKey: requestKey, ...request } = input;
    const result = await access.db.transaction(async (tx) => {
      const [store] = await tx.select({ id: stores.id, dongCode: stores.dongCode }).from(stores).where(and12(
        eq15(stores.id, access.storeId),
        eq15(stores.accountId, access.accountId)
      )).limit(1).for("update");
      if (!store || !isAdminRegionCode(store.dongCode)) throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uB9E4\uC7A5\uC5D0 \uB4F1\uB85D\uB41C \uC815\uBCF8 \uD589\uC815\uB3D9\uC744 \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
      if (requestKey) {
        const [prior] = await tx.select().from(idempotencyKeys).where(and12(
          eq15(idempotencyKeys.actorUserId, ctx.user.id),
          eq15(idempotencyKeys.scope, "coupon.updateDraft"),
          eq15(idempotencyKeys.key, requestKey)
        )).limit(1);
        if (prior) {
          if (prior.requestHash !== hashRequestPayload(request)) {
            throw new TRPCError12({ code: "CONFLICT", message: "\uAC19\uC740 \uC694\uCCAD \uD0A4\uAC00 \uB2E4\uB978 \uB0B4\uC6A9\uC73C\uB85C \uC7AC\uC0AC\uC6A9\uB418\uC5C8\uC2B5\uB2C8\uB2E4." });
          }
          return { publicId: prior.resourceId, replayed: true };
        }
      }
      const [coupon] = await tx.select().from(coupons).where(and12(
        eq15(coupons.publicId, input.couponPublicId),
        eq15(coupons.storeId, access.storeId),
        eq15(coupons.accountId, access.accountId)
      )).limit(1).for("update");
      if (!coupon) throw new TRPCError12({ code: "NOT_FOUND", message: "\uCFE0\uD3F0\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
      if (coupon.status !== "draft") throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uCD08\uC548 \uC0C1\uD0DC\uC758 \uCFE0\uD3F0\uB9CC \uC218\uC815\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4. \uBC1C\uD589\uB41C \uCFE0\uD3F0 \uC774\uB825\uC740 \uC0C8 \uCFE0\uD3F0\uC73C\uB85C \uAD00\uB9AC\uD574 \uC8FC\uC138\uC694." });
      if (coupon.issuedCount > 0 || coupon.redeemedCount > 0) throw new TRPCError12({ code: "CONFLICT", message: "\uC774\uBBF8 \uBC1C\uAE09 \uB610\uB294 \uC0AC\uC6A9\uB41C \uCFE0\uD3F0\uC740 \uC218\uC815\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
      if (coupon.freeDistributionStatus !== "not_required" || coupon.adultApprovalStatus !== "not_required") {
        throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uBCF8\uC0AC \uB610\uB294 \uC131\uC778 \uCFE0\uD3F0 \uC2EC\uC0AC\uAC00 \uC5F0\uACB0\uB41C \uCD08\uC548\uC740 \uC2EC\uC0AC \uC774\uB825 \uBCF4\uD638\uB97C \uC704\uD574 \uC218\uC815\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
      }
      const [existingClaim] = await tx.select({ id: couponClaims.id }).from(couponClaims).where(eq15(couponClaims.couponId, coupon.id)).limit(1);
      if (existingClaim) throw new TRPCError12({ code: "CONFLICT", message: "\uBC1C\uAE09 \uC774\uB825\uC774 \uC788\uB294 \uCFE0\uD3F0\uC740 \uC218\uC815\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
      if (coupon.discountMode === "rate" && input.discountValue > 100) throw new TRPCError12({ code: "BAD_REQUEST", message: "\uD560\uC778\uC728\uC740 100%\uB97C \uB118\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
      if (coupon.discountMode === "amount" && input.originalPrice > 0 && input.discountValue > input.originalPrice) {
        throw new TRPCError12({ code: "BAD_REQUEST", message: "\uD560\uC778 \uAE08\uC561\uC740 \uC815\uC0C1 \uAC00\uACA9\uBCF4\uB2E4 \uD074 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
      }
      if (coupon.discountMode === "service" && !input.serviceGift.trim()) throw new TRPCError12({ code: "BAD_REQUEST", message: "\uC11C\uBE44\uC2A4 \uD61C\uD0DD \uB0B4\uC6A9\uC744 \uC785\uB825\uD574 \uC8FC\uC138\uC694." });
      const targetCodes = input.targetRegionCodes?.length ? input.targetRegionCodes : [store.dongCode];
      let targetBase;
      try {
        targetBase = coupon.couponType === "special" ? createDongCouponTarget([store.dongCode]) : resolveBusinessCouponTarget(void 0, targetCodes, coupon.couponType, store.dongCode);
      } catch {
        throw new TRPCError12({ code: "BAD_REQUEST", message: "\uCFE0\uD3F0 \uB300\uC0C1 \uC9C0\uC5ED \uCF54\uB4DC\uAC00 \uC720\uD6A8\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." });
      }
      const target = { ...targetBase, targetMode: "region" };
      const [updated] = await tx.update(coupons).set({
        title: input.title,
        description: input.description,
        discountValue: input.discountValue,
        originalPrice: input.originalPrice,
        serviceGift: input.serviceGift,
        startsOn: /* @__PURE__ */ new Date(`${input.startsOn}T00:00:00.000Z`),
        endsOn: /* @__PURE__ */ new Date(`${input.endsOn}T00:00:00.000Z`),
        quantity: input.quantity,
        distributionMultiplier: input.distributionMultiplier,
        remaining: couponRemainingIssueCapacity(input.quantity, input.distributionMultiplier, coupon.issuedCount, coupon.freeDistributionMode),
        targetRegions: target,
        targetGender: input.targetGender,
        targetAges: input.targetAges.length ? input.targetAges : ["all"],
        updatedByUserId: ctx.user.id
      }).where(and12(
        eq15(coupons.id, coupon.id),
        eq15(coupons.status, "draft"),
        eq15(coupons.issuedCount, 0),
        eq15(coupons.redeemedCount, 0)
      ));
      if (updated.affectedRows !== 1) throw new TRPCError12({ code: "CONFLICT", message: "\uCFE0\uD3F0 \uC0C1\uD0DC\uAC00 \uBC14\uB00C\uC5C8\uC2B5\uB2C8\uB2E4. \uC0C8\uB85C\uACE0\uCE68 \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694." });
      await writeAuditEvent(tx, ctx.user.id, access.accountId, access.storeId, "coupon.updated", "coupon", coupon.publicId, { status: "draft" });
      if (requestKey) {
        await tx.insert(idempotencyKeys).values({
          actorUserId: ctx.user.id,
          scope: "coupon.updateDraft",
          key: requestKey,
          requestHash: hashRequestPayload(request),
          resourceType: "coupon",
          resourceId: coupon.publicId
        });
      }
      return { publicId: coupon.publicId, replayed: false };
    });
    if (!result.replayed) emitBusinessDomainEvent({ entity: "coupon", action: "updated", couponPublicId: result.publicId, storePublicId: input.storePublicId });
    return { ...result, updated: true };
  }),
  setStatus: protectedProcedure2.input(couponStatusInput).mutation(async ({ ctx, input }) => {
    const access = await requireCouponStoreAccess(ctx.user.id, input.storePublicId, "write", ctx.user.role === "admin" && ctx.kmAdminBridgeVerified === true);
    if (input.status === "active" && access.verificationStatus !== "verified") throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uC0AC\uC5C5\uC790 \uC778\uC99D\uC774 \uC644\uB8CC\uB41C \uB4A4 \uCFE0\uD3F0\uC744 \uBC1C\uD589\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4." });
    if (input.status === "active" && !await hasActiveStoreSubscription(access.db, access.storeId)) throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uC0AC\uC5C5\uC790 \uC815\uAE30\uAD6C\uB3C5\uC774 \uC720\uD6A8\uD558\uC9C0 \uC54A\uC544 \uC2E0\uADDC \uCFE0\uD3F0\uC744 \uB178\uCD9C\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
    const result = await access.db.transaction(async (tx) => {
      const [lockedStore] = await tx.select({ id: stores.id, category: stores.category }).from(stores).where(and12(
        eq15(stores.id, access.storeId),
        eq15(stores.accountId, access.accountId)
      )).limit(1).for("update");
      if (!lockedStore) throw new TRPCError12({ code: "NOT_FOUND", message: "\uB9E4\uC7A5\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
      const [coupon] = await tx.select().from(coupons).where(and12(
        eq15(coupons.publicId, input.couponPublicId),
        eq15(coupons.storeId, access.storeId),
        eq15(coupons.accountId, access.accountId)
      )).limit(1).for("update");
      if (!coupon) throw new TRPCError12({ code: "NOT_FOUND", message: "\uCFE0\uD3F0\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
      if (input.status === "active") {
        const [pin] = await tx.select({ pinHash: storePins.pinHash }).from(storePins).where(eq15(storePins.storeId, access.storeId)).limit(1);
        assertStorePinReadyForCouponStatus(input.status, Boolean(pin), Boolean(pin && isCurrentStorePinHash(pin.pinHash)));
      }
      const stagingMode = await getStagingModeForRequest(ctx.user.openId, ctx.req.headers.host);
      if (input.status === "active" && !isAdultCouponAllowedByStagingMode(stagingMode, coupon.isAdultOnly || deriveAdultRestricted(lockedStore.category, coupon.minorRestricted))) {
        throw new TRPCError12({ code: "FORBIDDEN", message: "\uC77C\uBC18 \uCFE0\uD3F0 \uBAA8\uB4DC\uC5D0\uC11C\uB294 \uC131\uC778 \uB300\uC0C1 \uCFE0\uD3F0\uC744 \uBC1C\uD589\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uC131\uC778 \uCFE0\uD3F0 \uBAA8\uB4DC\uB85C \uB2E4\uC2DC \uB4E4\uC5B4\uC640 \uC8FC\uC138\uC694." });
      }
      if (input.status === "active" && requiresHeadquartersCouponReview(coupon.couponType, coupon.freeDistributionMode) && coupon.freeDistributionStatus !== "approved") {
        throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uBCF8\uC0AC \uBD80\uB2F4 \uBB34\uB8CC \uBC1C\uD589\uC740 \uAD00\uB9AC\uC790 \uC2B9\uC778 \uD6C4 \uBC1C\uD589\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4." });
      }
      if (input.status === "active" && (coupon.adultApprovalStatus === "rejected" || coupon.freeDistributionStatus === "rejected")) {
        throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uBC18\uB824\uB41C \uCFE0\uD3F0\uC740 \uC218\uC815 \uD6C4 \uC0C8\uB85C \uB4F1\uB85D\uD574 \uC8FC\uC138\uC694." });
      }
      if (input.status === "active" && coupon.adminPausedAt) throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uAD00\uB9AC\uC790\uAC00 \uC911\uC9C0\uD55C \uCFE0\uD3F0\uC740 \uAD00\uB9AC\uC790 \uD574\uC81C \uD6C4 \uB2E4\uC2DC \uBC1C\uD589\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4." });
      if (input.status === "active" && coupon.couponType === "meetup") {
        const now2 = /* @__PURE__ */ new Date();
        const [membership] = await tx.select({ id: storeMemberships.id }).from(storeMemberships).where(and12(
          eq15(storeMemberships.storeId, access.storeId),
          eq15(storeMemberships.status, "active"),
          lte2(storeMemberships.startsAt, now2),
          or3(isNull4(storeMemberships.endsAt), gt2(storeMemberships.endsAt, now2))
        )).limit(1);
        if (!membership) throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uBAA8\uC784 \uC0C1\uC2DC \uB178\uCD9C\uC740 \uC6D4 \uC815\uD68C\uC6D0 \uAD6C\uB3C5\uC774 \uD65C\uC131\uD654\uB41C \uB9E4\uC7A5\uB9CC \uC774\uC6A9\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4." });
      }
      const allowed = {
        draft: ["active", "paused", "closed"],
        active: ["paused", "ended", "closed"],
        paused: ["active", "ended", "closed"],
        ended: [],
        closed: []
      };
      if (!(allowed[coupon.status] ?? []).includes(input.status)) throw new TRPCError12({ code: "CONFLICT", message: `\uD604\uC7AC \uC0C1\uD0DC\uC5D0\uC11C ${input.status} \uC0C1\uD0DC\uB85C \uBCC0\uACBD\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.` });
      const noNewIssueSlots = coupon.status !== "paused" && !hasCouponIssueCapacity(coupon);
      if (input.status === "active" && (coupon.endsOn.toISOString().slice(0, 10) < seoulDateKey() || noNewIssueSlots || coupon.redeemedCount >= coupon.quantity)) {
        throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uC885\uB8CC\uB410\uAC70\uB098 \uC2E0\uADDC \uBC1C\uAE09 \uC2AC\uB86F \uB610\uB294 PIN \uC0AC\uC6A9 \uD55C\uB3C4\uAC00 \uC18C\uC9C4\uB41C \uCFE0\uD3F0\uC740 \uD65C\uC131\uD654\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
      }
      const now = /* @__PURE__ */ new Date();
      let newHeldAmount = coupon.walletHeldAmount;
      let releasedAmount = 0;
      if (input.status === "active") {
        const holdAmount = couponHoldShortfallKrw({
          quantity: coupon.quantity,
          redeemedCount: coupon.redeemedCount,
          held: coupon.walletHeldAmount,
          settled: coupon.walletSettledAmount,
          released: coupon.walletReleasedAmount,
          couponType: coupon.couponType,
          discountMode: coupon.discountMode,
          freeDistributionMode: coupon.freeDistributionMode
        });
        if (holdAmount > 0) {
          const [wallet] = await tx.select().from(businessWalletBalances).where(eq15(businessWalletBalances.storeId, access.storeId)).limit(1).for("update");
          if (!wallet || wallet.accountId !== access.accountId || wallet.availableBalance < holdAmount) {
            throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uCFE0\uD3F0 \uBC1C\uD589\uC5D0 \uD544\uC694\uD55C \uC0AC\uC5C5\uC790 \uC9C0\uAC11 \uC794\uC561\uC774 \uBD80\uC871\uD569\uB2C8\uB2E4." });
          }
          const [walletUpdate] = await tx.update(businessWalletBalances).set({
            availableBalance: sql3`${businessWalletBalances.availableBalance} - ${holdAmount}`,
            lockedBalance: sql3`${businessWalletBalances.lockedBalance} + ${holdAmount}`
          }).where(and12(eq15(businessWalletBalances.id, wallet.id), gte5(businessWalletBalances.availableBalance, holdAmount)));
          if (walletUpdate.affectedRows !== 1) throw new TRPCError12({ code: "CONFLICT", message: "\uC0AC\uC5C5\uC790 \uC9C0\uAC11 \uC794\uC561\uC774 \uBC14\uB00C\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694." });
          await tx.insert(businessCouponWalletLedger).values({
            publicId: newPublicId(),
            accountId: access.accountId,
            storeId: access.storeId,
            couponId: coupon.id,
            actorUserId: ctx.user.id,
            entryType: "hold",
            amount: holdAmount,
            availableDelta: -holdAmount,
            lockedDelta: holdAmount,
            idempotencyKey: `coupon:${coupon.publicId}:hold:${coupon.walletHeldAmount + holdAmount}`
          });
          newHeldAmount += holdAmount;
        }
      }
      releasedAmount = couponTerminalReleaseKrw(input.status, coupon.walletHeldAmount, coupon.walletSettledAmount, coupon.walletReleasedAmount);
      if (releasedAmount > 0) {
        const [wallet] = await tx.select().from(businessWalletBalances).where(eq15(businessWalletBalances.storeId, access.storeId)).limit(1).for("update");
        if (!wallet || wallet.accountId !== access.accountId || wallet.lockedBalance < releasedAmount) {
          throw new TRPCError12({ code: "CONFLICT", message: "\uCFE0\uD3F0 \uC608\uCE58 \uC9C0\uAC11 \uC794\uC561\uC744 \uC548\uC804\uD558\uAC8C \uBC18\uD658\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
        }
        const [walletUpdate] = await tx.update(businessWalletBalances).set({
          availableBalance: sql3`${businessWalletBalances.availableBalance} + ${releasedAmount}`,
          lockedBalance: sql3`${businessWalletBalances.lockedBalance} - ${releasedAmount}`
        }).where(and12(eq15(businessWalletBalances.id, wallet.id), gte5(businessWalletBalances.lockedBalance, releasedAmount)));
        if (walletUpdate.affectedRows !== 1) throw new TRPCError12({ code: "CONFLICT", message: "\uCFE0\uD3F0 \uC608\uCE58 \uC9C0\uAC11 \uC794\uC561\uC774 \uBC14\uB00C\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694." });
        await tx.insert(businessCouponWalletLedger).values({
          publicId: newPublicId(),
          accountId: access.accountId,
          storeId: access.storeId,
          couponId: coupon.id,
          actorUserId: ctx.user.id,
          entryType: "release",
          amount: releasedAmount,
          availableDelta: releasedAmount,
          lockedDelta: -releasedAmount,
          idempotencyKey: `coupon:${coupon.publicId}:release`
        });
      }
      const [store] = await tx.select({ category: stores.category }).from(stores).where(and12(
        eq15(stores.id, access.storeId),
        eq15(stores.accountId, access.accountId)
      )).limit(1);
      const adultPending = requiresAdultOnlyCouponReview(isAdultCouponReviewCategory(store?.category)) && coupon.adultApprovalStatus === "pending_approval";
      const [updated] = await tx.update(coupons).set({
        status: input.status,
        updatedByUserId: ctx.user.id,
        walletHeldAmount: newHeldAmount,
        walletReleasedAmount: coupon.walletReleasedAmount + releasedAmount,
        ...input.status === "ended" || input.status === "closed" ? { remaining: 0 } : {},
        ...input.status === "active" ? { liveAt: coupon.liveAt ?? now, adultReviewDueAt: adultPending ? coupon.adultReviewDueAt ?? adultReviewDeadline(now) : coupon.adultReviewDueAt } : {}
      }).where(and12(eq15(coupons.id, coupon.id), eq15(coupons.status, coupon.status)));
      if (updated.affectedRows !== 1) throw new TRPCError12({ code: "CONFLICT", message: "\uCFE0\uD3F0 \uC0C1\uD0DC\uAC00 \uBC14\uB00C\uC5C8\uC2B5\uB2C8\uB2E4. \uC0C8\uB85C\uACE0\uCE68 \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694." });
      await writeAuditEvent(tx, ctx.user.id, access.accountId, access.storeId, "coupon.status_changed", "coupon", coupon.publicId, { from: coupon.status, to: input.status, heldAmount: newHeldAmount - coupon.walletHeldAmount, releasedAmount });
      return { ok: true, status: input.status };
    });
    emitBusinessDomainEvent({ entity: "coupon", action: input.status, couponPublicId: input.couponPublicId, storePublicId: input.storePublicId });
    return result;
  }),
  claim: protectedProcedure2.input(z8.object({
    couponPublicId: publicId,
    idempotencyKey,
    selectedDongCode: z8.string().trim().refine(isAdminRegionCode, "\uC120\uD0DD\uB41C \uB3D9\uB124\uB294 \uC815\uBCF8 10\uC790\uB9AC \uD589\uC815\uB3D9 \uCF54\uB4DC\uC5EC\uC57C \uD569\uB2C8\uB2E4.").optional()
  })).mutation(async ({ ctx, input }) => {
    const db = await requireDatabase();
    const [record] = await db.select({ coupon: coupons, store: stores, verificationStatus: businessAccounts.verificationStatus }).from(coupons).innerJoin(stores, and12(eq15(coupons.storeId, stores.id), eq15(coupons.accountId, stores.accountId))).innerJoin(businessAccounts, eq15(stores.accountId, businessAccounts.id)).where(eq15(coupons.publicId, input.couponPublicId)).limit(1);
    if (!record) throw new TRPCError12({ code: "NOT_FOUND", message: "\uCFE0\uD3F0\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
    const { coupon, store } = record;
    if (coupon.couponType === "trial") throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uCCB4\uD5D8\uB2E8 \uBCF4\uC0C1\uC740 \uBAA8\uC9D1 \uC2E0\uCCAD \uBC0F \uC0AC\uC5C5\uC790 \uC9C1\uC811 \uC120\uBC1C \uC808\uCC28\uC5D0\uC11C\uB9CC \uC9C0\uAE09\uB429\uB2C8\uB2E4." });
    if (!couponBelongsToScope(coupon, { accountId: store.accountId, storeId: store.id })) {
      throw new TRPCError12({ code: "NOT_FOUND", message: "\uCFE0\uD3F0\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
    }
    if (record.verificationStatus !== "verified") throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uC0AC\uC5C5\uC790 \uC778\uC99D\uC744 \uC644\uB8CC\uD55C \uB9E4\uC7A5\uC758 \uCFE0\uD3F0\uB9CC \uBC1B\uC744 \uC218 \uC788\uC2B5\uB2C8\uB2E4." });
    if (coupon.couponType === "meetup") {
      const now = /* @__PURE__ */ new Date();
      const [membership] = await db.select({ id: storeMemberships.id }).from(storeMemberships).where(and12(
        eq15(storeMemberships.storeId, store.id),
        eq15(storeMemberships.status, "active"),
        lte2(storeMemberships.startsAt, now),
        or3(isNull4(storeMemberships.endsAt), gt2(storeMemberships.endsAt, now))
      )).limit(1);
      if (!membership) throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uC6D4 \uC815\uD68C\uC6D0 \uAD6C\uB3C5\uC774 \uC720\uD6A8\uD558\uC9C0 \uC54A\uC544 \uBAA8\uC784 \uC0C1\uC2DC \uB178\uCD9C \uCFE0\uD3F0\uC744 \uBC1B\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
    }
    const [sameKey] = await db.select().from(couponClaims).where(and12(
      eq15(couponClaims.consumerUserId, ctx.user.id),
      eq15(couponClaims.idempotencyKey, input.idempotencyKey),
      eq15(couponClaims.storeId, store.id)
    )).limit(1);
    if (sameKey) {
      if (sameKey.couponId !== coupon.id) throw new TRPCError12({ code: "CONFLICT", message: "\uAC19\uC740 \uC694\uCCAD \uD0A4\uAC00 \uB2E4\uB978 \uCFE0\uD3F0\uC5D0 \uC0AC\uC6A9\uB418\uC5C8\uC2B5\uB2C8\uB2E4." });
      return { publicId: sameKey.publicId, status: sameKey.status, replayed: true };
    }
    if (!await hasActiveStoreSubscription(db, store.id)) {
      throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uC0AC\uC5C5\uC790 \uC815\uAE30\uAD6C\uB3C5\uC774 \uC885\uB8CC\uB418\uC5B4 \uC2E0\uADDC \uCFE0\uD3F0 \uB2E4\uC6B4\uB85C\uB4DC\uB97C \uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
    }
    if (requiresHeadquartersCouponReview(coupon.couponType, coupon.freeDistributionMode) && coupon.freeDistributionStatus !== "approved") {
      throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uBCF8\uC0AC \uBD80\uB2F4 \uBB34\uB8CC \uBC1C\uD589 \uCFE0\uD3F0\uC740 \uAD00\uB9AC\uC790 \uC2B9\uC778 \uD6C4 \uBC1B\uC744 \uC218 \uC788\uC2B5\uB2C8\uB2E4." });
    }
    if (coupon.status !== "active" || coupon.startsOn.toISOString().slice(0, 10) > seoulDateKey() || coupon.endsOn.toISOString().slice(0, 10) < seoulDateKey() || !hasCouponIssueCapacity(coupon)) {
      throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uD604\uC7AC \uBC1B\uC744 \uC218 \uC5C6\uB294 \uCFE0\uD3F0\uC785\uB2C8\uB2E4." });
    }
    const [profile] = await db.select({
      phoneCiphertext: consumerProfiles.phoneCiphertext,
      phoneVerifiedAt: consumerProfiles.phoneVerifiedAt,
      gender: consumerProfiles.gender,
      ageBand: consumerProfiles.ageBand
    }).from(consumerProfiles).where(eq15(consumerProfiles.userId, ctx.user.id)).limit(1);
    if (!profile) throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uCFE0\uD3F0\uC744 \uBC1B\uAE30 \uC804\uC5D0 \uD734\uB300\uD3F0 \uBCF8\uC778\uC778\uC99D\uACFC \uD504\uB85C\uD544 \uC124\uC815\uC744 \uC644\uB8CC\uD574 \uC8FC\uC138\uC694." });
    const adultRestricted = deriveAdultRestricted(store.category, coupon.minorRestricted) || coupon.isAdultOnly;
    if (adultRestricted && !await isVerifiedAdultPhoneUser(ctx.user.openId, ctx.req.headers.host)) {
      throw new TRPCError12({ code: "FORBIDDEN", message: "\uB2E4\uB0A0 \uC131\uC778 \uBCF8\uC778\uC778\uC99D\uC774 \uD655\uC778\uB41C \uB9CC 19\uC138 \uC774\uC0C1 \uACC4\uC815\uB9CC \uBC1B\uC744 \uC218 \uC788\uB294 \uCFE0\uD3F0\uC785\uB2C8\uB2E4." });
    }
    const [businessMembership] = await db.select({ id: businessAccountMembers.id }).from(businessAccountMembers).where(and12(
      eq15(businessAccountMembers.accountId, coupon.accountId),
      eq15(businessAccountMembers.userId, ctx.user.id)
    )).limit(1);
    const [phoneIdentity] = await db.select({ identitySource: consumerPhoneIdentities2.identitySource }).from(consumerPhoneIdentities2).where(eq15(consumerPhoneIdentities2.userOpenId, ctx.user.openId)).limit(1);
    const stagingMode = await getStagingModeForRequest(ctx.user.openId, ctx.req.headers.host);
    assertConsumerCouponClaimEligibility(
      { ...profile, identitySource: phoneIdentity?.identitySource ?? null },
      Boolean(businessMembership),
      Boolean(stagingMode)
    );
    if (coupon.targetGender !== "all" && profile.gender !== coupon.targetGender) throw new TRPCError12({ code: "FORBIDDEN", message: "\uC774 \uCFE0\uD3F0\uC740 \uC120\uD0DD\uD558\uC2E0 \uC131\uBCC4 \uC870\uAC74\uC5D0 \uD574\uB2F9\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." });
    const targetAges = coupon.targetAges ?? [];
    if (targetAges.length > 0 && !targetAges.includes("all") && !targetAges.includes(profile.ageBand)) throw new TRPCError12({ code: "FORBIDDEN", message: "\uC774 \uCFE0\uD3F0\uC740 \uC120\uD0DD\uD558\uC2E0 \uC5F0\uB839\uB300 \uC870\uAC74\uC5D0 \uD574\uB2F9\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." });
    const claimDongCode = input.selectedDongCode ?? null;
    if (!businessCouponTargetMatchesClaim(coupon.targetRegions, claimDongCode, coupon.couponType, store.dongCode)) {
      throw new TRPCError12({ code: "FORBIDDEN", message: "\uC774 \uCFE0\uD3F0\uC740 \uC120\uD0DD\uD558\uC2E0 \uC9C0\uC5ED \uB300\uC0C1\uC774 \uC544\uB2D9\uB2C8\uB2E4." });
    }
    const monthKey = seoulMonthKey();
    const [monthlyClaim] = await db.select().from(couponClaims).where(and12(
      eq15(couponClaims.couponId, coupon.id),
      eq15(couponClaims.storeId, store.id),
      eq15(couponClaims.consumerUserId, ctx.user.id),
      eq15(couponClaims.monthKey, monthKey)
    )).limit(1);
    if (monthlyClaim) throw new TRPCError12({ code: "CONFLICT", message: "\uAC19\uC740 \uB9E4\uC7A5\uC758 \uB3D9\uC77C \uCFE0\uD3F0\uC740 \uC774\uBC88 \uB2EC\uC5D0 \uC774\uBBF8 \uBC1B\uC558\uC2B5\uB2C8\uB2E4." });
    const claimPublicId = newPublicId();
    const distributionLimit = couponDistributionCapacity(coupon.quantity, coupon.distributionMultiplier, coupon.freeDistributionMode);
    try {
      await db.transaction(async (tx) => {
        const [issued] = await tx.update(coupons).set({
          issuedCount: sql3`${coupons.issuedCount} + 1`,
          remaining: sql3`${coupons.remaining} - 1`
        }).where(and12(
          eq15(coupons.id, coupon.id),
          eq15(coupons.storeId, store.id),
          eq15(coupons.accountId, store.accountId),
          eq15(coupons.status, "active"),
          gte5(coupons.remaining, 1),
          sql3`${coupons.issuedCount} < ${distributionLimit}`
        ));
        if (issued.affectedRows !== 1) throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uCFE0\uD3F0 \uBC30\uD3EC \uBAA9\uD45C \uC218\uB7C9\uC5D0 \uB3C4\uB2EC\uD588\uC2B5\uB2C8\uB2E4." });
        await tx.insert(couponClaims).values({ publicId: claimPublicId, couponId: coupon.id, storeId: coupon.storeId, consumerUserId: ctx.user.id, monthKey, status: "available", idempotencyKey: input.idempotencyKey });
        await writeAuditEvent(tx, ctx.user.id, coupon.accountId, coupon.storeId, "coupon.claimed", "coupon_claim", claimPublicId);
      });
    } catch (error) {
      if (error.code === "ER_DUP_ENTRY") {
        const [replay] = await db.select().from(couponClaims).where(and12(
          eq15(couponClaims.consumerUserId, ctx.user.id),
          eq15(couponClaims.idempotencyKey, input.idempotencyKey),
          eq15(couponClaims.storeId, store.id)
        )).limit(1);
        if (replay && replay.couponId === coupon.id) return { publicId: replay.publicId, status: replay.status, replayed: true };
        throw new TRPCError12({ code: "CONFLICT", message: "\uAC19\uC740 \uCFE0\uD3F0\uC740 \uC6D4 1\uD68C\uB9CC \uBC1B\uC744 \uC218 \uC788\uAC70\uB098 \uC694\uCCAD \uD0A4\uAC00 \uC774\uBBF8 \uC0AC\uC6A9\uB418\uC5C8\uC2B5\uB2C8\uB2E4." });
      }
      throw error;
    }
    return { publicId: claimPublicId, status: "available", replayed: false };
  }),
  redeem: protectedProcedure2.input(z8.object({ storePublicId: publicId, claimPublicId: publicId, pin: z8.string().refine(isStorePinValid, STORE_PIN_FORMAT_MESSAGE), idempotencyKey })).mutation(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "write");
    const scope = { accountId: access.accountId, storeId: access.storeId };
    const outcome = await access.db.transaction(async (tx) => {
      const actions = {
        lockStoreForAuthenticatedAccount: async (tenant) => {
          const [lockedStore] = await tx.select({ id: stores.id }).from(stores).where(and12(
            eq15(stores.id, tenant.storeId),
            eq15(stores.accountId, tenant.accountId)
          )).for("update");
          return Boolean(lockedStore);
        },
        loadScope: async (claimPublicId) => {
          const [record] = await tx.select({ claim: couponClaims, coupon: coupons, store: stores, businessAccount: businessAccounts }).from(couponClaims).innerJoin(coupons, eq15(couponClaims.couponId, coupons.id)).innerJoin(stores, eq15(couponClaims.storeId, stores.id)).innerJoin(businessAccounts, eq15(stores.accountId, businessAccounts.id)).where(eq15(couponClaims.publicId, claimPublicId)).limit(1);
          if (!record) return null;
          return {
            claim: record.claim,
            coupon: record.coupon,
            store: { storeId: record.store.id, accountId: record.store.accountId },
            adultRestricted: deriveAdultRestricted(record.store.category, record.coupon.minorRestricted) || record.coupon.isAdultOnly,
            businessAccountId: record.businessAccount.id
          };
        },
        findReplay: async (snapshot, actorUserId, idempotencyKey2) => {
          const [prior] = await tx.select().from(couponRedemptions).where(and12(
            eq15(couponRedemptions.storeId, scope.storeId),
            eq15(couponRedemptions.idempotencyKey, idempotencyKey2)
          )).limit(1);
          if (!prior) return null;
          if (prior.redeemedByUserId !== actorUserId) throw new TRPCError12({ code: "CONFLICT", message: "\uAC19\uC740 \uC694\uCCAD \uD0A4\uAC00 \uB2E4\uB978 \uC0AC\uC6A9\uC790\uC5D0 \uC758\uD574 \uC0AC\uC6A9\uB418\uC5C8\uC2B5\uB2C8\uB2E4." });
          if (prior.claimId !== snapshot.claim.id) throw new TRPCError12({ code: "CONFLICT", message: "\uAC19\uC740 \uC694\uCCAD \uD0A4\uAC00 \uB2E4\uB978 \uCFE0\uD3F0 \uC0AC\uC6A9\uC5D0 \uC7AC\uC0AC\uC6A9\uB418\uC5C8\uC2B5\uB2C8\uB2E4." });
          return { publicId: prior.publicId, replayed: true };
        },
        assertRedeemable: async (snapshot, now) => {
          if (snapshot.claim.status !== "available") throw new TRPCError12({ code: "CONFLICT", message: "\uC774\uBBF8 \uC0AC\uC6A9\uB410\uAC70\uB098 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uB294 \uCFE0\uD3F0\uC785\uB2C8\uB2E4." });
          const today = seoulDateKey(now);
          const pausedForNewClaims = snapshot.coupon.status !== "active" && !(snapshot.coupon.status === "paused" && !snapshot.coupon.adminPausedAt);
          if (pausedForNewClaims || snapshot.coupon.adminPausedAt || snapshot.coupon.redeemedCount >= snapshot.coupon.quantity || snapshot.coupon.startsOn.toISOString().slice(0, 10) > today || snapshot.coupon.endsOn.toISOString().slice(0, 10) < today) {
            throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uCFE0\uD3F0\uC774 \uD65C\uC131 \uC0C1\uD0DC\uAC00 \uC544\uB2C8\uAC70\uB098 \uC0AC\uC6A9 \uAE30\uAC04\uC774 \uC544\uB2D9\uB2C8\uB2E4." });
          }
          if (snapshot.adultRestricted) {
            const [identity] = await tx.select({
              ageBand: consumerPhoneIdentities2.ageBand,
              identitySource: consumerPhoneIdentities2.identitySource,
              verifiedAt: consumerPhoneIdentities2.verifiedAt,
              userOpenId: consumerPhoneIdentities2.userOpenId
            }).from(consumerPhoneIdentities2).innerJoin(users2, eq15(consumerPhoneIdentities2.userOpenId, users2.openId)).where(eq15(users2.id, snapshot.claim.consumerUserId)).limit(1);
            const adultAgeBand = Boolean(identity && ["19_29", "30_39", "40_49", "50_59", "60_PLUS"].includes(identity.ageBand));
            const trustedProviderIdentity = identity?.identitySource === "provider" && Boolean(identity.verifiedAt);
            if (!adultAgeBand || !trustedProviderIdentity) {
              throw new TRPCError12({ code: "FORBIDDEN", message: "19\uC138 \uC774\uC0C1 \uBCF8\uC778\uC778\uC99D\uC774 \uD655\uC778\uB41C \uCFE0\uD3F0 \uC18C\uC9C0\uC790\uB9CC \uC0AC\uC6A9\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4." });
            }
          }
        },
        readRecentFailures: async (tenant, actorUserId, windowStartedAt) => {
          const [actorFailures] = await tx.select({ total: count3() }).from(storePinAttempts).where(and12(
            eq15(storePinAttempts.storeId, tenant.storeId),
            eq15(storePinAttempts.actorUserId, actorUserId),
            eq15(storePinAttempts.succeeded, false),
            gte5(storePinAttempts.createdAt, windowStartedAt)
          ));
          const [storeFailures] = await tx.select({ total: count3() }).from(storePinAttempts).where(and12(
            eq15(storePinAttempts.storeId, tenant.storeId),
            eq15(storePinAttempts.succeeded, false),
            gte5(storePinAttempts.createdAt, windowStartedAt)
          ));
          return { actorFailureCount: Number(actorFailures?.total ?? 0), storeFailureCount: Number(storeFailures?.total ?? 0) };
        },
        verifyPin: async (storeId, pin) => {
          const [pinRow] = await tx.select().from(storePins).where(eq15(storePins.storeId, storeId)).limit(1);
          return Boolean(pinRow && await verifyPin(pin, pinRow.pinHash));
        },
        recordAttempt: async (tenant, actorUserId, succeeded, attemptedAt) => {
          await tx.insert(storePinAttempts).values({ storeId: tenant.storeId, actorUserId, succeeded, createdAt: attemptedAt });
        },
        redeem: async (snapshot, actorUserId, idempotencyKey2) => {
          const chargeAmount = couponIssueHoldKrw({ quantity: 1, couponType: snapshot.coupon.couponType, discountMode: snapshot.coupon.discountMode, freeDistributionMode: snapshot.coupon.freeDistributionMode });
          const unredeemedHold = couponUnredeemedHoldKrw(snapshot.coupon.walletHeldAmount, snapshot.coupon.walletSettledAmount, snapshot.coupon.walletReleasedAmount);
          if (chargeAmount > 0 && unredeemedHold < chargeAmount) {
            throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uC774 \uCFE0\uD3F0\uC758 \uBBF8\uC815\uC0B0 \uBC1C\uD589 \uC608\uCE58\uAE08\uC774 \uBD80\uC871\uD558\uC5EC \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
          }
          if (!couponRedemptionCanProceed({ redeemedCount: snapshot.coupon.redeemedCount, quantity: snapshot.coupon.quantity, status: "active", adminPausedAt: snapshot.coupon.adminPausedAt })) {
            throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uCFE0\uD3F0\uC758 \uC0AC\uC6A9 \uAC00\uB2A5 \uC218\uB7C9\uC774 \uC18C\uC9C4\uB418\uC5C8\uC2B5\uB2C8\uB2E4." });
          }
          const redemptionPublicId = newPublicId();
          const [claimUpdate] = await tx.update(couponClaims).set({ status: "redeemed" }).where(and12(
            eq15(couponClaims.id, snapshot.claim.id),
            eq15(couponClaims.publicId, input.claimPublicId),
            eq15(couponClaims.couponId, snapshot.coupon.id),
            eq15(couponClaims.storeId, scope.storeId),
            eq15(couponClaims.status, "available")
          ));
          if (claimUpdate.affectedRows !== 1) throw new TRPCError12({ code: "CONFLICT", message: "\uCFE0\uD3F0\uC774 \uC774\uBBF8 \uCC98\uB9AC\uB418\uC5C8\uC2B5\uB2C8\uB2E4." });
          const nextRedeemedCount = snapshot.coupon.redeemedCount + 1;
          const finalRedemption = nextRedeemedCount >= snapshot.coupon.quantity;
          const [couponUpdate] = await tx.update(coupons).set({
            updatedByUserId: actorUserId,
            redeemedCount: sql3`${coupons.redeemedCount} + 1`,
            ...finalRedemption ? { status: "closed", remaining: 0 } : {},
            ...chargeAmount > 0 ? { walletSettledAmount: sql3`${coupons.walletSettledAmount} + ${chargeAmount}` } : {}
          }).where(and12(
            eq15(coupons.id, snapshot.coupon.id),
            eq15(coupons.storeId, scope.storeId),
            eq15(coupons.accountId, scope.accountId),
            inArray5(coupons.status, ["active", "paused"]),
            isNull4(coupons.adminPausedAt),
            lt4(coupons.redeemedCount, coupons.quantity)
          ));
          if (couponUpdate.affectedRows !== 1) throw new TRPCError12({ code: "PRECONDITION_FAILED", message: "\uCFE0\uD3F0\uC774 \uBE44\uD65C\uC131 \uC0C1\uD0DC\uB85C \uBCC0\uACBD\uB418\uC5B4 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
          let redemptionId;
          const [insertedRedemption] = await tx.insert(couponRedemptions).values({
            publicId: redemptionPublicId,
            couponId: snapshot.coupon.id,
            claimId: snapshot.claim.id,
            storeId: scope.storeId,
            redeemedByUserId: actorUserId,
            idempotencyKey: idempotencyKey2,
            benefitAmount: snapshot.coupon.discountValue
          }).$returningId();
          redemptionId = insertedRedemption?.id;
          if (chargeAmount > 0) {
            const [wallet] = await tx.select().from(businessWalletBalances).where(eq15(businessWalletBalances.storeId, scope.storeId)).limit(1).for("update");
            if (!wallet || wallet.accountId !== scope.accountId || wallet.lockedBalance < chargeAmount) {
              throw new TRPCError12({ code: "CONFLICT", message: "\uCFE0\uD3F0 \uC608\uCE58 \uC9C0\uAC11 \uC794\uC561\uC774 \uC77C\uCE58\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." });
            }
            const [walletUpdate] = await tx.update(businessWalletBalances).set({ lockedBalance: sql3`${businessWalletBalances.lockedBalance} - ${chargeAmount}` }).where(and12(eq15(businessWalletBalances.id, wallet.id), gte5(businessWalletBalances.lockedBalance, chargeAmount)));
            if (walletUpdate.affectedRows !== 1) throw new TRPCError12({ code: "CONFLICT", message: "\uCFE0\uD3F0 \uC608\uCE58 \uC9C0\uAC11 \uC794\uC561\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4." });
            await tx.insert(businessCouponWalletLedger).values({
              publicId: newPublicId(),
              accountId: scope.accountId,
              storeId: scope.storeId,
              couponId: snapshot.coupon.id,
              redemptionId,
              actorUserId,
              entryType: "settlement",
              amount: chargeAmount,
              availableDelta: 0,
              lockedDelta: -chargeAmount,
              idempotencyKey: `coupon:${snapshot.coupon.publicId}:redemption:${snapshot.claim.publicId}`
            });
          }
          await writeAuditEvent(tx, actorUserId, scope.accountId, scope.storeId, "coupon.redeemed", "coupon_redemption", redemptionPublicId, { couponPublicId: snapshot.coupon.publicId, settledAmount: chargeAmount, redeemedCount: nextRedeemedCount, closed: finalRedemption });
          return { publicId: redemptionPublicId, replayed: false };
        }
      };
      return runScopedPinWorkflow(actions, {
        scope,
        claimPublicId: input.claimPublicId,
        actorUserId: ctx.user.id,
        pin: input.pin,
        idempotencyKey: input.idempotencyKey,
        now: () => /* @__PURE__ */ new Date()
      });
    });
    if (outcome.kind === "not_found") throw new TRPCError12({ code: "NOT_FOUND", message: "\uC774 \uB9E4\uC7A5\uC5D0\uC11C \uC0AC\uC6A9\uD560 \uCFE0\uD3F0\uC744 \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
    if (outcome.kind === "rate_limited") throw new TRPCError12({ code: "TOO_MANY_REQUESTS", message: "PIN \uC624\uB958 \uD69F\uC218\uAC00 \uB9CE\uC2B5\uB2C8\uB2E4. 15\uBD84 \uB4A4 \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694." });
    if (outcome.kind === "invalid_pin") throw new TRPCError12({ code: "FORBIDDEN", message: "\uB9E4\uC7A5 PIN\uC774 \uC77C\uCE58\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." });
    if (!outcome.value.replayed) emitBusinessDomainEvent({ entity: "wallet", action: "redeemed", claimPublicId: input.claimPublicId, storePublicId: input.storePublicId });
    return outcome.value;
  }),
  setPin: protectedProcedure2.input(z8.object({ storePublicId: publicId, pin: z8.string().refine(isStorePinValid, STORE_PIN_FORMAT_MESSAGE) })).mutation(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "manage");
    const pinHash = await hashPin(input.pin);
    await access.db.insert(storePins).values({ storeId: access.storeId, pinHash, updatedByUserId: ctx.user.id }).onDuplicateKeyUpdate({ set: { pinHash, updatedByUserId: ctx.user.id, updatedAt: /* @__PURE__ */ new Date() } });
    await writeAuditEvent(access.db, ctx.user.id, access.accountId, access.storeId, "store.pin_updated", "store_pin", input.storePublicId);
    return { ok: true };
  }),
  pinStatus: protectedProcedure2.input(z8.object({ storePublicId: publicId })).query(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "write");
    const [pin] = await access.db.select({ pinHash: storePins.pinHash }).from(storePins).where(eq15(storePins.storeId, access.storeId)).limit(1);
    return { isSet: Boolean(pin), isCurrentFormat: Boolean(pin && isCurrentStorePinHash(pin.pinHash)) };
  }),
  redemptionHistory: protectedProcedure2.input(z8.object({ storePublicId: publicId })).query(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "read");
    return access.db.select({ publicId: couponRedemptions.publicId, couponPublicId: coupons.publicId, couponTitle: coupons.title, benefitAmount: couponRedemptions.benefitAmount, redeemedAt: couponRedemptions.createdAt }).from(couponRedemptions).innerJoin(stores, eq15(couponRedemptions.storeId, stores.id)).innerJoin(coupons, and12(
      eq15(couponRedemptions.couponId, coupons.id),
      eq15(couponRedemptions.storeId, coupons.storeId),
      eq15(coupons.accountId, stores.accountId)
    )).where(eq15(couponRedemptions.storeId, access.storeId)).orderBy(desc8(couponRedemptions.createdAt));
  }),
  claimsForStore: protectedProcedure2.input(z8.object({
    storePublicId: publicId,
    status: z8.enum(["available", "redeemed", "expired", "closed"]).default("available"),
    limit: z8.number().int().min(1).max(200).default(100)
  })).query(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "read");
    return access.db.select({
      publicId: couponClaims.publicId,
      couponPublicId: coupons.publicId,
      couponTitle: coupons.title,
      couponStatus: coupons.status,
      status: couponClaims.status,
      claimedAt: couponClaims.createdAt,
      startsOn: coupons.startsOn,
      endsOn: coupons.endsOn
    }).from(couponClaims).innerJoin(stores, eq15(couponClaims.storeId, stores.id)).innerJoin(coupons, and12(
      eq15(couponClaims.couponId, coupons.id),
      eq15(couponClaims.storeId, coupons.storeId),
      eq15(coupons.accountId, stores.accountId)
    )).where(and12(eq15(couponClaims.storeId, access.storeId), eq15(couponClaims.status, input.status))).orderBy(desc8(couponClaims.createdAt)).limit(input.limit);
  }),
  reviewsForStore: protectedProcedure2.input(z8.object({ storePublicId: publicId })).query(async ({ ctx, input }) => {
    const access = await requireStoreAccess(ctx.user.id, input.storePublicId, "read");
    const reviewFilter = and12(eq15(businessCouponReviews.storeId, access.storeId), isNull4(businessCouponReviews.deletedAt));
    const [rows, [summary]] = await Promise.all([
      access.db.select({
        publicId: businessCouponReviews.publicId,
        couponPublicId: coupons.publicId,
        couponTitle: coupons.title,
        rating: businessCouponReviews.rating,
        tags: businessCouponReviews.tags,
        text: businessCouponReviews.text,
        createdAt: businessCouponReviews.createdAt
      }).from(businessCouponReviews).innerJoin(coupons, and12(
        eq15(businessCouponReviews.couponId, coupons.id),
        eq15(businessCouponReviews.storeId, coupons.storeId)
      )).where(reviewFilter).orderBy(desc8(businessCouponReviews.createdAt)).limit(100),
      access.db.select({ rating: sql3`avg(${businessCouponReviews.rating})`, reviewCount: count3() }).from(businessCouponReviews).where(reviewFilter)
    ]);
    return {
      reviews: rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString(), authorName: `\uB3D9\uB124\uC774\uC6C3 ${row.publicId.slice(0, 4).toUpperCase()}` })),
      summary: { rating: Math.round(Number(summary?.rating ?? 0) * 10) / 10, reviewCount: Number(summary?.reviewCount ?? 0) }
    };
  })
});

// server/_core/km-admin-coupon-delegation.ts
import { randomBytes as randomBytes3 } from "node:crypto";
import { TRPCError as TRPCError13 } from "@trpc/server";
import superjson3 from "superjson";

// shared/km-admin-coupon-bridge.ts
import { createHash as createHash3, createHmac as createHmac3, timingSafeEqual as timingSafeEqual3 } from "node:crypto";
var KM_ADMIN_COUPON_BRIDGE_PATH = "/api/internal/km-admin/coupons";
var KM_ADMIN_COUPON_BRIDGE_SECRET_ENV = "TINKERBELL_KM_ADMIN_COUPON_BRIDGE_SECRET";
var KM_ADMIN_COUPON_API_ORIGIN_ENV = "TINKERBELL_SHARED_STAGING_API_ORIGIN";
function isValidActorOpenId(value) {
  return value.length >= 3 && value.length <= 255 && Buffer.byteLength(value, "utf8") <= 1020 && value.trim() === value && !/[\u0000-\u001f\u007f]/.test(value);
}
function encodeKmAdminCouponActor(actorOpenId) {
  if (!isValidActorOpenId(actorOpenId)) throw new TypeError("Invalid Admin actor identity");
  return Buffer.from(actorOpenId, "utf8").toString("base64url");
}
function stableJson(value) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError("Bridge payload contains a non-finite number");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map((item) => stableJson(item)).join(",")}]`;
  if (typeof value === "object") {
    const record = value;
    const keys = Object.keys(record).sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${stableJson(record[key])}`).join(",")}}`;
  }
  throw new TypeError("Bridge payload must be JSON-compatible");
}
function bodyHash(body) {
  return createHash3("sha256").update(stableJson(body), "utf8").digest("hex");
}
function canonicalMessage(input) {
  return [
    input.method.toUpperCase(),
    input.path,
    input.actorOpenId,
    input.timestamp,
    input.nonce,
    bodyHash(input.body)
  ].join("\n");
}
function signKmAdminCouponBridgeRequest(input) {
  if (input.secret.trim().length < 32) throw new Error("Admin coupon bridge secret must contain at least 32 characters");
  return createHmac3("sha256", input.secret).update(canonicalMessage(input), "utf8").digest("hex");
}

// server/_core/km-admin-coupon-delegation.ts
var STAGING_API_HOST = "127.0.0.1";
var STAGING_API_PORT = "4001";
var ALLOWED_ERROR_CODES = /* @__PURE__ */ new Set([
  "BAD_REQUEST",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "PRECONDITION_FAILED",
  "TOO_MANY_REQUESTS",
  "SERVICE_UNAVAILABLE"
]);
function stagingApiUrl() {
  if (process.env.NODE_ENV !== "staging" || process.env.TINKERBELL_STAGING_AUTH_ENABLED !== "1") {
    throw new TRPCError13({ code: "NOT_FOUND", message: "\uCFE0\uD3F0 \uAD00\uB9AC \uACBD\uB85C\uB97C \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
  }
  let origin;
  try {
    origin = new URL(process.env[KM_ADMIN_COUPON_API_ORIGIN_ENV] ?? "");
  } catch {
    throw new TRPCError13({ code: "SERVICE_UNAVAILABLE", message: "\uACF5\uC720 \uCFE0\uD3F0 API \uC5F0\uACB0 \uC124\uC815\uC774 \uC5C6\uC2B5\uB2C8\uB2E4." });
  }
  if (origin.protocol !== "http:" || origin.hostname !== STAGING_API_HOST || origin.port !== STAGING_API_PORT || origin.pathname !== "/" || origin.search || origin.hash || origin.username || origin.password) {
    throw new TRPCError13({ code: "SERVICE_UNAVAILABLE", message: "\uACF5\uC720 \uCFE0\uD3F0 API\uAC00 \uC2B9\uC778\uB41C staging \uC8FC\uC18C\uAC00 \uC544\uB2D9\uB2C8\uB2E4." });
  }
  return new URL(KM_ADMIN_COUPON_BRIDGE_PATH, origin).toString();
}
async function delegateKmAdminCouponOperation(input) {
  const url = stagingApiUrl();
  const secret = process.env[KM_ADMIN_COUPON_BRIDGE_SECRET_ENV] ?? "";
  if (secret.trim().length < 32) {
    throw new TRPCError13({ code: "SERVICE_UNAVAILABLE", message: "\uACF5\uC720 \uCFE0\uD3F0 API \uC704\uC784 \uC778\uC99D\uC774 \uC900\uBE44\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4." });
  }
  let actorHeader;
  try {
    actorHeader = encodeKmAdminCouponActor(input.actorOpenId);
  } catch {
    throw new TRPCError13({ code: "UNAUTHORIZED", message: "\uAD00\uB9AC\uC790 \uC138\uC158 \uC2DD\uBCC4\uC790\uB97C \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
  }
  let serializedBody;
  let signedPayload;
  try {
    const serialized2 = JSON.stringify(input.payload);
    if (!serialized2) throw new TypeError("Bridge payload is not serializable");
    serializedBody = serialized2;
    signedPayload = JSON.parse(serialized2);
  } catch {
    throw new TRPCError13({ code: "BAD_REQUEST", message: "\uC694\uCCAD \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." });
  }
  const timestamp6 = String(Date.now());
  const nonce = randomBytes3(18).toString("base64url");
  const signature = signKmAdminCouponBridgeRequest({
    secret,
    method: "POST",
    path: KM_ADMIN_COUPON_BRIDGE_PATH,
    actorOpenId: input.actorOpenId,
    timestamp: timestamp6,
    nonce,
    body: signedPayload
  });
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(5e3),
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
        "x-tinkerbell-km-admin-id": actorHeader,
        "x-tinkerbell-km-admin-ts": timestamp6,
        "x-tinkerbell-km-admin-nonce": nonce,
        "x-tinkerbell-km-admin-signature": signature
      },
      body: serializedBody
    });
  } catch {
    throw new TRPCError13({ code: "SERVICE_UNAVAILABLE", message: "\uACF5\uC720 \uCFE0\uD3F0 API\uC5D0 \uC5F0\uACB0\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
  }
  let result;
  try {
    result = await response.json();
  } catch {
    throw new TRPCError13({ code: "SERVICE_UNAVAILABLE", message: "\uACF5\uC720 \uCFE0\uD3F0 API \uC751\uB2F5\uC744 \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
  }
  if (!response.ok) {
    const error = result && typeof result === "object" ? result.error : void 0;
    const detail = error && typeof error === "object" ? error : {};
    const code = typeof detail.code === "string" && ALLOWED_ERROR_CODES.has(detail.code) ? detail.code : "SERVICE_UNAVAILABLE";
    const message = typeof detail.message === "string" && detail.message.length <= 240 ? detail.message : "\uACF5\uC720 \uCFE0\uD3F0 API\uAC00 \uC694\uCCAD\uC744 \uCC98\uB9AC\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.";
    throw new TRPCError13({ code, message });
  }
  const serialized = result && typeof result === "object" ? result.result : void 0;
  if (typeof serialized !== "string") {
    throw new TRPCError13({ code: "SERVICE_UNAVAILABLE", message: "\uACF5\uC720 \uCFE0\uD3F0 API \uC751\uB2F5 \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." });
  }
  try {
    return superjson3.parse(serialized);
  } catch {
    throw new TRPCError13({ code: "SERVICE_UNAVAILABLE", message: "\uACF5\uC720 \uCFE0\uD3F0 API \uACB0\uACFC\uB97C \uC77D\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
  }
}

// server/_core/km-admin-auth-router.ts
import { TRPCError as TRPCError14 } from "@trpc/server";
import { z as z9 } from "zod";
function getKMAdminSessionCookieSameSite(nodeEnv = process.env.NODE_ENV) {
  return nodeEnv === "staging" ? "none" : "lax";
}
var kmAdminAuthRouter = router({
  me: publicProcedure.query(({ ctx }) => {
    setKMAdminNoStore(ctx.res);
    const config = readKMAdminConfig();
    const authenticated = Boolean(config && ctx.kmAdminUser?.openId === config.openId && ctx.kmAdminUser.role === "admin");
    return authenticated ? { authenticated: true, username: config.username } : { authenticated: false };
  }),
  login: publicProcedure.input(z9.object({ username: z9.string().min(1).max(128), password: z9.string().min(1).max(1024) }).strict()).mutation(async ({ ctx, input }) => {
    setKMAdminNoStore(ctx.res);
    if (!isKMAdminSameOriginRequest(ctx.req)) {
      throw new TRPCError14({ code: "FORBIDDEN", message: "\uC694\uCCAD \uCD9C\uCC98\uB97C \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
    }
    const result = await attemptKMAdminLogin(ctx.req, input.username, input.password);
    if (result.rateLimited) {
      throw new TRPCError14({ code: "TOO_MANY_REQUESTS", message: "\uB85C\uADF8\uC778 \uC2DC\uB3C4\uAC00 \uB9CE\uC2B5\uB2C8\uB2E4. \uC7A0\uC2DC \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694." });
    }
    if (!result.token) {
      throw new TRPCError14({ code: "UNAUTHORIZED", message: "\uC544\uC774\uB514 \uB610\uB294 \uBE44\uBC00\uBC88\uD638\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694." });
    }
    ctx.res.cookie(KM_ADMIN_SESSION_COOKIE, result.token, {
      httpOnly: true,
      secure: true,
      sameSite: getKMAdminSessionCookieSameSite(),
      path: "/",
      maxAge: KM_ADMIN_SESSION_TTL_SECONDS * 1e3
    });
    return { success: true };
  }),
  logout: publicProcedure.mutation(({ ctx }) => {
    setKMAdminNoStore(ctx.res);
    if (!isKMAdminSameOriginRequest(ctx.req)) {
      throw new TRPCError14({ code: "FORBIDDEN", message: "\uC694\uCCAD \uCD9C\uCC98\uB97C \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." });
    }
    ctx.res.clearCookie(KM_ADMIN_SESSION_COOKIE, {
      httpOnly: true,
      secure: true,
      sameSite: getKMAdminSessionCookieSameSite(),
      path: "/",
      maxAge: -1
    });
    return { success: true };
  })
});

// server/_core/km-admin-staging-router.ts
var overviewSummary = adminProcedure.query(async ({ ctx }) => {
  await requireStagingAdminMonitoring(ctx);
  const db = await requireDatabase();
  const [accountRows, storeRows, activeSubscriptions, capacityRequests, pendingBookings, openSupport] = await Promise.all([
    db.select({ total: count4() }).from(businessAccounts),
    db.select({ total: count4() }).from(stores),
    db.select({ total: count4() }).from(storeSubscriptions).where(eq16(storeSubscriptions.status, "active")),
    db.select({ total: count4() }).from(businessStoreCapacityRequests).where(eq16(businessStoreCapacityRequests.status, "pending")),
    db.select({ total: count4() }).from(bookings).where(eq16(bookings.status, "pending")),
    db.select({ total: count4() }).from(businessSupportTickets).where(or4(eq16(businessSupportTickets.status, "open"), eq16(businessSupportTickets.status, "in_progress")))
  ]);
  return {
    businessAccounts: Number(accountRows[0]?.total ?? 0),
    stores: Number(storeRows[0]?.total ?? 0),
    activeSubscriptions: Number(activeSubscriptions[0]?.total ?? 0),
    pendingCapacityRequests: Number(capacityRequests[0]?.total ?? 0),
    pendingBookings: Number(pendingBookings[0]?.total ?? 0),
    openSupportTickets: Number(openSupport[0]?.total ?? 0)
  };
});
var monitoringReadOnlyRouter = router({
  regions: adminCouponMonitoringRouter._def.record.regions,
  phoneAccess: adminProcedure.query(async ({ ctx }) => {
    await requireStagingAdminMonitoring(ctx);
    return { canRevealOwnerPhone: false };
  }),
  summary: adminCouponMonitoringRouter._def.record.summary,
  activity: adminCouponMonitoringRouter._def.record.activity,
  merchants: adminCouponMonitoringRouter._def.record.merchants
});
function maskConsumerDisplayName(name) {
  const clean = name?.trim() ?? "";
  if (!clean) return "\uD68C\uC6D0****";
  if (clean.length === 1) return `${clean}*`;
  return `${clean.slice(0, 1)}${"*".repeat(Math.min(4, clean.length - 1))}`;
}
var consumerRefundList = adminProcedure.query(async ({ ctx }) => {
  await requireStagingAdminMonitoring(ctx);
  const db = await requireDatabase();
  const rows = await db.select({
    publicId: consumerRefundRequests.publicId,
    createdAt: consumerRefundRequests.createdAt,
    amountKrw: consumerRefundRequests.amountKrw,
    status: consumerRefundRequests.status,
    consumerName: users.name,
    regionName: consumerProfiles3.regionName,
    transactionId: membershipOrders.transactionId,
    paymentCreatedAt: membershipOrders.createdAt,
    reason: consumerRefundRequests.reason,
    reviewedAt: consumerRefundRequests.reviewedAt,
    decisionNote: consumerRefundRequests.decisionNote
  }).from(consumerRefundRequests).innerJoin(membershipOrders, eq16(membershipOrders.id, consumerRefundRequests.paymentOrderId)).leftJoin(users, sql4`BINARY ${users.openId} = BINARY ${consumerRefundRequests.userOpenId}`).leftJoin(consumerProfiles3, sql4`BINARY ${consumerProfiles3.userOpenId} = BINARY ${consumerRefundRequests.userOpenId}`).where(and13(
    eq16(membershipOrders.paymentEnvironment, "test"),
    eq16(membershipOrders.status, "SUCCEEDED"),
    gt3(membershipOrders.amount, 0),
    isNotNull6(membershipOrders.transactionId)
  )).orderBy(desc9(consumerRefundRequests.createdAt)).limit(200);
  const items = rows.map((row) => ({
    kind: "consumer_refund",
    publicId: row.publicId,
    createdAt: row.createdAt,
    amountKrw: row.amountKrw,
    status: row.status,
    consumerDisplayNameMasked: maskConsumerDisplayName(row.consumerName),
    regionName: row.regionName,
    paymentReferenceMasked: `****${row.transactionId.slice(-4)}`,
    paymentCreatedAt: row.paymentCreatedAt,
    reason: row.reason,
    reviewedAt: row.reviewedAt,
    decisionNote: row.decisionNote
  }));
  return { items, asOf: /* @__PURE__ */ new Date() };
});
var adminCouponStatusInput = z10.object({
  couponPublicId: z10.string().uuid(),
  action: z10.enum(["pause", "resume", "cancel"])
}).strict();
var adminCouponStoreOptionsInput = z10.object({
  search: z10.string().trim().max(120).optional(),
  limit: z10.number().int().min(1).max(500).default(200)
}).strict();
async function delegateCouponRequest(ctx, payload) {
  await requireStagingAdminMonitoring(ctx);
  const actorOpenId = ctx.kmAdminUser?.openId;
  if (!actorOpenId || ctx.kmAdminUser?.role !== "admin") {
    throw new TRPCError15({ code: "UNAUTHORIZED", message: "\uAD00\uB9AC\uC790 \uC790\uCCB4 \uB85C\uADF8\uC778\uC774 \uD544\uC694\uD569\uB2C8\uB2E4." });
  }
  return delegateKmAdminCouponOperation({ actorOpenId, payload });
}
var couponManagementRouter = router({
  list: adminProcedure.query(async ({ ctx }) => await delegateCouponRequest(ctx, { operation: "adminCoupons.list" })),
  storeOptions: adminProcedure.input(adminCouponStoreOptionsInput).query(async ({ ctx, input }) => await delegateCouponRequest(ctx, {
    operation: "adminCoupons.storeOptions",
    input
  })),
  create: adminProcedure.input(couponInput).mutation(async ({ ctx, input }) => await delegateCouponRequest(ctx, {
    operation: "business.coupons.create",
    input
  })),
  updateDraft: adminProcedure.input(couponDraftUpdateInput).mutation(async ({ ctx, input }) => await delegateCouponRequest(ctx, {
    operation: "business.coupons.updateDraft",
    input
  })),
  setStatus: adminProcedure.input(couponStatusInput).mutation(async ({ ctx, input }) => await delegateCouponRequest(ctx, {
    operation: "business.coupons.setStatus",
    input
  })),
  setAdminStatus: adminProcedure.input(adminCouponStatusInput).mutation(async ({ ctx, input }) => await delegateCouponRequest(ctx, {
    operation: "adminCoupons.setCouponStatus",
    input
  })),
  issueStagingTestCredit: adminProcedure.input(z10.object({}).strict()).mutation(async ({ ctx }) => await delegateCouponRequest(ctx, {
    operation: "adminCoupons.issueStagingTestCredit",
    input: {}
  }))
});
var kmAdminStagingRouter = router({
  adminAuth: kmAdminAuthRouter,
  adminBusiness: router({
    summary: overviewSummary,
    monitoring: monitoringReadOnlyRouter,
    transactionLedger: router({ list: adminTransactionLedgerRouter._def.record.list }),
    withdrawalApprovals: router({ list: adminWithdrawalApprovalsRouter._def.record.list }),
    taxSettlement: router({ report: adminTaxSettlementRouter._def.record.report }),
    memberDirectory: adminMemberDirectoryRouter,
    chargeManagement: stagingAdminChargeManagementRouter,
    couponManagement: couponManagementRouter
  }),
  adminConsumerRefunds: router({ list: consumerRefundList })
});

// server/_core/km-admin-staging-auth-server.ts
var STAGING_ADMIN_HOST = "km-staging.tkb.ai.kr";
var STAGING_DATABASE_NAME = "tkb_staging";
var STAGING_DATABASE_PORT = "4306";
var SERVICE_PORT = 4101;
function assertStagingOnlyRuntime() {
  let databaseUrl;
  try {
    databaseUrl = new URL(process.env.DATABASE_URL ?? "");
  } catch {
    throw new Error("KM Admin staging auth requires a valid staging database URL");
  }
  const validDatabase = databaseUrl.protocol === "mysql:" && databaseUrl.hostname === "127.0.0.1" && databaseUrl.port === STAGING_DATABASE_PORT && databaseUrl.pathname === `/${STAGING_DATABASE_NAME}`;
  if (process.env.NODE_ENV !== "staging" || process.env.TINKERBELL_STAGING_AUTH_ENABLED !== "1" || process.env.TINKERBELL_STAGING_DATABASE_NAME !== STAGING_DATABASE_NAME || process.env.TINKERBELL_STAGING_ADMIN_HOST?.trim().toLowerCase() !== STAGING_ADMIN_HOST || !validDatabase || (process.env.TINKERBELL_DATA_ENCRYPTION_KEY ?? "").trim().length < 32 || (process.env.MANUS_JWT_SECRET ?? "").trim().length < 32 || process.env.PORT !== String(SERVICE_PORT) || !readKMAdminConfig()) {
    throw new Error("KM Admin staging auth configuration is incomplete or outside the approved staging target");
  }
}
assertStagingOnlyRuntime();
var app = express();
app.disable("x-powered-by");
app.set("trust proxy", "loopback");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});
app.get("/api/health", async (_req, res) => {
  res.setHeader("Cache-Control", "no-store, private, max-age=0");
  try {
    const db = await getDb();
    if (!db) throw new Error("staging database unavailable");
    await db.execute(sql5`SELECT 1`);
    res.status(200).json({ status: "ok" });
  } catch {
    res.status(503).json({ status: "unavailable" });
  }
});
app.use("/api/trpc", express.json({ limit: "64kb" }));
var handleTrpcBodyParserError = (error, _req, res, next) => {
  const status = error && typeof error === "object" && "status" in error && typeof error.status === "number" ? error.status : void 0;
  if (status === 413 || status === 400) {
    res.setHeader("Cache-Control", "no-store, private, max-age=0");
    res.status(status).json({ error: {
      code: status === 413 ? "PAYLOAD_TOO_LARGE" : "BAD_REQUEST",
      message: status === 413 ? "\uC694\uCCAD \uD06C\uAE30\uAC00 \uB108\uBB34 \uD07D\uB2C8\uB2E4." : "\uC694\uCCAD \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4."
    } });
    return;
  }
  next(error);
};
app.use("/api/trpc", handleTrpcBodyParserError);
app.use("/api/trpc", createExpressMiddleware({
  router: kmAdminStagingRouter,
  createContext: async ({ req, res }) => {
    const kmAdminUser = await authenticateKMAdminRequest(req);
    return { req, res, user: null, kmAdminUser };
  }
}));
app.use("/api", (_req, res) => {
  res.setHeader("Cache-Control", "no-store, private, max-age=0");
  res.status(404).json({ error: "Not Found" });
});
app.use((_req, res) => res.status(404).json({ error: "Not Found" }));
var server = app.listen(SERVICE_PORT, "127.0.0.1", () => {
  console.log(`KM Admin staging auth listening on 127.0.0.1:${SERVICE_PORT}`);
});
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    const timeout = setTimeout(() => process.exit(1), 5e3);
    timeout.unref();
  });
}
