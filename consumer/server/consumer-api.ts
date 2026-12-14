import express, { type Request, type Response } from "express";
import { randomUUID, timingSafeEqual } from "node:crypto";
import type { ApiErrorCode, ClaimCouponRequest, ConsumerCouponDto, ConsumerTrialCampaignDto, CreateOrderRequest, CreateReservationRequest, UsageType, UseUserCouponRequest, UserCouponDto } from "../shared/integration-contract";
import { normalizeStoreCategory, normalizeStoreSubcategory } from "../../shared/store-category";
import { createDevelopmentRepository, RepositoryError } from "./consumer-repository";
import { createConsumerDbRepository } from "./consumer-db-repository";
import { createSharedBusinessCouponRepository } from "./shared-business-coupon-repository";
import { selectCouponRepositoryMode } from "./coupon-repository-mode";
import { getConsumerSubscription, getDb, listConsumerAppNotifications, markConsumerAppNotificationRead } from "./db";
import { isVerifiedAdultPhoneUser, isVerifiedMinorPhoneUser } from "./identity-verification";
import { sdk } from "./_core/sdk";
import { CONTENT_POLICY_ERROR_MESSAGE, containsBlockedTerm } from "../../shared/content-policy";
import { formatAdminRegionShortLabel, isAdminRegionCode, isAdminRegionTargetCode, parseConsumerBrowseRegionCodes } from "@tinkerbell/region-picker/regions";
import { addSharedQuantity, claimSharedCoupon, createSharedDraft, getSharedCoupon, listMerchantCoupons, listSharedActive, listSharedWallet, publishSharedCoupon, redeemSharedIssueForStore, setSharedCouponStatus, updateSharedCoupon } from "./shared-coupons";
import { parseBusinessCouponRegionTarget, parseBusinessCouponTarget, projectConsumerCouponTarget, readConsumerCouponRegionTarget, readConsumerCouponTarget } from "./coupon-region-target";
import { ConsumerTrialApiError, listConsumerTrialCampaigns, listConsumerTrialChatMessages, listMyConsumerTrialApplications, sendConsumerTrialChatMessage, submitConsumerTrialApplication } from "./consumer-trials";
import { stagingAudienceForHost } from "../../shared/staging-host-policy";
import { isVerifiedPhoneIdentityAllowedForRequest } from "../../server/staging/runtime";
import { decideConsumerRestStagingAccess } from "../../server/staging/rest-boundary-policy";
import { emitBusinessDomainEvent, subscribeBusinessDomainEvents } from "../../server/_core/domain-events";
import { hasAdminFreeMembership } from "./admin-benefits";

const USER_HEADER = "x-user-id";
type ConsumerRequest = Request & { authenticatedUserId?: string };
const developmentRepository = createDevelopmentRepository();
const dbRepository = createConsumerDbRepository();
const sharedCouponRepository = createSharedBusinessCouponRepository();
class ServiceUnavailableError extends Error {
  constructor() { super("Consumer persistence is unavailable"); this.name = "ServiceUnavailableError"; }
}
const isProduction = () => process.env.NODE_ENV === "production";
const serviceUnavailableMessage = "서비스를 일시적으로 사용할 수 없습니다.";
const requirePreviewSharedStore = () => { if (isProduction()) throw new ServiceUnavailableError(); };
function isPersistentCouponMode() {
  const mode = selectCouponRepositoryMode(process.env);
  if (mode === "unavailable") throw new ServiceUnavailableError();
  return mode === "mariadb";
}
async function getRepository() {
  if (!isProduction()) return developmentRepository;
  try {
    if (!(await getDb())) throw new ServiceUnavailableError();
  } catch (error) {
    if (error instanceof ServiceUnavailableError) throw error;
    throw new ServiceUnavailableError();
  }
  return dbRepository;
}
async function getCouponRepository() {
  if (!isPersistentCouponMode()) return developmentRepository;
  try {
    if (!(await getDb())) throw new ServiceUnavailableError();
  } catch (error) {
    if (error instanceof ServiceUnavailableError) throw error;
    throw new ServiceUnavailableError();
  }
  return sharedCouponRepository;
}
async function getMariaDbCouponRepository() {
  try {
    if (!(await getDb())) throw new ServiceUnavailableError();
  } catch (error) {
    if (error instanceof ServiceUnavailableError) throw error;
    throw new ServiceUnavailableError();
  }
  return sharedCouponRepository;
}
async function getMariaDbConsumerRepository() {
  try {
    if (!(await getDb())) throw new ServiceUnavailableError();
  } catch (error) {
    if (error instanceof ServiceUnavailableError) throw error;
    throw new ServiceUnavailableError();
  }
  return dbRepository;
}
const notifySharedChange = (action: string, couponId: string, storeId?: string, entity: "coupon" | "wallet" | "review" | "booking" = "coupon") => emitBusinessDomainEvent({
  entity, action, couponPublicId: couponId, storePublicId: storeId,
});
const privateLocationKeys = new Set(["latitude", "longitude", "lat", "lng", "radius", "radiuskm", "searchradiuskm", "targetradiuskm", "distance", "distancem", "distancekm", "walkingtime", "walktime", "walkminutes", "coordinates", "coordinate", "coords", "gps", "geolocation"]);
function withoutConsumerLocation(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutConsumerLocation);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value as Record<string, unknown>)
    .filter(([key]) => !privateLocationKeys.has(key.replace(/[_-]/g, "").toLowerCase()))
    .map(([key, item]) => [key, withoutConsumerLocation(item)]));
}
function containsConsumerLocation(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(containsConsumerLocation);
  if (!value || typeof value !== "object") return false;
  return Object.entries(value as Record<string, unknown>).some(([key, item]) =>
    privateLocationKeys.has(key.replace(/[_-]/g, "").toLowerCase()) || containsConsumerLocation(item));
}
export const sharedCouponFeed = (coupon: ReturnType<typeof getSharedCoupon>) => {
  if (!coupon) return null;
  const safeCoupon = withoutConsumerLocation(coupon) as typeof coupon;
  const couponType = coupon.couponType ?? coupon.metadata.couponType;
  const storeDongCode = coupon.metadata.storeDongCode ?? objectRecord(coupon.store_metadata).dongCode;
  const target = readConsumerCouponTarget(coupon.metadata.couponRegionTarget, coupon.metadata.targetRegionCodes ?? coupon.metadata.districts, couponType, storeDongCode);
  if (!target) return null;
  const projected = projectConsumerCouponTarget(target);
  return {
    ...safeCoupon,
    issue_ends_at: coupon.ends_at,
    download_count: coupon.downloaded_count,
    coupon_type: couponType,
    storeDongCode,
    store_metadata: { ...safeCoupon.store_metadata, ...(storeDongCode ? { dongCode: storeDongCode } : {}) },
    metadata: { ...safeCoupon.metadata, ...projected, couponType, storeDongCode, couponRegionTarget: target, targetRegionCodes: projected.targetRegionCodes },
  };
};

export function serializeConsumerCouponFeedItem(coupon: ConsumerCouponDto) {
  return {
    id: coupon.couponId, store_id: coupon.merchantId, store_name: coupon.branchName, merchant_name: coupon.merchantName,
    store_metadata: { branchName: coupon.branchName, address: coupon.storeAddress, regionCode: coupon.storeRegionCode, regionLabel: coupon.storeRegionLabel, dongCode: coupon.storeDongCode, phone: coupon.phone, businessHours: coupon.businessHours, regularClosedDay: coupon.closedDay },
    title: coupon.title, description: "", terms: "매장 결제 시 쿠폰을 보여주세요.", campaign_kind: "standard", coupon_type: coupon.couponType, storeDongCode: coupon.storeDongCode,
    metadata: { usageModes: coupon.usageType === "PICKUP" ? ["pickup"] : ["visit"], discountRate: coupon.discountRate, targetMode: "region", couponType: coupon.couponType, storeDongCode: coupon.storeDongCode, couponRegionTarget: { targetMode: "region", targetScope: coupon.targetScope, targetAreaLevel: coupon.targetAreaLevel, targetDistrictCode: coupon.targetDistrictCode, targetDongCodes: coupon.targetDongCodes }, targetRegionCodes: coupon.targetRegionCodes },
    discount_type: coupon.discountRate >= 100 ? "free" : "percent", discount_value: coupon.discountRate, original_price: coupon.originalPrice, discounted_price: coupon.discountPrice,
    // `quantity` remains the legacy alias for currently available inventory.
    quantity: coupon.remainingQuantity, total_quantity: coupon.totalQuantity, totalQuantity: coupon.totalQuantity,
    issued_count: coupon.downloadCount ?? 0, remaining_quantity: coupon.remainingQuantity, download_count: coupon.downloadCount ?? 0, issue_ends_at: coupon.issueEndsAt,
  };
}
const router = express.Router();

// Resolve the OAuth session once per consumer request. The development header
// fallback remains available only for the local preview and is ignored in production.
router.use(async (req, res, next) => {
  let authenticatedUserId: string | undefined;
  try {
    const user = await sdk.authenticateRequest(req);
    authenticatedUserId = user.openId;
    (req as ConsumerRequest).authenticatedUserId = authenticatedUserId;
  } catch {
    // Public preview can continue with its temporary identity; production is
    // rejected by userId() before any coupon or reservation is mutated.
  }
  const host = req.get("host")?.split(",")[0]?.trim()
    || req.get("x-forwarded-host")?.split(",")[0]?.trim()
    || null;
  const audience = stagingAudienceForHost(host);
  let hasVerifiedPhoneSession = false;
  if (audience === "consumer" && authenticatedUserId) {
    try {
      hasVerifiedPhoneSession = await isVerifiedPhoneIdentityAllowedForRequest(authenticatedUserId, host);
    } catch {
      hasVerifiedPhoneSession = false;
    }
  }
  const stagingAccess = decideConsumerRestStagingAccess(host, hasVerifiedPhoneSession);
  if (!stagingAccess.allowed) {
    return res.status(stagingAccess.status).json({
      error: {
        code: stagingAccess.status === 401 ? "AUTH_REQUIRED" : "NOT_FOUND",
        message: stagingAccess.status === 401 ? "휴대폰 본인확인을 완료해 주세요." : "이 앱에서 사용할 수 없는 API입니다.",
      },
    });
  }
  next();
});
const userId = (req: Request) => {
  const authenticatedUserId = (req as ConsumerRequest).authenticatedUserId;
  if (authenticatedUserId) return authenticatedUserId;
  if (process.env.NODE_ENV !== "development") throw new RepositoryError("AUTH_REQUIRED", "로그인 후 이용해 주세요.");
  return req.header(USER_HEADER) ?? "demo-user-1";
};
const authenticatedOpenId = (req: Request) => {
  const openId = (req as ConsumerRequest).authenticatedUserId;
  if (!openId || openId.length > 64) throw new RepositoryError("AUTH_REQUIRED", "로그인 후 이용해 주세요.");
  return openId;
};
const favoritePublicId = (value: string) => {
  if (!/^[A-Za-z0-9_-]{1,36}$/.test(value)) throw new RepositoryError("VALIDATION_ERROR", "유효한 공개 ID가 아닙니다.");
  return value;
};
const optionalUserId = (req: Request) => {
  const authenticatedUserId = (req as ConsumerRequest).authenticatedUserId;
  if (authenticatedUserId) return authenticatedUserId;
  return process.env.NODE_ENV === "development" ? req.header(USER_HEADER) ?? "demo-user-1" : "anonymous";
};
const isVerifiedAdultUser = (subject: string) => isVerifiedAdultPhoneUser(subject);
const isVerifiedMinorUser = (subject: string) => isVerifiedMinorPhoneUser(subject);
const hasActiveSubscription = async (subject: string) => {
  const subscription = await getConsumerSubscription(subject);
  return subscription?.status === "ACTIVE" && Boolean(subscription.currentPeriodEnd && subscription.currentPeriodEnd.getTime() > Date.now());
};
const isPremiumRequest = async (_req: Request, subject: string) => (await hasActiveSubscription(subject)) || (await hasAdminFreeMembership(subject));
const sameSecret = (provided: string, expected: string) => {
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
};
const assertMerchantStoreAccess = (req: Request, storeId: string) => {
  if (process.env.NODE_ENV !== "production") {
    const assertedStoreId = req.header("x-merchant-store-id");
    if (assertedStoreId && assertedStoreId !== storeId) throw new RepositoryError("AUTH_REQUIRED", "요청한 매장 권한이 없습니다.");
    return;
  }
  const expectedSecret = process.env.TINKERBELL_MERCHANT_API_SECRET;
  const suppliedSecret = req.header("x-merchant-api-secret");
  if (!expectedSecret || !suppliedSecret || req.header("x-merchant-store-id") !== storeId || !sameSecret(suppliedSecret, expectedSecret)) {
    throw new RepositoryError("AUTH_REQUIRED", "사업자 매장 인증이 필요합니다.");
  }
};
const assertStorePin = (storeId: string, pin: unknown) => {
  let pinMap: Record<string, unknown> = {};
  try { pinMap = JSON.parse(process.env.TINKERBELL_STORE_PIN_MAP ?? "{}") as Record<string, unknown>; } catch { pinMap = {}; }
  const expectedPin = pinMap[storeId];
  if (typeof expectedPin !== "string" || !/^\d{4}$/.test(expectedPin)) throw new RepositoryError("AUTH_REQUIRED", "매장 PIN이 서버에 안전하게 설정되지 않았습니다.");
  if (typeof pin !== "string" || !/^\d{4}$/.test(pin) || !sameSecret(pin, expectedPin)) throw new RepositoryError("INVALID_PIN", "매장 PIN이 올바르지 않습니다.");
};
const merchantCoupon = (req: Request, couponId: string) => {
  const coupon = getSharedCoupon(couponId);
  if (!coupon) throw new RepositoryError("NOT_FOUND", "쿠폰을 찾을 수 없습니다.");
  assertMerchantStoreAccess(req, coupon.store_id);
  return coupon;
};
const sendError = (res: Response, status: number, code: ApiErrorCode, message: string) => res.status(status).json({ error: { code, message } });
export function parseRegionCodeQuery(value: unknown): { codes?: string[]; invalid: boolean } {
  if (value === undefined) return { invalid: false };
  if (Array.isArray(value)) {
    if (!value.length) return { invalid: false };
    if (value.length !== 1 || typeof value[0] !== "string") return { invalid: true };
    value = value[0];
  }
  if (typeof value !== "string") return { invalid: true };
  if (!value.trim()) return { invalid: false };
  const raw = value.split(",").map((part) => part.trim());
  if (raw.length !== 1 || !raw[0]) return { invalid: true };
  const codes = raw.filter(isAdminRegionCode);
  return { codes, invalid: codes.length !== 1 };
}
export function parseFeedRegionCodes(query: Request["query"]): { codes?: string[]; invalid: boolean } {
  return parseRegionCodeQuery(query.selectedDongCode ?? query.regionCodes ?? query.districts);
}
export function parsePartnerStoreRegionCodes(value: unknown): { codes: string[]; invalid: boolean } {
  if (value === undefined || value === null) return { codes: [], invalid: false };
  if (Array.isArray(value)) {
    if (value.length !== 1 || typeof value[0] !== "string") return { codes: [], invalid: true };
    value = value[0];
  }
  if (typeof value !== "string") return { codes: [], invalid: true };
  if (!value.trim()) return { codes: [], invalid: false };
  const codes = value.split(",").map(code => code.trim());
  if (codes.some(code => !isAdminRegionCode(code))) return { codes: [], invalid: true };
  return { codes: [...new Set(codes)], invalid: false };
}
function parseTrialRegionCodes(value: unknown) {
  if (value === undefined) return { codes: undefined as string[] | undefined, invalid: false };
  const parsed = parseConsumerBrowseRegionCodes(value);
  return { codes: parsed.codes, invalid: parsed.invalid };
}
export function parseClaimRegionCodes(req: Pick<Request, "query" | "body">) {
  if (req.query.selectedDongCode !== undefined) return parseRegionCodeQuery(req.query.selectedDongCode);
  if (req.query.regionCodes !== undefined) return parseRegionCodeQuery(req.query.regionCodes);
  const body = objectRecord(req.body);
  return parseRegionCodeQuery(body.selectedDongCode ?? body.regionCodes ?? body.regionCode);
}
const stringArray = (value: unknown) => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
const objectRecord = (value: unknown) => value && typeof value === "object" ? value as Record<string, unknown> : {};
const explicitCouponTargetInput = (primary: Record<string, unknown>, secondary: Record<string, unknown>) => {
  if (Object.hasOwn(primary, "couponRegionTarget")) return primary.couponRegionTarget;
  if (Object.hasOwn(secondary, "couponRegionTarget")) return secondary.couponRegionTarget;
  const targetFields = ["targetMode", "targetScope", "targetAreaLevel", "targetDistrictCode", "targetDongCodes", "storeDongCode"];
  const source = targetFields.some((field) => Object.hasOwn(primary, field)) ? primary : targetFields.some((field) => Object.hasOwn(secondary, field)) ? secondary : undefined;
  return source ? Object.fromEntries(targetFields.map((field) => [field, source[field]])) : undefined;
};
const textValue = (value: unknown, fallback = "") => typeof value === "string" ? value : fallback;
const assetUrls = (value: unknown) => Array.isArray(value) ? value.flatMap((raw) => typeof raw === "string" ? [raw] : textValue(objectRecord(raw).url ?? objectRecord(raw).dataUrl) ? [textValue(objectRecord(raw).url ?? objectRecord(raw).dataUrl)] : []) : [];
function toConsumerWalletCoupon(row: UserCouponDto) {
  const coupon = row.coupon;
  const status = row.status === "ACTIVE" ? "issued" : row.status === "USED" ? "redeemed" : row.status === "EXPIRED" ? "expired" : "revoked";
  const usageMode = coupon.usageType === "PICKUP" ? ["pickup"] : coupon.usageType === "RESERVATION" ? ["reservation"] : ["visit"];
  return {
    id: row.id, coupon_id: row.couponId, status, effective_status: row.status,
    snapshot: {
      title: coupon.title, description: coupon.description ?? "", terms: "매장 결제 시 쿠폰을 보여주세요.", campaignKind: "standard",
      metadata: { usageModes: usageMode, discountRate: coupon.discountRate, couponType: coupon.couponType, targetMode: coupon.targetMode, targetRegionCodes: coupon.targetRegionCodes },
      discountType: coupon.discountType ?? (coupon.discountRate >= 100 ? "free" : "percent"), discountValue: coupon.discountValue ?? coupon.discountRate,
      originalPrice: coupon.originalPrice, discountedPrice: coupon.discountPrice, couponType: coupon.couponType, usageType: coupon.usageType,
      storePublicId: coupon.storePublicId, storeId: coupon.storePublicId, storeName: coupon.branchName, merchantName: coupon.merchantName,
      storeMetadata: { branchName: coupon.branchName, address: coupon.storeAddress ?? coupon.address, phone: coupon.phone, businessHours: coupon.businessHours, regularClosedDay: coupon.closedDay, regionCode: coupon.storeRegionCode, regionLabel: coupon.storeRegionLabel, dongCode: coupon.storeDongCode },
      startsAt: coupon.usageStartDate, endsAt: coupon.usageEndDate, issueEndsAt: coupon.issueEndsAt, usageStartDate: coupon.usageStartDate, usageEndDate: coupon.usageEndDate,
    },
    redemption_code: row.id, claimed_at: row.createdAt, expires_at: coupon.usageEndDate ?? coupon.issueEndsAt ?? "",
    redeemed_at: row.status === "USED" ? (row.redeemedAt ?? null) : null,
  };
}
const handle = (fn: (req: Request, res: Response) => Promise<unknown>) => async (req: Request, res: Response) => {
  try { await fn(req, res); } catch (error) {
    if (error instanceof ServiceUnavailableError) { sendError(res, 503, "SERVICE_UNAVAILABLE", serviceUnavailableMessage); return; }
    if (error instanceof ConsumerTrialApiError) { sendError(res, error.status, error.code, error.message); return; }
    if (error instanceof RepositoryError) { const status = error.code === "AUTH_REQUIRED" ? 401 : error.code === "NOT_FOUND" ? 404 : error.code === "AGE_RESTRICTED" ? 403 : error.code === "INVALID_PIN" || error.code === "INVALID_STATUS" || error.code === "VALIDATION_ERROR" ? 400 : 409; sendError(res, status, error.code, error.message); return; }
    console.error(error); sendError(res, 500, "INTERNAL_ERROR", "잠시 후 다시 시도해주세요.");
  }
};
const failClosedHandle = (fn: (req: Request, res: Response) => Promise<unknown>) => handle(async (req, res) => {
  try { return await fn(req, res); } catch (error) {
    if (isProduction() && !(error instanceof RepositoryError) && !(error instanceof ServiceUnavailableError) && !(error instanceof ConsumerTrialApiError)) throw new ServiceUnavailableError();
    throw error;
  }
});

router.use((req, res, next) => {
  if (!containsConsumerLocation(req.query) && !containsConsumerLocation(req.body)) return next();
  return sendError(res, 400, "VALIDATION_ERROR", "위치 기반 요청은 정본 10자리 행정동 코드로만 전달해 주세요.");
});

router.use("/consumer/me/favorites", (_req, res, next) => {
  res.setHeader("Cache-Control", "private, no-store");
  next();
});

router.get("/consumer/me/favorites", failClosedHandle(async (req, res) => {
  const openId = authenticatedOpenId(req);
  const favorites = await (await getMariaDbConsumerRepository()).listFavorites(openId);
  const couponRepository = await getMariaDbCouponRepository();
  const isVerifiedAdult = await isVerifiedAdultUser(openId);
  const [coupons, stores] = await Promise.all([
    couponRepository.listFavoriteCoupons(openId, isVerifiedAdult),
    couponRepository.listFavoriteStores(openId, isVerifiedAdult),
  ]);
  res.json({ data: { ...favorites, stores, coupons } });
}));
router.put("/consumer/me/favorites/stores/:storePublicId", failClosedHandle(async (req, res) => {
  const openId = authenticatedOpenId(req);
  await (await getMariaDbConsumerRepository()).addFavoriteStore(openId, favoritePublicId(req.params.storePublicId));
  res.json({ data: { ok: true, favorite: true } });
}));
router.delete("/consumer/me/favorites/stores/:storePublicId", failClosedHandle(async (req, res) => {
  const openId = authenticatedOpenId(req);
  await (await getMariaDbConsumerRepository()).removeFavoriteStore(openId, favoritePublicId(req.params.storePublicId));
  res.json({ data: { ok: true, favorite: false } });
}));
router.put("/consumer/me/favorites/coupons/:couponPublicId", failClosedHandle(async (req, res) => {
  const openId = authenticatedOpenId(req);
  await (await getMariaDbConsumerRepository()).addFavoriteCoupon(openId, favoritePublicId(req.params.couponPublicId));
  res.json({ data: { ok: true, favorite: true } });
}));
router.delete("/consumer/me/favorites/coupons/:couponPublicId", failClosedHandle(async (req, res) => {
  const openId = authenticatedOpenId(req);
  await (await getMariaDbConsumerRepository()).removeFavoriteCoupon(openId, favoritePublicId(req.params.couponPublicId));
  res.json({ data: { ok: true, favorite: false } });
}));

router.get("/consumer/me/app-notifications", failClosedHandle(async (req, res) => {
  const rows = await listConsumerAppNotifications(userId(req));
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ data: rows.map(row => ({
    publicId: row.publicId,
    type: row.type,
    mandatory: row.mandatory,
    title: row.title,
    body: row.body,
    referenceId: row.referenceId,
    createdAt: row.createdAt.toISOString(),
    readAt: row.readAt?.toISOString() ?? null,
  })) });
}));

router.post("/consumer/me/app-notifications/:notificationPublicId/read", failClosedHandle(async (req, res) => {
  const publicId = req.params.notificationPublicId;
  const row = await markConsumerAppNotificationRead(userId(req), publicId);
  if (!row) return sendError(res, 404, "NOT_FOUND", "알림을 찾을 수 없습니다.");
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ data: {
    publicId: row.publicId,
    type: row.type,
    mandatory: row.mandatory,
    title: row.title,
    body: row.body,
    referenceId: row.referenceId,
    createdAt: row.createdAt.toISOString(),
    readAt: row.readAt?.toISOString() ?? null,
  } });
}));

router.get("/consumer/adult-eligibility", failClosedHandle(async (req, res) => {
  const subject = authenticatedOpenId(req);
  const [verifiedAdult, verifiedMinor] = await Promise.all([isVerifiedAdultUser(subject), isVerifiedMinorUser(subject)]);
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ data: { verifiedAdult, verifiedMinor } });
}));

router.get("/consumer/coupons", failClosedHandle(async (req, res) => {
  const usageType = typeof req.query.usageType === "string" ? req.query.usageType as UsageType : undefined;
  const memberOnly = req.query.memberOnly === "true";
  const parsedRegionCodes = parseConsumerBrowseRegionCodes(req.query.selectedDongCode ?? req.query.regionCodes);
  if (parsedRegionCodes.invalid) return sendError(res, 400, "VALIDATION_ERROR", "같은 행정구역의 정본 행정동 1~3개 또는 구 전체를 선택해 주세요.");
  const subject = optionalUserId(req);
  const [isVerifiedAdult, isVerifiedMinor, isPremium] = await Promise.all([isVerifiedAdultUser(subject), isVerifiedMinorUser(subject), isPremiumRequest(req, subject)]);
  const coupons = await (await getCouponRepository()).listCoupons({ regionCodes: parsedRegionCodes.codes, category: typeof req.query.category === "string" ? req.query.category : undefined, usageType, memberOnly, userId: subject, isVerifiedAdult, isVerifiedMinor, isPremium });
  res.json({ data: coupons });
}));

router.get("/coupons/:couponId/reviews", failClosedHandle(async (req, res) => {
  const rows = await (await getMariaDbCouponRepository()).listCouponReviews(req.params.couponId, optionalUserId(req));
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ data: rows });
}));

router.post("/me/coupons/:claimId/reviews", failClosedHandle(async (req, res) => {
  const body = objectRecord(req.body);
  const rating = Number(body.rating);
  const rawTags = Array.isArray(body.tags) ? body.tags : [];
  const tags = [...new Set(rawTags.flatMap(value => typeof value === "string" ? [value.trim()] : []).filter(Boolean))];
  const reviewText = textValue(body.text).trim();
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || tags.length > 8 || tags.some(tag => tag.length > 32) || reviewText.length < 1 || reviewText.length > 1000) {
    return sendError(res, 400, "VALIDATION_ERROR", "별점은 1~5점, 태그는 8개 이하, 리뷰는 1~1,000자로 입력해 주세요.");
  }
  const review = await (await getMariaDbCouponRepository()).createCouponReview(userId(req), req.params.claimId, { rating, tags, text: reviewText });
  notifySharedChange("review_created", review.couponPublicId, review.storePublicId, "review");
  res.status(201).json({ data: review });
}));

router.delete("/me/reviews/:reviewPublicId", failClosedHandle(async (req, res) => {
  const result = await (await getMariaDbCouponRepository()).deleteCouponReview(userId(req), req.params.reviewPublicId);
  if (result.deleted) notifySharedChange("review_deleted", result.couponPublicId, result.storePublicId, "review");
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ data: { ok: true, deleted: result.deleted } });
}));

router.get("/consumer/partner-stores", failClosedHandle(async (req, res) => {
  if (Object.keys(req.query).some(key => /latitude|longitude|distance|radius|^(lat|lng|lon)$/i.test(key))) {
    return sendError(res, 400, "VALIDATION_ERROR", "지역 코드는 regionCodes로만 전달해 주세요.");
  }
  const parsedRegionCodes = parsePartnerStoreRegionCodes(req.query.regionCodes);
  if (parsedRegionCodes.invalid) return sendError(res, 400, "VALIDATION_ERROR", "공식 정본 10자리 행정동 코드만 전달해 주세요.");
  if (!parsedRegionCodes.codes.length) {
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ data: [] });
    return;
  }
  const isVerifiedAdult = await isVerifiedAdultUser(optionalUserId(req));
  const stores = await (await getCouponRepository()).listPartnerStores(parsedRegionCodes.codes, isVerifiedAdult);
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ data: stores });
}));

router.get("/consumer/campaigns", failClosedHandle(async (req, res) => {
  const parsedRegionCodes = parseTrialRegionCodes(req.query.selectedDongCode ?? req.query.regionCodes);
  if (parsedRegionCodes.invalid) return sendError(res, 400, "VALIDATION_ERROR", "체험단 지역은 정본 행정동 1~3개를 선택해 주세요.");
  const subject = optionalUserId(req);
  const [isVerifiedAdult, isVerifiedMinor, isPremium] = await Promise.all([
    isVerifiedAdultUser(subject), isVerifiedMinorUser(subject), isPremiumRequest(req, subject),
  ]);
  if (isProduction() || Boolean(process.env.DATABASE_URL)) {
    const campaigns = await listConsumerTrialCampaigns({
      userOpenId: subject === "anonymous" ? undefined : subject,
      regionCodes: parsedRegionCodes.codes,
      isVerifiedAdult,
      isPremium,
    });
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ data: campaigns });
    return;
  }
  requirePreviewSharedStore();
  const rows = listSharedActive(parsedRegionCodes.codes ?? [], "experience", isVerifiedAdult, isPremium, isVerifiedMinor);
  const campaigns: ConsumerTrialCampaignDto[] = rows.map((coupon) => {
    const metadata = objectRecord(coupon.metadata);
    const store = objectRecord(coupon.store_metadata);
    const rawStoreCategory = textValue(store.storeCategory ?? store.store_category ?? store.category ?? metadata.storeCategory ?? metadata.store_category ?? metadata.category);
    const rawStoreSubcategory = textValue(store.storeSubcategory ?? store.store_subcategory ?? store.subcategory ?? metadata.storeSubcategory ?? metadata.store_subcategory ?? metadata.subcategory);
    const storeCategory = rawStoreCategory ? normalizeStoreCategory(rawStoreCategory) : undefined;
    const storeSubcategory = storeCategory && rawStoreSubcategory ? normalizeStoreSubcategory(storeCategory, rawStoreSubcategory) : undefined;
    const target = readConsumerCouponRegionTarget(metadata.couponRegionTarget, metadata.targetRegionCodes ?? metadata.districts);
    const storeRegionCode = [store.storeRegionCode, store.regionCode, metadata.storeRegionCode].find((value): value is string => typeof value === "string" && isAdminRegionTargetCode(value));
    const rawMediaItems = metadata.mediaItems ?? metadata.media_items ?? store.mediaItems ?? store.media_items;
    const mediaItems = Array.isArray(rawMediaItems) ? rawMediaItems.flatMap((raw, index) => {
      const item = objectRecord(raw);
      const url = textValue(item.url ?? item.dataUrl ?? item.src);
      if (!url) return [];
      const kind = item.kind === "video" ? "video" as const : "image" as const;
      return [{ id: textValue(item.id, `media-${index + 1}`), kind, name: textValue(item.name, kind === "video" ? "쿠폰 동영상" : "쿠폰 사진"), url, posterUrl: textValue(item.posterUrl ?? item.posterDataUrl) || undefined, durationSeconds: Number.isFinite(Number(item.durationSeconds)) ? Number(item.durationSeconds) : undefined }];
    }) : [];
    return {
      id: coupon.id,
      storePublicId: coupon.store_id,
      store_id: coupon.store_id,
      store_name: coupon.store_name,
      store_category: storeCategory,
      store_subcategory: storeSubcategory,
      title: coupon.title,
      benefit: coupon.description,
      mission: coupon.terms,
      recruitment_goal: Number(metadata.recruitmentGoal ?? coupon.quantity),
      applicants_count: coupon.issued_count,
      required_gender: metadata.requiredGender === "female" || metadata.requiredGender === "male" ? metadata.requiredGender : "all",
      required_age_bands: stringArray(metadata.requiredAgeBands),
      minor_restricted: metadata.minorRestricted === true,
      target_scope: target?.targetScope,
      target_area_level: target?.targetAreaLevel,
      target_district_code: target?.targetDistrictCode,
      target_dong_codes: target?.targetDongCodes,
      target_region_codes: target ? projectConsumerCouponTarget(target).targetRegionCodes : [],
      review_channels: stringArray(metadata.reviewChannels),
      status: "open",
      application_ends_on: coupon.ends_at,
      address: textValue(store.address),
      store_region_code: storeRegionCode,
      phone: undefined,
      image_url: textValue(metadata.imageUrl ?? metadata.image_url ?? metadata.image ?? store.imageUrl ?? store.image_url ?? mediaItems.find((item) => item.kind === "image")?.url ?? mediaItems.find((item) => item.kind === "video")?.posterUrl) || undefined,
      images: [...assetUrls(metadata.images ?? metadata.imageUrls ?? metadata.image_urls), ...assetUrls(store.images ?? store.imageUrls ?? store.image_urls)],
      media_url: textValue(metadata.mediaUrl ?? metadata.media_url) || undefined,
      store_image_url: textValue(store.storeImageUrl ?? store.store_image_url ?? store.imageUrl ?? store.image_url) || undefined,
      food_image_url: textValue(metadata.foodImageUrl ?? metadata.food_image_url) || undefined,
      video_url: textValue(metadata.videoUrl ?? metadata.video_url) || undefined,
      media_type: textValue(metadata.mediaType ?? metadata.media_type) || undefined,
      media_items: mediaItems.length ? mediaItems : undefined,
    };
  });
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ data: campaigns });
}));

router.post("/consumer/campaigns/:campaignPublicId/applications", failClosedHandle(async (req, res) => {
  if (!isProduction() && !process.env.DATABASE_URL) {
    requirePreviewSharedStore();
    return sendError(res, 503, "SERVICE_UNAVAILABLE", "Preview 전용 모집 데이터는 통합 운영 DB에 저장되지 않습니다.");
  }
  const body = objectRecord(req.body);
  const regionCodes = parseTrialRegionCodes(body.regionCodes ?? body.selectedDongCode);
  if (regionCodes.invalid) return sendError(res, 400, "VALIDATION_ERROR", "체험단 지원 지역을 다시 선택해 주세요.");
  const subject = userId(req);
  const isVerifiedAdult = await isVerifiedAdultUser(subject);
  const result = await submitConsumerTrialApplication({
    userOpenId: subject,
    campaignPublicId: req.params.campaignPublicId,
    regionCodes: regionCodes.codes,
    nickname: textValue(body.nickname),
    reviewChannels: stringArray(body.channels ?? body.reviewChannels),
    preferredDate: textValue(body.preferredDate),
    preferredTime: textValue(body.preferredTime),
    preferredEndTime: textValue(body.preferredEndTime) || undefined,
    motivation: textValue(body.motivation),
    idempotencyKey: req.header("Idempotency-Key") || textValue(body.idempotencyKey) || `consumer-trial:${randomUUID()}`,
    contactConsent: body.contactConsent === true,
    contactNoticeVersion: body.contactConsent === true ? "trial-contact-v1" : undefined,
    isVerifiedAdult,
    isPremium: await isPremiumRequest(req, subject),
  });
  res.setHeader("Cache-Control", "private, no-store");
  res.status(201).json({ data: result });
}));

router.get("/consumer/me/campaign-applications", failClosedHandle(async (req, res) => {
  if (!isProduction() && !process.env.DATABASE_URL) {
    requirePreviewSharedStore();
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ data: [] });
    return;
  }
  const rows = await listMyConsumerTrialApplications(userId(req));
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ data: rows });
}));

router.get("/consumer/me/campaign-applications/:applicationPublicId/messages", failClosedHandle(async (req, res) => {
  if (!isProduction() && !process.env.DATABASE_URL) {
    requirePreviewSharedStore();
    res.json({ data: [] });
    return;
  }
  const rows = await listConsumerTrialChatMessages(userId(req), req.params.applicationPublicId);
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ data: rows });
}));

router.post("/consumer/me/campaign-applications/:applicationPublicId/messages", failClosedHandle(async (req, res) => {
  if (!isProduction() && !process.env.DATABASE_URL) {
    requirePreviewSharedStore();
    return sendError(res, 503, "SERVICE_UNAVAILABLE", "Preview 전용 대화는 통합 운영 DB에 저장되지 않습니다.");
  }
  const body = objectRecord(req.body);
  const result = await sendConsumerTrialChatMessage({
    userOpenId: userId(req),
    applicationPublicId: req.params.applicationPublicId,
    text: textValue(body.text),
    idempotencyKey: req.header("Idempotency-Key") ?? textValue(body.idempotencyKey) ?? `consumer-trial-chat:${randomUUID()}`,
  });
  res.setHeader("Cache-Control", "private, no-store");
  res.status(201).json({ data: result });
}));

router.post("/consumer/coupons/:couponId/claim", failClosedHandle(async (req, res) => {
  const body = (req.body ?? {}) as ClaimCouponRequest;
  const parsedRegionCodes = parseClaimRegionCodes(req);
  if (parsedRegionCodes.invalid) return sendError(res, 400, "VALIDATION_ERROR", "regionCodes는 유효한 단일 10자리 행정동 코드여야 합니다.");
  const subject = userId(req);
  const [isPremium, isVerifiedAdult, isVerifiedMinor] = await Promise.all([isPremiumRequest(req, subject), isVerifiedAdultUser(subject), isVerifiedMinorUser(subject)]);
  const data = await (await getCouponRepository()).claimCoupon(subject, req.params.couponId, { ...body, regionCodes: parsedRegionCodes.codes, isPremium, isVerifiedAdult, isVerifiedMinor, idempotencyKey: req.header("Idempotency-Key") ?? undefined });
  res.status(201).json({ data });
}));

router.post("/consumer/user-coupons/:id/return", handle(async (req, res) => {
  res.json({ data: await (await getCouponRepository()).returnCoupon(userId(req), req.params.id) });
}));

router.post("/consumer/user-coupons/:id/use", handle(async (req, res) => {
  const body = (req.body ?? {}) as UseUserCouponRequest;
  if (!body.usageType) return sendError(res, 400, "VALIDATION_ERROR", "usageType은 필수입니다.");
  const data = await (await getCouponRepository()).useCoupon(userId(req), req.params.id, body.pin, body.qrToken, body.usageType, body.verificationMethod);
  res.json({ data });
}));

router.post("/consumer/orders", handle(async (req, res) => {
  const body = (req.body ?? {}) as CreateOrderRequest;
  if (!body.userCouponId || !body.usageType) return sendError(res, 400, "VALIDATION_ERROR", "userCouponId와 usageType은 필수입니다.");
  res.status(201).json({ data: await (await getRepository()).createOrder(userId(req), body.userCouponId, body.usageType) });
}));

router.post("/consumer/reservations", handle(async (req, res) => {
  const body = (req.body ?? {}) as CreateReservationRequest;
  if (!body.userCouponId || !body.visitDate || !body.visitTime || !Number.isInteger(body.partySize) || body.partySize < 1 || body.partySize > 99 || body.usageType !== "RESERVATION") return sendError(res, 400, "VALIDATION_ERROR", "예약 쿠폰, 날짜, 30분 단위 시간, 1명 이상의 인원은 필수입니다.");
  res.status(201).json({ data: await (await getRepository()).createReservation(userId(req), body) });
}));

router.get("/consumer/me/coupons", failClosedHandle(async (req, res) => {
  const subject = userId(req);
  const isVerifiedAdult = await isVerifiedAdultUser(subject);
  res.json({ data: await (await getCouponRepository()).listUserCoupons(subject, isVerifiedAdult) });
}));
router.get("/consumer/me/campaigns", failClosedHandle(async (req, res) => { res.json({ data: await (await getRepository()).listCampaigns(userId(req)) }); }));
// Merchant compatibility routes. The preview uses this in-memory shared store when the
// real public backend URL is not configured.
router.get("/stores/:storeId/coupons", handle(async (req, res) => { requirePreviewSharedStore(); assertMerchantStoreAccess(req, req.params.storeId); res.json({ data: listMerchantCoupons(req.params.storeId) }); }));
router.post("/stores/:storeId/coupons", handle(async (req, res) => {
  requirePreviewSharedStore();
  assertMerchantStoreAccess(req, req.params.storeId);
  if (containsConsumerLocation(req.body)) return sendError(res, 400, "VALIDATION_ERROR", "지역 대상은 정본 10자리 행정동 코드로만 지정할 수 있습니다.");
  const body = objectRecord(withoutConsumerLocation(req.body ?? {}));
  const metadataInput = objectRecord(body.metadata);
  const rawCouponType = body.couponType ?? metadataInput.couponType;
  const couponType = rawCouponType === "special" || rawCouponType === "discount" || rawCouponType === "trial" || rawCouponType === "hq_free" || rawCouponType === "meetup" ? rawCouponType : undefined;
  if (rawCouponType !== undefined && couponType === undefined) return sendError(res, 400, "VALIDATION_ERROR", "알 수 없는 쿠폰 유형입니다.");
  const storeMetadata = objectRecord(metadataInput.storeMetadata);
  const merchantInfo = objectRecord(metadataInput.merchantInfo);
  const storeDongCode = body.storeDongCode ?? metadataInput.storeDongCode ?? storeMetadata.dongCode ?? merchantInfo.storeDongCode;
  let target;
  try {
    target = parseBusinessCouponTarget(
      explicitCouponTargetInput(metadataInput, objectRecord(body)),
      metadataInput.targetRegionCodes ?? metadataInput.districts ?? body.targetRegionCodes ?? body.districts,
      couponType,
      storeDongCode,
    );
  } catch { return sendError(res, 400, "VALIDATION_ERROR", "쿠폰 유형에 맞는 명시적 targetMode와 정본 지역 대상 또는 매장 동 코드가 필요합니다."); }
  const projectedTarget = projectConsumerCouponTarget(target);
  const metadata = {
    ...metadataInput,
    minorRestricted: body.minorRestricted === true || metadataInput.minorRestricted === true,
    ...projectedTarget,
    couponType,
    storeDongCode,
    couponRegionTarget: target,
    merchantInfo: { ...merchantInfo, storeId: req.params.storeId, ...(storeDongCode ? { storeDongCode } : {}) },
    storeMetadata: { ...storeMetadata, ...(storeDongCode ? { dongCode: storeDongCode } : {}) },
    branchName: metadataInput.branchName ?? "본점",
    merchantName: metadataInput.merchantName ?? "팅커벨 제휴 매장",
  };
  const rawDiscountType = body.discountType ?? body.discount_type ?? (body.discountMode === "rate" ? "percent" : body.discountMode === "amount" ? "fixed" : body.discountMode === "service" ? "free" : undefined);
  const discountType = rawDiscountType === "percent" || rawDiscountType === "fixed" || rawDiscountType === "free" ? rawDiscountType : undefined;
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (containsBlockedTerm(title)) return sendError(res, 400, "VALIDATION_ERROR", CONTENT_POLICY_ERROR_MESSAGE);
  const discountValue = Number(body.discountValue ?? body.discount_value ?? 0);
  const quantity = Number(body.quantity ?? body.issueQuantity ?? 0);
  const startsAt = [body.startsAt, body.startsOn, body.startDate, body.starts_at].find((value): value is string => typeof value === "string" && value.trim().length > 0);
  const endsAt = [body.endsAt, body.endsOn, body.endDate, body.ends_at].find((value): value is string => typeof value === "string" && value.trim().length > 0);
  if (!title || !discountType || !Number.isFinite(discountValue) || discountValue < 0 || !Number.isInteger(quantity) || quantity < 1 || !startsAt || !endsAt || !Number.isFinite(Date.parse(startsAt)) || !Number.isFinite(Date.parse(endsAt))) {
    return sendError(res, 400, "VALIDATION_ERROR", "쿠폰명, 할인 유형·금액, 발행 수량, 시작일과 종료일을 확인해 주세요.");
  }
  const optionalNumber = (value: unknown): number | null | undefined => value === null ? null : value === undefined || value === "" ? undefined : Number.isFinite(Number(value)) ? Number(value) : undefined;
  const draft: Parameters<typeof createSharedDraft>[1] = {
    title,
    description: typeof body.description === "string" ? body.description : undefined,
    terms: typeof body.terms === "string" ? body.terms : undefined,
    campaignKind: body.campaignKind === "experience" || couponType === "trial" ? "experience" : "standard",
    couponType,
    isAdultOnly: body.isAdultOnly === true || metadataInput.isAdultOnly === true,
    metadata,
    discountType,
    discountValue,
    originalPrice: optionalNumber(body.originalPrice ?? body.original_price),
    discountedPrice: optionalNumber(body.discountedPrice ?? body.discounted_price),
    quantity,
    perCustomerLimit: optionalNumber(body.perCustomerLimit ?? body.per_customer_limit) ?? undefined,
    startsAt,
    endsAt,
  };
  const created = createSharedDraft(req.params.storeId, draft);
  notifySharedChange("created", created.id, created.store_id);
  res.status(201).json({ data: created });
}));
router.post("/coupons/:couponId/publish", handle(async (req, res) => { requirePreviewSharedStore(); merchantCoupon(req, req.params.couponId); const coupon = publishSharedCoupon(req.params.couponId); notifySharedChange("published", coupon.id, coupon.store_id); res.json({ data: coupon }); }));
router.patch("/coupons/:couponId", handle(async (req, res) => {
  requirePreviewSharedStore();
  const current = merchantCoupon(req, req.params.couponId);
  if (containsConsumerLocation(req.body)) return sendError(res, 400, "VALIDATION_ERROR", "지역 대상은 정본 10자리 행정동 코드로만 지정할 수 있습니다.");
  const patch = { ...objectRecord(withoutConsumerLocation(req.body)) };
  if (typeof patch.title === "string" && containsBlockedTerm(patch.title)) return sendError(res, 400, "VALIDATION_ERROR", CONTENT_POLICY_ERROR_MESSAGE);
  const metadataPatch = objectRecord(patch.metadata);
  const targetKeys = ["couponRegionTarget", "targetMode", "targetRegionCodes", "districts", "targetScope", "targetAreaLevel", "targetDistrictCode", "targetDongCodes", "storeDongCode", "couponType"];
  const targetTouched = targetKeys.some((key) => Object.hasOwn(metadataPatch, key) || Object.hasOwn(patch, key));
  if (targetTouched) {
    const couponType = patch.couponType ?? metadataPatch.couponType ?? current.couponType ?? current.metadata.couponType;
    const storeDongCode = patch.storeDongCode ?? metadataPatch.storeDongCode ?? current.metadata.storeDongCode ?? current.store_metadata.dongCode;
    let target;
    try {
      target = parseBusinessCouponTarget(
        explicitCouponTargetInput(metadataPatch, patch) ?? current.metadata.couponRegionTarget,
        metadataPatch.targetRegionCodes ?? metadataPatch.districts ?? patch.targetRegionCodes ?? patch.districts ?? current.metadata.targetRegionCodes ?? current.metadata.districts,
        couponType,
        storeDongCode,
      );
    } catch {
      return sendError(res, 400, "VALIDATION_ERROR", "쿠폰 유형에 맞는 명시적 targetMode와 정본 지역 대상 또는 매장 동 코드가 필요합니다.");
    }
    patch.couponType = couponType;
    patch.metadata = { ...current.metadata, ...metadataPatch, ...projectConsumerCouponTarget(target), couponType, storeDongCode, couponRegionTarget: target };
    for (const key of targetKeys) delete patch[key];
  } else if (patch.metadata !== undefined) {
    patch.metadata = { ...current.metadata, ...metadataPatch };
  }
  const coupon = updateSharedCoupon(req.params.couponId, patch);
  notifySharedChange("updated", coupon.id, coupon.store_id);
  res.json({ data: coupon });
}));
router.post("/coupons/:couponId/status", handle(async (req, res) => { requirePreviewSharedStore(); merchantCoupon(req, req.params.couponId); const coupon = setSharedCouponStatus(req.params.couponId, req.body?.status === "paused" ? "paused" : "active"); notifySharedChange(coupon.status, coupon.id, coupon.store_id); res.json({ data: coupon }); }));
router.post("/coupons/:couponId/quantity", handle(async (req, res) => { requirePreviewSharedStore(); merchantCoupon(req, req.params.couponId); const coupon = addSharedQuantity(req.params.couponId, Number(req.body?.add)); notifySharedChange("quantity_adjusted", coupon.id, coupon.store_id); res.json({ data: coupon }); }));
router.post("/coupons/:couponId/end", handle(async (req, res) => { requirePreviewSharedStore(); merchantCoupon(req, req.params.couponId); const coupon = setSharedCouponStatus(req.params.couponId, "ended"); notifySharedChange("ended", coupon.id, coupon.store_id); res.json({ data: coupon }); }));
router.post("/coupons/:couponId/archive", handle(async (req, res) => { requirePreviewSharedStore(); merchantCoupon(req, req.params.couponId); const coupon = setSharedCouponStatus(req.params.couponId, "archived"); notifySharedChange("archived", coupon.id, coupon.store_id); res.json({ data: coupon }); }));
router.post("/stores/:storeId/redemptions", handle(async (req, res) => { requirePreviewSharedStore(); assertMerchantStoreAccess(req, req.params.storeId); assertStorePin(req.params.storeId, req.body?.pin); const redeemed = redeemSharedIssueForStore(req.params.storeId, String(req.body?.code ?? "")); notifySharedChange("redeemed", redeemed.coupon_id, redeemed.snapshot.store_id); res.json({ data: redeemed }); }));

// Shared consumer API compatibility routes. These mirror the public contract so the preview
// uses the same bridge as the deployed consumer app.
router.get("/coupons", failClosedHandle(async (req, res) => {
  const parsedRegionCodes = parseFeedRegionCodes(req.query);
  if (parsedRegionCodes.invalid) return sendError(res, 400, "VALIDATION_ERROR", "regionCodes는 유효한 10자리 행정동 코드여야 합니다.");
  const regionCodes = parsedRegionCodes.codes ?? [];
  const subject = optionalUserId(req);
  const [isVerifiedAdult, isVerifiedMinor, isPremium] = await Promise.all([isVerifiedAdultUser(subject), isVerifiedMinorUser(subject), isPremiumRequest(req, subject)]);
  const coupons = await (await getCouponRepository()).listCoupons({ regionCodes: parsedRegionCodes.codes, userId: subject, isVerifiedAdult, isVerifiedMinor, isPremium });
  const legacy = coupons.map(serializeConsumerCouponFeedItem);
  const shared = isPersistentCouponMode() ? [] : listSharedActive(regionCodes, undefined, isVerifiedAdult, isPremium, isVerifiedMinor).map(sharedCouponFeed).filter(Boolean);
  res.json({ data: [...shared, ...legacy] });
}));
router.get("/coupons/:couponId/reviews", failClosedHandle(async (req, res) => {
  const rows = await (await getMariaDbCouponRepository()).listCouponReviews(req.params.couponId, optionalUserId(req));
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ data: rows });
}));
router.post("/me/coupons/:id/return", failClosedHandle(async (req, res) => {
  const row = await (await getCouponRepository()).returnCoupon(userId(req), req.params.id);
  notifySharedChange("returned", row.coupon.couponId, row.coupon.storePublicId, "wallet");
  res.json({ data: { id: row.id, couponId: row.couponId, status: "RETURNED", createdAt: row.createdAt } });
}));
router.get("/me/coupons", failClosedHandle(async (req, res) => {
  const subject = userId(req);
  const isVerifiedAdult = await isVerifiedAdultUser(subject);
  const rows = await (await getCouponRepository()).listUserCoupons(subject, isVerifiedAdult);
  const sharedRows = (isProduction() ? [] : listSharedWallet(userId(req), isVerifiedAdult)).map(issue => ({
    id: issue.id, coupon_id: issue.coupon_id, status: issue.status, effective_status: issue.status,
    snapshot: { title: issue.snapshot.title, description: issue.snapshot.description, terms: issue.snapshot.terms, campaignKind: issue.snapshot.campaign_kind, metadata: issue.snapshot.metadata, discountType: issue.snapshot.discount_type, discountValue: issue.snapshot.discount_value, originalPrice: issue.snapshot.original_price, discountedPrice: issue.snapshot.discounted_price, storeId: issue.snapshot.store_id, storeName: issue.snapshot.store_name, merchantName: issue.snapshot.merchant_name, storeMetadata: issue.snapshot.store_metadata },
    redemption_code: issue.redemption_code, claimed_at: issue.claimed_at, expires_at: issue.snapshot.ends_at, redeemed_at: issue.redeemed_at,
  }));
  const couponRows = rows.map(toConsumerWalletCoupon);
  res.json({ data: [...sharedRows, ...couponRows] });
}));
router.post("/me/coupons/:claimId/reviews", failClosedHandle(async (req, res) => {
  const body = objectRecord(req.body);
  const rating = Number(body.rating);
  const tags = Array.isArray(body.tags) ? body.tags.filter((value): value is string => typeof value === "string").map(value => value.trim()) : [];
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || tags.length > 8 || tags.some(tag => !tag || tag.length > 40) || !text || text.length > 2000) {
    return sendError(res, 400, "VALIDATION_ERROR", "별점 1~5점, 리뷰 1~2,000자, 태그 최대 8개를 확인해 주세요.");
  }
  if (containsBlockedTerm(text) || tags.some(containsBlockedTerm)) return sendError(res, 400, "VALIDATION_ERROR", CONTENT_POLICY_ERROR_MESSAGE);
  const review = await (await getMariaDbCouponRepository()).createCouponReview(userId(req), req.params.claimId, { rating, tags, text });
  notifySharedChange("created", review.couponPublicId, review.storePublicId, "review");
  res.setHeader("Cache-Control", "private, no-store");
  res.status(201).json({ data: review });
}));
router.delete("/me/reviews/:reviewId", failClosedHandle(async (req, res) => {
  const result = await (await getMariaDbCouponRepository()).deleteCouponReview(userId(req), req.params.reviewId);
  if (result.deleted) notifySharedChange("deleted", result.couponPublicId, result.storePublicId, "review");
  res.setHeader("Cache-Control", "private, no-store");
  res.json({ data: { ok: true, deleted: result.deleted } });
}));
router.post("/coupons/:couponId/claims", failClosedHandle(async (req, res) => {
  const body = (req.body ?? {}) as ClaimCouponRequest;
  const parsedRegionCodes = parseClaimRegionCodes(req);
  if (parsedRegionCodes.invalid) return sendError(res, 400, "VALIDATION_ERROR", "regionCodes는 유효한 단일 10자리 행정동 코드여야 합니다.");
  const shared = isPersistentCouponMode() ? undefined : getSharedCoupon(req.params.couponId);
  const subject = userId(req);
  const [isPremium, isVerifiedAdult, isVerifiedMinor] = await Promise.all([isPremiumRequest(req, subject), isVerifiedAdultUser(subject), isVerifiedMinorUser(subject)]);
  if (shared) { const issue = claimSharedCoupon(subject, req.params.couponId, { ...body, regionCodes: parsedRegionCodes.codes, isPremium, isVerifiedAdult, isVerifiedMinor, idempotencyKey: req.header("Idempotency-Key") ?? undefined }); notifySharedChange("claimed", issue.coupon_id, shared.store_id); return res.status(201).json({ data: { id: issue.id, coupon_id: issue.coupon_id, status: issue.status, redemption_code: issue.redemption_code, snapshot: { title: issue.snapshot.title, description: issue.snapshot.description, terms: issue.snapshot.terms, campaignKind: issue.snapshot.campaign_kind, metadata: issue.snapshot.metadata, discountType: issue.snapshot.discount_type, discountValue: issue.snapshot.discount_value, originalPrice: issue.snapshot.original_price, discountedPrice: issue.snapshot.discounted_price, storeId: issue.snapshot.store_id, storeName: issue.snapshot.store_name, merchantName: issue.snapshot.merchant_name, storeMetadata: issue.snapshot.store_metadata }, claimed_at: issue.claimed_at, expires_at: issue.snapshot.ends_at, redeemed_at: null } }); }
  const row = await (await getCouponRepository()).claimCoupon(subject, req.params.couponId, { ...body, regionCodes: parsedRegionCodes.codes, isPremium, isVerifiedAdult, isVerifiedMinor, idempotencyKey: req.header("Idempotency-Key") ?? undefined });
  notifySharedChange("claimed", row.coupon.couponId, row.coupon.storePublicId, "wallet");
  res.status(201).json({ data: toConsumerWalletCoupon(row) });
}));
router.get("/events", (req, res) => {
  res.status(200).set({ "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "private, no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" });
  res.flushHeaders();
  res.write(`event: ready\ndata: {}\n\n`);
  const unsubscribe = subscribeBusinessDomainEvents(event => {
    if (res.writableEnded || res.destroyed) return;
    res.write(`event: coupon\ndata: ${JSON.stringify({ ...event, couponId: event.couponPublicId, storeId: event.storePublicId })}\n\n`);
  });
  const heartbeat = setInterval(() => { if (!res.writableEnded && !res.destroyed) res.write(`: heartbeat ${Date.now()}\n\n`); }, 15000);
  req.on("close", () => { clearInterval(heartbeat); unsubscribe(); });
});
router.get("/health", (_req, res) => res.json({ ok: true, source: process.env.NODE_ENV === "production" ? "mariadb" : "development-preview" }));

export const consumerApiRouter = router;
