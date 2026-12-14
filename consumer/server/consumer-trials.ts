import { and, asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { formatAdminRegionShortLabel, isAdminRegionCode } from "@tinkerbell/region-picker/regions";
import type { ApiErrorCode, ConsumerCouponMediaDto, ConsumerTrialCampaignDto } from "../shared/integration-contract";
import { businessAccounts, businessConversationMessages as conversationMessages, businessConversations as conversations, businessCoupons as coupons, consumerProfiles, businessStoreAssets as storeAssets, businessStoreSubscriptions as storeSubscriptions, businessStores as stores, businessTrialApplications as trialApplications, businessTrialCampaigns as trialCampaigns, users } from "../drizzle/schema";
import { decryptField, encryptField, newPublicId } from "../../merchant/server/business/security";
import { storageGetSignedUrl } from "../../merchant/server/storage";
import { calculateFreeCouponBenefitKrw, CONSUMER_NON_MEMBER_BENEFIT_LIMIT_KRW } from "../../shared/free-distribution-policy";
import { hasCouponIssueCapacity } from "../../shared/coupon-inventory";
import { couponTargetMatchesConsumerBrowseSelection, projectConsumerCouponTarget, readConsumerCouponTarget } from "./coupon-region-target";
import { getDb } from "./db";
import { isHalfHourTimeSlot, isValidTrialDate, trialCampaignMatchesConsumer, trialCampaignMatchesRegion } from "../../merchant/server/business/trial-eligibility";
import { CONTENT_POLICY_ERROR_MESSAGE, containsBlockedTerm } from "../../shared/content-policy";
import { deriveAdultRestricted } from "../../shared/coupon-lifecycle";

export class ConsumerTrialApiError extends Error {
  constructor(public status: number, public code: ApiErrorCode, message: string) {
    super(message);
    this.name = "ConsumerTrialApiError";
  }
}

export function assertConsumerTrialParticipantRole(role: string): void {
  if (role === "admin") {
    throw new ConsumerTrialApiError(403, "FORBIDDEN", "체험단 참여와 소통은 사업자와 소비자가 직접 진행합니다.");
  }
}

type TrialFeedInput = {
  userOpenId?: string;
  regionCodes?: string[];
  isVerifiedAdult?: boolean;
  isPremium?: boolean;
};

type TrialApplicationInput = {
  userOpenId: string;
  campaignPublicId: string;
  regionCodes?: string[];
  nickname?: string;
  reviewChannels: string[];
  preferredDate: string;
  preferredTime: string;
  preferredEndTime?: string;
  motivation: string;
  idempotencyKey: string;
  contactConsent?: boolean;
  contactNoticeVersion?: string;
  isVerifiedAdult?: boolean;
  isPremium?: boolean;
};

type TrialRow = {
  campaign: typeof trialCampaigns.$inferSelect;
  coupon: typeof coupons.$inferSelect;
  store: typeof stores.$inferSelect;
  account: typeof businessAccounts.$inferSelect;
  subscription: typeof storeSubscriptions.$inferSelect | null;
};

const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();
const channelLabels: Record<string, string> = {
  instagram: "인스타그램", blog: "블로그", youtube: "유튜브", tiktok: "틱톡",
};

function dbOrFail(db: Awaited<ReturnType<typeof getDb>>) {
  if (!db) throw new ConsumerTrialApiError(503, "SERVICE_UNAVAILABLE", "체험단 데이터베이스에 연결할 수 없습니다.");
  return db;
}

function dateKey(value: Date | string | null | undefined): string {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);
  return Number.isFinite(value.getTime()) ? value.toISOString().slice(0, 10) : "";
}

function todaySeoul(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const year = parts.find(part => part.type === "year")?.value;
  const month = parts.find(part => part.type === "month")?.value;
  const day = parts.find(part => part.type === "day")?.value;
  return year && month && day ? `${year}-${month}-${day}` : "";
}

function activeSubscription(subscription: TrialRow["subscription"], now = new Date()): boolean {
  return Boolean(subscription && subscription.status === "active"
    && subscription.currentPeriodStartedAt && subscription.currentPeriodStartedAt.getTime() <= now.getTime()
    && dateKey(subscription.currentPeriodEndsOn) >= todaySeoul(now));
}

function isBusinessManagedTrialCoupon(coupon: typeof coupons.$inferSelect): boolean {
  return coupon.couponType === "trial";
}

function couponBenefit(coupon: typeof coupons.$inferSelect): number | null {
  return calculateFreeCouponBenefitKrw(coupon.discountMode, coupon.discountValue, coupon.originalPrice);
}

function isCouponDateActive(coupon: typeof coupons.$inferSelect, now = new Date()): boolean {
  const today = todaySeoul(now);
  return dateKey(coupon.startsOn) <= today && dateKey(coupon.endsOn) >= today;
}

function isCampaignOpenForApplications(row: TrialRow, now = new Date()): boolean {
  return row.campaign.status === "open"
    && row.campaign.selectedCount < row.campaign.recruitmentGoal
    && (!row.campaign.applicationEndsOn || dateKey(row.campaign.applicationEndsOn) >= todaySeoul(now))
    && row.coupon.couponType === "trial"
    && row.coupon.status === "active"
    && isCouponDateActive(row.coupon, now)
    && row.coupon.redeemedCount < row.coupon.quantity
    && hasCouponIssueCapacity(row.coupon)
    && isBusinessManagedTrialCoupon(row.coupon)
    && row.account.verificationStatus === "verified"
    && row.store.isActive
    && row.store.operatingStatus !== "closed"
    && activeSubscription(row.subscription, now);
}

function profileMatchesCoupon(coupon: typeof coupons.$inferSelect, profile: typeof consumerProfiles.$inferSelect | null): boolean {
  if (!profile) return coupon.targetGender === "all" && (!Array.isArray(coupon.targetAges) || coupon.targetAges.length === 0 || coupon.targetAges.includes("all"));
  if (coupon.targetGender !== "all" && coupon.targetGender !== profile.gender) return false;
  const ages = Array.isArray(coupon.targetAges) ? coupon.targetAges : [];
  return ages.length === 0 || ages.includes("all") || ages.includes(profile.ageBand ?? "");
}

async function loadTrialRows(db: NonNullable<Awaited<ReturnType<typeof getDb>>>): Promise<TrialRow[]> {
  return db.select({ campaign: trialCampaigns, coupon: coupons, store: stores, account: businessAccounts, subscription: storeSubscriptions })
    .from(trialCampaigns)
    .innerJoin(coupons, eq(trialCampaigns.couponId, coupons.id))
    .innerJoin(stores, and(eq(trialCampaigns.storeId, stores.id), eq(coupons.storeId, stores.id)))
    .innerJoin(businessAccounts, and(eq(trialCampaigns.accountId, businessAccounts.id), eq(coupons.accountId, businessAccounts.id)))
    .leftJoin(storeSubscriptions, eq(storeSubscriptions.storeId, stores.id))
    .where(eq(trialCampaigns.status, "open"));
}

async function signedAssetUrl(key: string): Promise<string> {
  const cached = signedUrlCache.get(key);
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.url;
  const url = await storageGetSignedUrl(key);
  signedUrlCache.set(key, { url, expiresAt: Date.now() + 50 * 60_000 });
  return url;
}

function safeRegionLabel(store: typeof stores.$inferSelect): string {
  try {
    const label = formatAdminRegionShortLabel(store.dongCode);
    if (label) return label;
  } catch { /* Use only the administrative region label as a safe fallback. */ }
  return [store.province, store.district, store.dong].filter(Boolean).join(" ");
}

async function projectCampaignRows(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  rows: TrialRow[],
): Promise<ConsumerTrialCampaignDto[]> {
  if (!rows.length) return [];
  const storeIds = [...new Set(rows.map(row => row.store.id))];
  const assets = await db.select().from(storeAssets).where(and(inArray(storeAssets.storeId, storeIds), isNull(storeAssets.deletedAt)))
    .orderBy(asc(storeAssets.displayOrder), asc(storeAssets.createdAt));
  const assetsByStore = new Map<number, typeof assets>();
  for (const asset of assets) {
    const storeId = asset.storeId;
    if (!storeId) continue;
    const group = assetsByStore.get(storeId) ?? [];
    group.push(asset);
    assetsByStore.set(storeId, group);
  }
  const campaignIds = rows.map(row => row.campaign.id);
  const applicationCounts = await db.select({ campaignId: trialApplications.campaignId, count: sql<number>`count(*)` })
    .from(trialApplications).where(inArray(trialApplications.campaignId, campaignIds)).groupBy(trialApplications.campaignId);
  const countByCampaign = new Map(applicationCounts.map(row => [row.campaignId, Number(row.count)]));

  return Promise.all(rows.map(async ({ campaign, coupon, store }) => {
    const selectedMediaIds = Array.isArray(coupon.mediaAssetPublicIds) ? coupon.mediaAssetPublicIds : [];
    const storeAssetsForStore = assetsByStore.get(store.id) ?? [];
    const mediaAssets = storeAssetsForStore.filter(asset => selectedMediaIds.includes(asset.publicId)
      && (asset.assetType === "coupon_image" || asset.assetType === "coupon_video"));
    const storePhoto = storeAssetsForStore.find(asset => asset.assetType === "store_photo" && asset.isPrimary)
      ?? storeAssetsForStore.find(asset => asset.assetType === "store_photo");
    const mediaItems = await Promise.all(mediaAssets.map(async asset => ({
      id: asset.publicId,
      kind: asset.assetType === "coupon_video" || asset.mimeType.startsWith("video/") ? "video" as const : "image" as const,
      name: asset.assetType === "coupon_video" || asset.mimeType.startsWith("video/") ? "체험단 동영상" : "체험단 사진",
      url: await signedAssetUrl(asset.storageKey),
    } satisfies ConsumerCouponMediaDto)));
    const imageItems = mediaItems.filter(item => item.kind === "image");
    const videoItem = mediaItems.find(item => item.kind === "video");
    const storeImageUrl = storePhoto ? await signedAssetUrl(storePhoto.storageKey) : undefined;
    const campaignTargetRegionCodes = Array.isArray(campaign.targetRegionCodes)
      ? campaign.targetRegionCodes.filter((code): code is string => typeof code === "string" && isAdminRegionCode(code))
      : [];
    const couponTarget = readConsumerCouponTarget(coupon.targetRegions, undefined, coupon.couponType, store.dongCode);
    const couponTargetProjection = couponTarget ? projectConsumerCouponTarget(couponTarget) : undefined;
    const targetRegionCodes = campaignTargetRegionCodes.length
      ? campaignTargetRegionCodes
      : couponTargetProjection?.targetRegionCodes.filter(isAdminRegionCode) ?? [];
    return {
      id: campaign.publicId,
      storePublicId: store.publicId,
      store_name: store.name,
      store_category: store.category,
      title: campaign.title,
      benefit: coupon.serviceGift.trim() || coupon.title,
      mission: coupon.description,
      recruitment_goal: campaign.recruitmentGoal,
      applicants_count: countByCampaign.get(campaign.id) ?? 0,
      required_gender: campaign.requiredGender,
      required_age_bands: campaign.requiredAgeBands,
      minor_restricted: deriveAdultRestricted(store.category, campaign.minorRestricted || coupon.minorRestricted) || coupon.isAdultOnly,
      target_scope: campaignTargetRegionCodes.length ? "dong" : couponTargetProjection?.targetScope ?? "nationwide",
      target_area_level: campaignTargetRegionCodes.length ? null : couponTargetProjection?.targetAreaLevel ?? null,
      target_district_code: campaignTargetRegionCodes.length ? null : couponTargetProjection?.targetDistrictCode ?? null,
      target_dong_codes: campaignTargetRegionCodes.length ? campaignTargetRegionCodes : couponTargetProjection?.targetDongCodes ?? [],
      target_region_codes: targetRegionCodes,
      review_channels: campaign.reviewChannels,
      status: "open",
      application_ends_on: campaign.applicationEndsOn ? dateKey(campaign.applicationEndsOn) : null,
      address: safeRegionLabel(store),
      store_region_code: isAdminRegionCode(store.dongCode) ? store.dongCode : undefined,
      image_url: imageItems[0]?.url ?? storeImageUrl,
      images: imageItems.map(item => item.url),
      media_url: videoItem?.url,
      store_image_url: storeImageUrl,
      video_url: videoItem?.url,
      media_type: videoItem ? (imageItems.length ? "mixed" : "video") : imageItems.length ? "image" : undefined,
      media_items: mediaItems,
    };
  }));
}

export async function listConsumerTrialCampaigns(input: TrialFeedInput): Promise<ConsumerTrialCampaignDto[]> {
  const db = dbOrFail(await getDb());
  const user = input.userOpenId ? await db.select({ id: users.id, role: users.role }).from(users).where(eq(users.openId, input.userOpenId)).limit(1).then(rows => rows[0]) : undefined;
  if (user) assertConsumerTrialParticipantRole(user.role);
  const profile = user ? await db.select().from(consumerProfiles).where(eq(consumerProfiles.userId, user.id)).limit(1).then(rows => rows[0] ?? null) : null;
  // Region-scoped campaigns are visible only for the region the consumer explicitly selected.
  const selectedRegionCodes = input.regionCodes ?? [];
  const rows = await loadTrialRows(db);
  const visible = rows.filter(row => {
    if (!isCampaignOpenForApplications(row)) return false;
    const adultOnly = deriveAdultRestricted(row.store.category, row.campaign.minorRestricted || row.coupon.minorRestricted) || row.coupon.isAdultOnly;
    if (adultOnly && input.isVerifiedAdult !== true) return false;
    if (profile && !trialCampaignMatchesConsumer(row.campaign, profile, input.isVerifiedAdult === true)) return false;
    if (!profile && !trialCampaignMatchesConsumer(row.campaign, null, input.isVerifiedAdult === true)) return false;
    if (!profileMatchesCoupon(row.coupon, profile)) return false;
    if (couponBenefit(row.coupon) !== null && couponBenefit(row.coupon)! > CONSUMER_NON_MEMBER_BENEFIT_LIMIT_KRW && input.isPremium !== true) return false;
    if (!trialCampaignMatchesRegion(row.campaign.targetRegionCodes ?? [], selectedRegionCodes)) return false;
    const target = readConsumerCouponTarget(row.coupon.targetRegions, undefined, row.coupon.couponType, row.store.dongCode);
    if (!target || !couponTargetMatchesConsumerBrowseSelection(target, row.coupon.couponType, row.store.dongCode, selectedRegionCodes)) return false;
    return true;
  });
  return projectCampaignRows(db, visible.slice(0, 100));
}

function assertApplicationInput(input: TrialApplicationInput) {
  if (!input.userOpenId || input.userOpenId === "anonymous") throw new ConsumerTrialApiError(401, "AUTH_REQUIRED", "로그인 후 체험단에 지원할 수 있습니다.");
  if (!input.idempotencyKey || input.idempotencyKey.trim().length < 8 || input.idempotencyKey.length > 128) {
    throw new ConsumerTrialApiError(400, "VALIDATION_ERROR", "지원 요청 식별값을 확인해 주세요.");
  }
  if (!input.reviewChannels.length || input.reviewChannels.length > 4 || input.reviewChannels.some(channel => !/^[a-z][a-z0-9_-]{0,39}$/.test(channel))) {
    throw new ConsumerTrialApiError(400, "VALIDATION_ERROR", "지원 채널을 다시 선택해 주세요.");
  }
  if (!isValidTrialDate(input.preferredDate) || !isHalfHourTimeSlot(input.preferredTime)
    || (input.preferredEndTime && (!isHalfHourTimeSlot(input.preferredEndTime) || input.preferredEndTime <= input.preferredTime))) {
    throw new ConsumerTrialApiError(400, "VALIDATION_ERROR", "방문 날짜와 30분 단위 시간을 확인해 주세요.");
  }
  if (!input.motivation.trim() || input.motivation.trim().length > 3000) {
    throw new ConsumerTrialApiError(400, "VALIDATION_ERROR", "지원 각오는 1~3,000자 이내로 입력해 주세요.");
  }
}

async function currentUser(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, userOpenId: string) {
  const [user] = await db.select({ id: users.id, openId: users.openId, role: users.role }).from(users).where(eq(users.openId, userOpenId)).limit(1);
  if (!user) throw new ConsumerTrialApiError(401, "AUTH_REQUIRED", "로그인 후 이용해 주세요.");
  assertConsumerTrialParticipantRole(user.role);
  return user;
}

async function projectMyApplication(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  userId: number,
  applicationPublicId: string,
) {
  const [row] = await db.select({ application: trialApplications, campaign: trialCampaigns, store: stores, conversation: conversations })
    .from(trialApplications)
    .innerJoin(trialCampaigns, eq(trialApplications.campaignId, trialCampaigns.id))
    .innerJoin(stores, eq(trialApplications.storeId, stores.id))
    .leftJoin(conversations, eq(conversations.trialApplicationId, trialApplications.id))
    .where(and(eq(trialApplications.publicId, applicationPublicId), eq(trialApplications.consumerUserId, userId))).limit(1);
  if (!row) throw new ConsumerTrialApiError(404, "NOT_FOUND", "체험단 지원 내역을 찾을 수 없습니다.");
  const app = row.application;
  return {
    publicId: app.publicId,
    campaignPublicId: row.campaign.publicId,
    campaignTitle: row.campaign.title,
    storePublicId: row.store.publicId,
    storeName: row.store.name,
    nickname: app.nickname,
    channels: app.reviewChannels.map(channel => channelLabels[channel] ?? channel),
    preferredDate: dateKey(app.preferredDate),
    preferredTime: app.preferredTime ?? "",
    preferredEndTime: app.preferredEndTime,
    motivation: decryptField(app.motivationCiphertext) ?? "",
    status: app.status,
    chatPublicId: row.conversation?.publicId ?? null,
    createdAt: app.createdAt.toISOString(),
    reviewedAt: app.reviewedAt?.toISOString() ?? null,
  };
}

export async function listMyConsumerTrialApplications(userOpenId: string) {
  const db = dbOrFail(await getDb());
  const user = await currentUser(db, userOpenId);
  const rows = await db.select({ publicId: trialApplications.publicId }).from(trialApplications)
    .where(eq(trialApplications.consumerUserId, user.id)).orderBy(desc(trialApplications.createdAt));
  return Promise.all(rows.map(row => projectMyApplication(db, user.id, row.publicId)));
}

export async function submitConsumerTrialApplication(input: TrialApplicationInput) {
  assertApplicationInput(input);
  const db = dbOrFail(await getDb());
  const user = await currentUser(db, input.userOpenId);
  const rows = await loadTrialRows(db);
  const row = rows.find(item => item.campaign.publicId === input.campaignPublicId);
  if (!row || !isCampaignOpenForApplications(row)) throw new ConsumerTrialApiError(404, "NOT_FOUND", "현재 지원할 수 없는 체험단입니다.");
  const [profile] = await db.select().from(consumerProfiles).where(eq(consumerProfiles.userId, user.id)).limit(1);
  if (!profile) throw new ConsumerTrialApiError(400, "VALIDATION_ERROR", "체험단 지원 전에 성별·연령 정보를 등록해 주세요.");
  if (input.contactConsent && (!profile.phoneCiphertext || !profile.phoneVerifiedAt
    || input.contactNoticeVersion !== "trial-contact-v1")) {
    throw new ConsumerTrialApiError(400, "VALIDATION_ERROR", "휴대전화 본인인증 후 연락처 제공에 동의할 수 있습니다.");
  }
  const adultOnly = deriveAdultRestricted(row.store.category, row.campaign.minorRestricted || row.coupon.minorRestricted) || row.coupon.isAdultOnly;
  if (adultOnly && input.isVerifiedAdult !== true) throw new ConsumerTrialApiError(403, "AGE_RESTRICTED", "성인 본인인증이 확인된 계정만 지원할 수 있습니다.");
  if (!trialCampaignMatchesConsumer(row.campaign, profile, input.isVerifiedAdult === true)
    || !profileMatchesCoupon(row.coupon, profile)) {
    throw new ConsumerTrialApiError(403, "AGE_RESTRICTED", "체험단 모집의 연령 또는 성별 조건에 맞지 않습니다.");
  }
  const selectedRegionCodes = input.regionCodes ?? [];
  if (!trialCampaignMatchesRegion(row.campaign.targetRegionCodes ?? [], selectedRegionCodes)) {
    throw new ConsumerTrialApiError(404, "NOT_FOUND", "선택한 지역에서 모집 중인 체험단을 찾을 수 없습니다.");
  }
  const target = readConsumerCouponTarget(row.coupon.targetRegions, undefined, row.coupon.couponType, row.store.dongCode);
  if (!target || !couponTargetMatchesConsumerBrowseSelection(target, row.coupon.couponType, row.store.dongCode, selectedRegionCodes)) {
    throw new ConsumerTrialApiError(404, "NOT_FOUND", "선택한 지역에서 모집 중인 체험단을 찾을 수 없습니다.");
  }
  const savings = couponBenefit(row.coupon);
  if (savings !== null && savings > CONSUMER_NON_MEMBER_BENEFIT_LIMIT_KRW && input.isPremium !== true) {
    throw new ConsumerTrialApiError(409, "MEMBER_ONLY", "정회원 전용 체험단입니다.");
  }
  if (input.reviewChannels.some(channel => !row.campaign.reviewChannels.includes(channel))) {
    throw new ConsumerTrialApiError(400, "VALIDATION_ERROR", "모집에서 허용한 채널만 선택할 수 있습니다.");
  }
  const [existing] = await db.select().from(trialApplications).where(and(
    eq(trialApplications.campaignId, row.campaign.id), eq(trialApplications.consumerUserId, user.id),
  )).limit(1);
  if (existing) return projectMyApplication(db, user.id, existing.publicId);

  const applicationPublicId = newPublicId();
  const nickname = input.nickname?.trim().slice(0, 80) || "체험단 신청자";
  try {
    await db.transaction(async tx => {
      const [locked] = await tx.select().from(trialCampaigns).where(eq(trialCampaigns.id, row.campaign.id)).limit(1).for("update");
      if (!locked || locked.status !== "open" || locked.selectedCount >= locked.recruitmentGoal) {
        throw new ConsumerTrialApiError(409, "SOLD_OUT", "모집 인원이 마감되었습니다.");
      }
      await tx.insert(trialApplications).values({
        publicId: applicationPublicId,
        accountId: locked.accountId,
        storeId: locked.storeId,
        campaignId: locked.id,
        consumerUserId: user.id,
        nickname,
        phoneCiphertext: input.contactConsent ? profile.phoneCiphertext : null,
        contactConsentAt: input.contactConsent ? new Date() : null,
        contactNoticeVersion: input.contactConsent ? "trial-contact-v1" : null,
        preferredDate: new Date(`${input.preferredDate}T00:00:00.000Z`),
        preferredTime: input.preferredTime,
        preferredEndTime: input.preferredEndTime ?? null,
        reviewChannels: input.reviewChannels,
        motivationCiphertext: encryptField(input.motivation.trim()),
        status: "pending",
        idempotencyKey: input.idempotencyKey,
      });
    });
  } catch (error) {
    if (error instanceof ConsumerTrialApiError) throw error;
    if ((error as { code?: string })?.code === "ER_DUP_ENTRY") {
      const [replay] = await db.select().from(trialApplications).where(and(
        eq(trialApplications.campaignId, row.campaign.id), eq(trialApplications.consumerUserId, user.id),
      )).limit(1);
      if (replay) return projectMyApplication(db, user.id, replay.publicId);
    }
    throw error;
  }
  return projectMyApplication(db, user.id, applicationPublicId);
}

async function ownedActiveTrialApplication(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, userId: number, applicationPublicId: string) {
  const [row] = await db.select({ application: trialApplications, campaign: trialCampaigns, store: stores })
    .from(trialApplications).innerJoin(trialCampaigns, eq(trialApplications.campaignId, trialCampaigns.id))
    .innerJoin(stores, eq(trialApplications.storeId, stores.id))
    .where(and(eq(trialApplications.publicId, applicationPublicId), eq(trialApplications.consumerUserId, userId))).limit(1);
  if (!row) throw new ConsumerTrialApiError(404, "NOT_FOUND", "체험단 지원 내역을 찾을 수 없습니다.");
  if (row.application.status !== "selected" && row.application.status !== "visited") {
    throw new ConsumerTrialApiError(400, "INVALID_STATUS", "선정된 체험단은 방문 완료 후에도 해당 매장과의 대화를 이용할 수 있습니다.");
  }
  return row;
}

export async function listConsumerTrialChatMessages(userOpenId: string, applicationPublicId: string) {
  const db = dbOrFail(await getDb());
  const user = await currentUser(db, userOpenId);
  const row = await ownedActiveTrialApplication(db, user.id, applicationPublicId);
  const [conversation] = await db.select().from(conversations).where(eq(conversations.trialApplicationId, row.application.id)).limit(1);
  if (!conversation) return [];
  const messages = await db.select().from(conversationMessages).where(eq(conversationMessages.conversationId, conversation.id))
    .orderBy(asc(conversationMessages.createdAt), asc(conversationMessages.id)).limit(100);
  return messages.map(message => ({
    publicId: message.publicId,
    applicationPublicId,
    senderRole: message.senderKind,
    senderName: message.senderKind === "consumer" ? row.application.nickname : row.store.name,
    text: decryptField(message.bodyCiphertext) ?? "",
    createdAt: message.createdAt.toISOString(),
  }));
}

export async function sendConsumerTrialChatMessage(input: {
  userOpenId: string;
  applicationPublicId: string;
  text: string;
  idempotencyKey: string;
}) {
  const text = input.text.trim();
  if (!text || text.length > 4000) throw new ConsumerTrialApiError(400, "VALIDATION_ERROR", "메시지는 1~4,000자로 입력해 주세요.");
  if (containsBlockedTerm(text)) throw new ConsumerTrialApiError(400, "VALIDATION_ERROR", CONTENT_POLICY_ERROR_MESSAGE);
  if (!input.idempotencyKey || input.idempotencyKey.trim().length < 8) throw new ConsumerTrialApiError(400, "VALIDATION_ERROR", "메시지 요청 식별값을 확인해 주세요.");
  const db = dbOrFail(await getDb());
  const user = await currentUser(db, input.userOpenId);
  const row = await ownedActiveTrialApplication(db, user.id, input.applicationPublicId);
  const idempotencyKey = `consumer:${input.applicationPublicId}:${input.idempotencyKey}`.slice(0, 128);
  let response: { publicId: string; applicationPublicId: string; senderRole: "consumer"; senderName: string; text: string; createdAt: string } | undefined;
  await db.transaction(async tx => {
    const [existingConversation] = await tx.select().from(conversations).where(eq(conversations.trialApplicationId, row.application.id)).limit(1).for("update");
    let conversation = existingConversation;
    if (!conversation) {
      const conversationPublicId = newPublicId();
      try {
        await tx.insert(conversations).values({
          publicId: conversationPublicId,
          accountId: row.campaign.accountId,
          storeId: row.store.id,
          bookingId: null,
          trialApplicationId: row.application.id,
          consumerUserId: user.id,
        });
      } catch (error) {
        if ((error as { code?: string })?.code !== "ER_DUP_ENTRY") throw error;
      }
      const [created] = await tx.select().from(conversations).where(eq(conversations.trialApplicationId, row.application.id)).limit(1).for("update");
      if (!created) throw new ConsumerTrialApiError(503, "SERVICE_UNAVAILABLE", "체험단 대화방을 준비할 수 없습니다.");
      conversation = created;
    }
    const [duplicate] = await tx.select().from(conversationMessages).where(and(
      eq(conversationMessages.conversationId, conversation.id), eq(conversationMessages.idempotencyKey, idempotencyKey),
    )).limit(1);
    if (duplicate) {
      response = { publicId: duplicate.publicId, applicationPublicId: input.applicationPublicId, senderRole: "consumer", senderName: row.application.nickname, text: decryptField(duplicate.bodyCiphertext) ?? "", createdAt: duplicate.createdAt.toISOString() };
      return;
    }
    const messagePublicId = newPublicId();
    const createdAt = new Date();
    await tx.insert(conversationMessages).values({
      publicId: messagePublicId,
      conversationId: conversation.id,
      senderUserId: user.id,
      senderKind: "consumer",
      bodyCiphertext: encryptField(text)!,
      idempotencyKey,
      createdAt,
    });
    await tx.update(conversations).set({ updatedAt: createdAt }).where(eq(conversations.id, conversation.id));
    response = { publicId: messagePublicId, applicationPublicId: input.applicationPublicId, senderRole: "consumer", senderName: row.application.nickname, text, createdAt: createdAt.toISOString() };
  });
  if (!response) throw new ConsumerTrialApiError(503, "SERVICE_UNAVAILABLE", "메시지를 저장하지 못했습니다.");
  return response;
}
