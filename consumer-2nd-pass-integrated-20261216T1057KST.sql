-- FINAL INTEGRATED ADDITIVE CANDIDATE — NOT NUMBERED, JOURNALED, OR APPLIED.
-- SCHEMA-ALIGNED FOLLOW-UP: preserves the earlier candidate and removes three SQL/Drizzle declaration mismatches.
-- business_trial_reviews.updatedAt is default-only; rating and region-code CHECK constraints remain service/API validations.
-- Target intended only for a reviewed MariaDB production migration after explicit approval.
-- No SQL here was executed against production, staging, or any database in this task.
--
-- REQUIRED PREFLIGHT before any future application:
-- 1) Take and verify a restorable backup; confirm database identity/version and applied journal.
-- 2) Inspect SHOW CREATE TABLE for every target below. CREATE TABLE IF NOT EXISTS does not
--    repair an incompatible existing table. Confirm profile columns are absent before ALTER.
-- 3) Confirm the exact pre-change status enums for business_trial_applications and
--    business_job_applications; MODIFY COLUMN preserves rows but requires enum compatibility.
-- 4) Stop on any schema/journal mismatch. Apply only through a separately reviewed migration
--    path with a tested rollback/recovery plan. This file is a candidate, not a deploy GO.
--
-- Source pending drafts preserved: consumer-core-community.sql,
-- consumer-coupon-alert-regions.sql, partner-commission-ledger.sql.
-- marketplace_listing_favorites is intentionally not repeated: production baseline migration
-- 0004 already defines it. The checked-out Consumer Drizzle schema currently declares seven
-- community_* tables in this DDL set; no eighth community_* storage model was found to justify
-- inventing an unreferenced table.

-- Profile avatar and profile-interest areas are independent of coupon alert regions.
ALTER TABLE `consumer_onboarding_profiles`
  ADD COLUMN IF NOT EXISTS `avatarUrl` varchar(768) NULL,
  ADD COLUMN IF NOT EXISTS `interestRegionCodes` json NOT NULL DEFAULT ('[]');
--> statement-breakpoint

-- Preserve existing trial application rows/statuses and add only the cancellation value.
ALTER TABLE `business_trial_applications`
  MODIFY COLUMN `status` enum('pending','selected','rejected','visited','closed','cancelled') NOT NULL DEFAULT 'pending';
--> statement-breakpoint

-- This table is absent from the checked-in production migration chain. It is created only
-- after preflight confirms no incompatible pre-existing table; the Consumer binding defines
-- no foreign-key constraints for this table.
CREATE TABLE IF NOT EXISTS `business_job_applications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `publicId` varchar(36) NOT NULL,
  `jobPostingId` int NOT NULL,
  `consumerUserId` int NOT NULL,
  `status` enum('pending','selected','rejected','cancelled') NOT NULL DEFAULT 'pending',
  `reviewedByUserId` int NULL,
  `reviewedAt` timestamp NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `consumer_binding_job_application_public_idx` (`publicId`),
  UNIQUE KEY `consumer_binding_job_application_posting_user_idx` (`jobPostingId`,`consumerUserId`),
  UNIQUE KEY `consumer_binding_job_application_id_user_idx` (`id`,`consumerUserId`),
  KEY `consumer_binding_job_application_posting_status_created_idx` (`jobPostingId`,`status`,`createdAt`),
  KEY `consumer_binding_job_application_user_created_idx` (`consumerUserId`,`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
--> statement-breakpoint

-- Also extend a pre-existing, schema-verified job application table without replacing
-- any stored status values; on a newly-created table this is an equivalent no-op change.
ALTER TABLE `business_job_applications`
  MODIFY COLUMN `status` enum('pending','selected','rejected','cancelled') NOT NULL DEFAULT 'pending';
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `community_meetups` (
  `id` int NOT NULL AUTO_INCREMENT,
  `hostOpenId` varchar(64) NOT NULL,
  `hostDisplayName` varchar(120) NOT NULL,
  `title` varchar(160) NOT NULL,
  `category` varchar(80) NOT NULL,
  `intro` text NOT NULL,
  `regionCode` varchar(10) NOT NULL,
  `regionCodes` json NOT NULL,
  `place` varchar(240) NOT NULL,
  `address` varchar(320) NOT NULL,
  `schedule` varchar(160) NOT NULL,
  `benefit` text NOT NULL,
  `image` varchar(768) NULL,
  `detailImages` json NOT NULL,
  `maxMembers` int NULL,
  `ageRestriction` enum('ALL','ADULTS','STUDENTS') NOT NULL DEFAULT 'ALL',
  `ageRequirement` enum('ALL','AGE_2030','AGE_3040','AGE_4050','AGE_5060_PLUS','CUSTOM') NOT NULL DEFAULT 'ALL',
  `ageMin` int NULL,
  `ageMax` int NULL,
  `ageRanges` json NOT NULL,
  `genderRestriction` enum('ALL','MALE','FEMALE') NOT NULL DEFAULT 'ALL',
  `status` enum('OPEN','CLOSED','CANCELLED') NOT NULL DEFAULT 'OPEN',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `community_meetups_region_status_created_idx` (`regionCode`,`status`,`createdAt`),
  KEY `community_meetups_host_created_idx` (`hostOpenId`,`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `community_meetup_members` (
  `id` int NOT NULL AUTO_INCREMENT,
  `meetupId` int NOT NULL,
  `userOpenId` varchar(64) NOT NULL,
  `displayName` varchar(120) NOT NULL,
  `role` enum('HOST','MANAGER','MEMBER') NOT NULL DEFAULT 'MEMBER',
  `status` enum('ACTIVE','LEFT') NOT NULL DEFAULT 'ACTIVE',
  `joinedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `leftAt` timestamp NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `community_meetup_members_meetup_user_uq` (`meetupId`,`userOpenId`),
  KEY `community_meetup_members_meetup_status_idx` (`meetupId`,`status`),
  KEY `community_meetup_members_user_status_idx` (`userOpenId`,`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `community_meetup_schedules` (
  `id` varchar(36) NOT NULL,
  `meetupId` int NOT NULL,
  `creatorOpenId` varchar(64) NOT NULL,
  `title` varchar(160) NOT NULL,
  `startAt` timestamp NOT NULL,
  `place` varchar(320) NOT NULL,
  `maxMembers` int NOT NULL,
  `partnerStore` json NULL,
  `status` enum('OPEN','CANCELLED') NOT NULL DEFAULT 'OPEN',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `community_meetup_schedules_meetup_start_idx` (`meetupId`,`startAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `community_meetup_schedule_rsvps` (
  `id` int NOT NULL AUTO_INCREMENT,
  `scheduleId` varchar(36) NOT NULL,
  `userOpenId` varchar(64) NOT NULL,
  `status` enum('ACTIVE','CANCELLED') NOT NULL DEFAULT 'ACTIVE',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `community_meetup_schedule_rsvps_schedule_user_uq` (`scheduleId`,`userOpenId`),
  KEY `community_meetup_schedule_rsvps_schedule_status_idx` (`scheduleId`,`status`),
  KEY `community_meetup_schedule_rsvps_user_status_idx` (`userOpenId`,`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `community_meetup_favorites` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userOpenId` varchar(64) NOT NULL,
  `meetupId` int NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `community_meetup_favorites_user_meetup_uq` (`userOpenId`,`meetupId`),
  KEY `community_meetup_favorites_user_created_idx` (`userOpenId`,`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `community_posts` (
  `publicId` varchar(36) NOT NULL,
  `authorOpenId` varchar(64) NOT NULL,
  `authorDisplayName` varchar(120) NOT NULL,
  `regionCode` varchar(10) NOT NULL,
  `title` varchar(160) NOT NULL,
  `body` text NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`publicId`),
  KEY `community_posts_region_created_idx` (`regionCode`,`createdAt`),
  KEY `community_posts_author_created_idx` (`authorOpenId`,`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `community_post_comments` (
  `publicId` varchar(36) NOT NULL,
  `postPublicId` varchar(36) NOT NULL,
  `authorOpenId` varchar(64) NOT NULL,
  `authorDisplayName` varchar(120) NOT NULL,
  `body` text NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`publicId`),
  KEY `community_post_comments_post_created_idx` (`postPublicId`,`createdAt`),
  KEY `community_post_comments_author_created_idx` (`authorOpenId`,`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;


-- Consumer trial-review persistence. Preflight must verify that no incompatible table
-- with this name already exists; this pending DDL is not applied by this task.
-- Review rating bounds are enforced by the service; the checked-in Drizzle model has no DB CHECK declaration.
CREATE TABLE IF NOT EXISTS `business_trial_reviews` (
  `id` int NOT NULL AUTO_INCREMENT,
  `publicId` varchar(36) NOT NULL,
  `trialApplicationId` int NOT NULL,
  `campaignId` int NOT NULL,
  `storeId` int NOT NULL,
  `consumerUserId` int NOT NULL,
  `rating` int NOT NULL,
  `tags` json NOT NULL,
  `text` text NOT NULL,
  `deletedAt` timestamp NULL DEFAULT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `business_trial_reviews_publicId_uq` (`publicId`),
  UNIQUE KEY `business_trial_review_application_uq` (`trialApplicationId`),
  KEY `business_trial_review_campaign_created_idx` (`campaignId`, `createdAt`),
  KEY `business_trial_review_store_created_idx` (`storeId`, `createdAt`),
  KEY `business_trial_review_owner_idx` (`consumerUserId`, `deletedAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
--> statement-breakpoint

-- Coupon-notification regions remain distinct from profile interestRegionCodes.
-- Region codes are validated at the API boundary; this DDL mirrors the Drizzle declaration.
CREATE TABLE IF NOT EXISTS `consumer_coupon_alert_regions` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `userOpenId` VARCHAR(64) NOT NULL,
  `regionCode` VARCHAR(10) NOT NULL,
  `createdAt` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `consumer_coupon_alert_regions_user_region_uq` (`userOpenId`, `regionCode`),
  KEY `consumer_coupon_alert_regions_user_created_idx` (`userOpenId`, `createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Partner membership commission ledger, unique per membership order.
CREATE TABLE IF NOT EXISTS `partner_commission_ledger` (
  `id` int NOT NULL AUTO_INCREMENT,
  `membershipOrderId` int NOT NULL,
  `subscriptionId` int NOT NULL,
  `paymentEnvironment` enum('test','live') NOT NULL,
  `consumerOpenId` varchar(64) NOT NULL,
  `partnerOpenId` varchar(64) NOT NULL,
  `referralCodeId` int NOT NULL,
  `referralCode` varchar(32) NOT NULL,
  `settlementMonth` varchar(7) NOT NULL,
  `paidAmount` int NOT NULL,
  `commissionUnits` int NOT NULL,
  `commissionRateBasisPoints` int NOT NULL,
  `commissionAmount` int NOT NULL,
  `withholdingRateBasisPoints` int NOT NULL,
  `withholdingAmount` int NOT NULL,
  `netAmount` int NOT NULL,
  `status` enum('PENDING','PAID','EXCLUDED') NOT NULL DEFAULT 'PENDING',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT `partner_commission_ledger_id` PRIMARY KEY (`id`),
  CONSTRAINT `partner_commission_order_uq` UNIQUE (`membershipOrderId`),
  KEY `partner_commission_partner_month_status_idx` (`partnerOpenId`,`paymentEnvironment`,`settlementMonth`,`status`),
  KEY `partner_commission_consumer_month_idx` (`consumerOpenId`,`settlementMonth`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- MariaDB storage required by authenticated Consumer inquiry, report, and closure APIs.
CREATE TABLE IF NOT EXISTS `consumer_support_inquiries` (
  `publicId` varchar(36) NOT NULL,
  `requesterOpenId` varchar(64) NOT NULL,
  `assignedOwnerOpenId` varchar(64) NULL,
  `category` enum('ACCOUNT','PAYMENT','COUPON','SAFETY','OTHER') NOT NULL,
  `subject` varchar(160) NOT NULL,
  `status` enum('OPEN','ANSWERED','CLOSED') NOT NULL DEFAULT 'OPEN',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`publicId`),
  KEY `consumer_support_inquiries_requester_updated_idx` (`requesterOpenId`,`updatedAt`),
  KEY `consumer_support_inquiries_owner_updated_idx` (`assignedOwnerOpenId`,`updatedAt`),
  KEY `consumer_support_inquiries_unassigned_idx` (`assignedOwnerOpenId`,`status`,`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `consumer_support_messages` (
  `publicId` varchar(36) NOT NULL,
  `inquiryPublicId` varchar(36) NOT NULL,
  `senderOpenId` varchar(64) NOT NULL,
  `senderKind` enum('consumer','owner') NOT NULL,
  `body` text NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`publicId`),
  KEY `consumer_support_messages_inquiry_created_idx` (`inquiryPublicId`,`createdAt`,`publicId`),
  KEY `consumer_support_messages_sender_created_idx` (`senderOpenId`,`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `consumer_reports` (
  `publicId` varchar(36) NOT NULL,
  `reporterOpenId` varchar(64) NOT NULL,
  `targetType` enum('community_post','user') NOT NULL,
  `targetId` varchar(64) NOT NULL,
  `category` enum('SPAM','ABUSE','FRAUD','INAPPROPRIATE','OTHER') NOT NULL,
  `details` text NULL,
  `idempotencyKey` varchar(128) NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`publicId`),
  UNIQUE KEY `consumer_reports_reporter_idempotency_uq` (`reporterOpenId`,`idempotencyKey`),
  KEY `consumer_reports_target_created_idx` (`targetType`,`targetId`,`createdAt`),
  KEY `consumer_reports_reporter_created_idx` (`reporterOpenId`,`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `consumer_account_closure` (
  `userOpenId` varchar(64) NOT NULL,
  `requestId` varchar(36) NOT NULL,
  `status` enum('REQUESTED','CANCELLED','READY_FOR_REVIEW') NOT NULL,
  `requestedAt` timestamp NOT NULL,
  `scheduledReviewAt` timestamp NOT NULL,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`userOpenId`),
  UNIQUE KEY `consumer_account_closure_request_uq` (`requestId`),
  KEY `consumer_account_closure_status_review_idx` (`status`,`scheduledReviewAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS `consumer_account_closure_events` (
  `eventId` varchar(36) NOT NULL,
  `userOpenId` varchar(64) NOT NULL,
  `requestId` varchar(36) NOT NULL,
  `fromStatus` enum('REQUESTED','CANCELLED','READY_FOR_REVIEW') NULL,
  `toStatus` enum('REQUESTED','CANCELLED','READY_FOR_REVIEW') NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`eventId`),
  KEY `consumer_account_closure_events_user_created_idx` (`userOpenId`,`createdAt`),
  KEY `consumer_account_closure_events_request_created_idx` (`requestId`,`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
--> statement-breakpoint
