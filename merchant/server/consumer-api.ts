import express, { type Request, type Response } from "express";
import type { ApiErrorCode, ClaimCouponRequest, ConsumerTrialCampaignDto, CreateOrderRequest, CreateReservationRequest, UsageType, UseUserCouponRequest } from "@shared/integration-contract";
import { createDevelopmentRepository, RepositoryError } from "./consumer-repository";
import { createConsumerDbRepository } from "./consumer-db-repository";
import { getDb } from "./db";
import { sdk } from "./_core/sdk";
import { formatAdminRegionShortLabel, isAdminRegionCode, isAdminRegionTargetCode, normalizeAdminRegionTargetCodes } from "@tinkerbell/region-picker/regions";
import { addSharedQuantity, claimSharedCoupon, createSharedDraft, getSharedCoupon, listMerchantCoupons, listSharedActive, listSharedWallet, publishSharedCoupon, redeemSharedIssue, setSharedCouponStatus, updateSharedCoupon } from "./shared-coupons";

const USER_HEADER = "x-user-id";
type ConsumerRequest = Request & { authenticatedUserId?: string };
const developmentRepository = createDevelopmentRepository();
const dbRepository = createConsumerDbRepository();
async function getRepository() { return (await getDb()) ? dbRepository : developmentRepository; }
const sharedEventListeners = new Set<(event: { action: string; couponId: string; storeId?: string; at: string }) => void>();
const notifySharedChange = (action: string, couponId: string, storeId?: string) => { const event = { action, couponId, storeId, at: new Date().toISOString() }; sharedEventListeners.forEach(listener => listener(event)); };
const sharedCouponFeed = (coupon: ReturnType<typeof getSharedCoupon>) => coupon ? ({ ...coupon }) : null;
const router = express.Router();

// Resolve the OAuth session once per consumer request. The development header
// fallback remains available only for the local preview and is ignored in production.
router.use(async (req, _res, next) => {
  try {
    const user = await sdk.authenticateRequest(req);
    (req as ConsumerRequest).authenticatedUserId = user.openId;
  } catch {
    // Public preview can continue with its temporary identity; production is
    // rejected by userId() before any coupon or reservation is mutated.
  }
  next();
});
const userId = (req: Request) => {
  const authenticatedUserId = (req as ConsumerRequest).authenticatedUserId;
  if (authenticatedUserId) return authenticatedUserId;
  if (process.env.NODE_ENV === "production" && process.env.API_DEV_FALLBACK !== "true") throw new RepositoryError("AUTH_REQUIRED", "로그인 후 이용해 주세요.");
  return req.header(USER_HEADER) ?? "demo-user-1";
};
const sendError = (res: Response, status: number, code: ApiErrorCode, message: string) => res.status(status).json({ error: { code, message } });
function parseRegionCodeQuery(value: unknown): { codes?: string[]; invalid: boolean } {
  if (value === undefined) return { invalid: false };
  if (typeof value !== "string") return { invalid: true };
  const raw = value.split(",").map((part) => part.trim()).filter(Boolean);
  if (!raw.length) return { invalid: false };
  const codes = raw.filter(isAdminRegionCode);
  return { codes, invalid: codes.length !== raw.length };
}
const stringArray = (value: unknown) => Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
const objectRecord = (value: unknown) => value && typeof value === "object" ? value as Record<string, unknown> : {};
const textValue = (value: unknown, fallback = "") => typeof value === "string" ? value : fallback;
const handle = (fn: (req: Request, res: Response) => Promise<unknown>) => async (req: Request, res: Response) => {
  try { await fn(req, res); } catch (error) {
    if (error instanceof RepositoryError) { const status = error.code === "AUTH_REQUIRED" ? 401 : error.code === "NOT_FOUND" ? 404 : error.code === "INVALID_PIN" || error.code === "INVALID_STATUS" ? 400 : 409; sendError(res, status, error.code, error.message); return; }
    console.error(error); sendError(res, 500, "INTERNAL_ERROR", "잠시 후 다시 시도해주세요.");
  }
};

router.get("/consumer/coupons", handle(async (req, res) => {
  const usageType = typeof req.query.usageType === "string" ? req.query.usageType as UsageType : undefined;
  const memberOnly = req.query.memberOnly === "true";
  const parsedRegionCodes = parseRegionCodeQuery(req.query.regionCodes);
  if (parsedRegionCodes.invalid) return sendError(res, 400, "VALIDATION_ERROR", "regionCodes는 유효한 10자리 행정동 코드여야 합니다.");
  const coupons = await (await getRepository()).listCoupons({ regionCodes: parsedRegionCodes.codes, category: typeof req.query.category === "string" ? req.query.category : undefined, usageType, memberOnly, userId: userId(req) });
  res.json({ data: coupons });
}));

router.get("/consumer/campaigns", handle(async (req, res) => {
  const parsedRegionCodes = parseRegionCodeQuery(req.query.regionCodes);
  if (parsedRegionCodes.invalid) return sendError(res, 400, "VALIDATION_ERROR", "regionCodes는 유효한 10자리 행정동 코드여야 합니다.");
  const rows = listSharedActive(parsedRegionCodes.codes ?? [], "experience");
  const campaigns: ConsumerTrialCampaignDto[] = rows.map((coupon) => {
    const metadata = objectRecord(coupon.metadata);
    const store = objectRecord(coupon.store_metadata);
    const storeRegionCode = [store.storeRegionCode, store.regionCode, metadata.storeRegionCode].find((value): value is string => typeof value === "string" && isAdminRegionTargetCode(value));
    return {
      id: coupon.id,
      store_id: coupon.store_id,
      store_name: coupon.store_name,
      title: coupon.title,
      benefit: coupon.description,
      mission: coupon.terms,
      recruitment_goal: Number(metadata.recruitmentGoal ?? coupon.quantity),
      applicants_count: coupon.issued_count,
      required_gender: metadata.requiredGender === "female" || metadata.requiredGender === "male" ? metadata.requiredGender : "all",
      required_age_bands: stringArray(metadata.requiredAgeBands),
      target_region_codes: normalizeAdminRegionTargetCodes(metadata.targetRegionCodes ?? metadata.districts),
      review_channels: stringArray(metadata.reviewChannels),
      status: "open",
      application_ends_on: coupon.ends_at,
      address: textValue(store.address),
      store_region_code: storeRegionCode,
      phone: textValue(store.phone),
      image_url: textValue(store.imageUrl ?? metadata.imageUrl) || undefined,
    };
  });
  res.json({ data: campaigns });
}));

router.post("/consumer/coupons/:couponId/claim", handle(async (req, res) => {
  const body = (req.body ?? {}) as ClaimCouponRequest;
  const data = await (await getRepository()).claimCoupon(userId(req), req.params.couponId, { ...body, isPremium: req.header("x-user-tier") === "PREMIUM", idempotencyKey: req.header("Idempotency-Key") ?? undefined });
  res.status(201).json({ data });
}));

router.post("/consumer/user-coupons/:id/return", handle(async (req, res) => {
  res.json({ data: await (await getRepository()).returnCoupon(userId(req), req.params.id) });
}));

router.post("/consumer/user-coupons/:id/use", handle(async (req, res) => {
  const body = (req.body ?? {}) as UseUserCouponRequest;
  if (!body.usageType) return sendError(res, 400, "VALIDATION_ERROR", "usageType은 필수입니다.");
  const data = await (await getRepository()).useCoupon(userId(req), req.params.id, body.pin, body.qrToken, body.usageType, body.verificationMethod);
  res.json({ data });
}));

router.post("/consumer/orders", handle(async (req, res) => {
  const body = (req.body ?? {}) as CreateOrderRequest;
  if (!body.userCouponId || !body.usageType) return sendError(res, 400, "VALIDATION_ERROR", "userCouponId와 usageType은 필수입니다.");
  res.status(201).json({ data: await (await getRepository()).createOrder(userId(req), body.userCouponId, body.usageType) });
}));

router.post("/consumer/reservations", handle(async (req, res) => {
  const body = (req.body ?? {}) as CreateReservationRequest;
  if (!body.userCouponId || !body.visitDate || !body.visitTime || !body.partySize) return sendError(res, 400, "VALIDATION_ERROR", "예약 날짜, 시간, 인원은 필수입니다.");
  res.status(201).json({ data: await (await getRepository()).createReservation(userId(req), body) });
}));

router.get("/consumer/me/coupons", handle(async (req, res) => { res.json({ data: await (await getRepository()).listUserCoupons(userId(req)) }); }));
router.get("/consumer/me/campaigns", handle(async (req, res) => { res.json({ data: await (await getRepository()).listCampaigns(userId(req)) }); }));
// Merchant compatibility routes. The preview uses this in-memory shared store when the
// real public backend URL is not configured.
router.get("/stores/:storeId/coupons", handle(async (req, res) => { res.json({ data: listMerchantCoupons(req.params.storeId) }); }));
router.post("/stores/:storeId/coupons", handle(async (req, res) => {
  const body = req.body ?? {};
  const metadataInput = objectRecord(body.metadata);
  const targetRegionCodes = normalizeAdminRegionTargetCodes(metadataInput.targetRegionCodes ?? metadataInput.districts);
  const metadata = { ...metadataInput, targetRegionCodes, merchantInfo: { ...objectRecord(metadataInput.merchantInfo), storeId: req.params.storeId }, branchName: metadataInput.branchName ?? "본점", merchantName: metadataInput.merchantName ?? "팅커벨 제휴 매장" };
  const created = createSharedDraft(req.params.storeId, { ...body, metadata });
  notifySharedChange("created", created.id, created.store_id);
  res.status(201).json({ data: created });
}));
router.post("/coupons/:couponId/publish", handle(async (req, res) => { const coupon = publishSharedCoupon(req.params.couponId); notifySharedChange("published", coupon.id, coupon.store_id); res.json({ data: coupon }); }));
router.patch("/coupons/:couponId", handle(async (req, res) => { const coupon = updateSharedCoupon(req.params.couponId, req.body ?? {}); notifySharedChange("updated", coupon.id, coupon.store_id); res.json({ data: coupon }); }));
router.post("/coupons/:couponId/status", handle(async (req, res) => { const coupon = setSharedCouponStatus(req.params.couponId, req.body?.status === "paused" ? "paused" : "active"); notifySharedChange(coupon.status, coupon.id, coupon.store_id); res.json({ data: coupon }); }));
router.post("/coupons/:couponId/quantity", handle(async (req, res) => { const coupon = addSharedQuantity(req.params.couponId, Number(req.body?.add)); notifySharedChange("quantity_adjusted", coupon.id, coupon.store_id); res.json({ data: coupon }); }));
router.post("/coupons/:couponId/end", handle(async (req, res) => { const coupon = setSharedCouponStatus(req.params.couponId, "ended"); notifySharedChange("ended", coupon.id, coupon.store_id); res.json({ data: coupon }); }));
router.post("/coupons/:couponId/archive", handle(async (req, res) => { const coupon = setSharedCouponStatus(req.params.couponId, "archived"); notifySharedChange("archived", coupon.id, coupon.store_id); res.json({ data: coupon }); }));
router.post("/stores/:storeId/redemptions", handle(async (req, res) => { const rows = listSharedWallet(userId(req)); const issue = rows.find(item => item.redemption_code === req.body?.code); if (!issue) return sendError(res, 404, "NOT_FOUND", "사용할 쿠폰을 찾을 수 없습니다."); const redeemed = redeemSharedIssue(userId(req), issue.id); notifySharedChange("redeemed", redeemed.coupon_id, redeemed.snapshot.store_id); res.json({ data: redeemed }); }));

// Shared consumer API compatibility routes. These mirror the public contract so the preview
// uses the same bridge as the deployed consumer app.
router.get("/coupons", handle(async (req, res) => {
  const parsedRegionCodes = parseRegionCodeQuery(req.query.regionCodes ?? req.query.districts);
  if (parsedRegionCodes.invalid) return sendError(res, 400, "VALIDATION_ERROR", "regionCodes는 유효한 10자리 행정동 코드여야 합니다.");
  const regionCodes = parsedRegionCodes.codes ?? [];
  const coupons = await (await getRepository()).listCoupons({ regionCodes: parsedRegionCodes.codes, userId: userId(req) });
  const legacy = coupons.map((coupon) => ({
    id: coupon.couponId, store_id: coupon.merchantId, store_name: coupon.branchName, merchant_name: coupon.merchantName,
    store_metadata: { branchName: coupon.branchName, address: coupon.storeAddress, regionCode: coupon.storeRegionCode, regionLabel: coupon.storeRegionLabel, phone: coupon.phone, businessHours: coupon.businessHours, regularClosedDay: coupon.closedDay, latitude: coupon.latitude, longitude: coupon.longitude },
    title: coupon.title, description: "팅커벨 공통 쿠폰 혜택", terms: "매장 결제 시 쿠폰을 보여주세요.", campaign_kind: "standard",
    metadata: { usageModes: coupon.usageType === "PICKUP" ? ["pickup"] : ["visit"], discountRate: coupon.discountRate, radiusKm: coupon.targetRadiusKm, targetRegionCodes: coupon.targetRegionCodes },
    discount_type: coupon.discountRate >= 100 ? "free" : "percent", discount_value: coupon.discountRate, original_price: coupon.originalPrice, discounted_price: coupon.discountPrice,
    quantity: coupon.remainingQuantity, issued_count: 0, remaining_quantity: coupon.remainingQuantity, starts_at: new Date().toISOString(), ends_at: new Date(Date.now() + 7 * 86400000).toISOString(),
  }));
  const shared = listSharedActive(regionCodes).map(sharedCouponFeed).filter(Boolean);
  res.json({ data: [...shared, ...legacy] });
}));
router.get("/me/coupons", handle(async (req, res) => {
  const rows = await (await getRepository()).listUserCoupons(userId(req));
  const sharedRows = listSharedWallet(userId(req)).map(issue => ({
    id: issue.id, coupon_id: issue.coupon_id, status: issue.status, effective_status: issue.status,
    snapshot: { title: issue.snapshot.title, description: issue.snapshot.description, terms: issue.snapshot.terms, campaignKind: issue.snapshot.campaign_kind, metadata: issue.snapshot.metadata, discountType: issue.snapshot.discount_type, discountValue: issue.snapshot.discount_value, originalPrice: issue.snapshot.original_price, discountedPrice: issue.snapshot.discounted_price, storeId: issue.snapshot.store_id, storeName: issue.snapshot.store_name, merchantName: issue.snapshot.merchant_name, storeMetadata: issue.snapshot.store_metadata },
    redemption_code: issue.redemption_code, claimed_at: issue.claimed_at, expires_at: issue.snapshot.ends_at, redeemed_at: issue.redeemed_at,
  }));
  const legacyRows = rows.map(row => ({
    id: row.id, coupon_id: row.couponId, status: row.status === "ACTIVE" ? "issued" : row.status === "USED" ? "redeemed" : row.status === "EXPIRED" ? "expired" : "revoked", effective_status: row.status,
    snapshot: { title: row.coupon.title, description: "팅커벨 공통 쿠폰 혜택", terms: "매장 결제 시 쿠폰을 보여주세요.", campaignKind: "standard", metadata: { usageModes: row.coupon.usageType === "PICKUP" ? ["pickup"] : ["visit"], discountRate: row.coupon.discountRate }, discountType: row.coupon.discountRate >= 100 ? "free" : "percent", discountValue: row.coupon.discountRate, originalPrice: row.coupon.originalPrice, discountedPrice: row.coupon.discountPrice, storeId: row.coupon.merchantId, storeName: row.coupon.merchantName, merchantName: row.coupon.merchantName, storeMetadata: { branchName: row.coupon.branchName, address: row.coupon.address, phone: row.coupon.phone } },
    redemption_code: `DG-${row.couponId}`, claimed_at: row.createdAt, expires_at: new Date(Date.now() + 7 * 86400000).toISOString(), redeemed_at: row.status === "USED" ? row.createdAt : null,
  }));
  res.json({ data: [...sharedRows, ...legacyRows] });
}));
router.post("/coupons/:couponId/claims", handle(async (req, res) => {
  const body = (req.body ?? {}) as ClaimCouponRequest;
  const shared = getSharedCoupon(req.params.couponId);
  if (shared) { const issue = claimSharedCoupon(userId(req), req.params.couponId, { ...body, idempotencyKey: req.header("Idempotency-Key") ?? undefined }); notifySharedChange("claimed", issue.coupon_id, shared.store_id); return res.status(201).json({ data: { id: issue.id, coupon_id: issue.coupon_id, status: issue.status, redemption_code: issue.redemption_code, snapshot: { title: issue.snapshot.title, description: issue.snapshot.description, terms: issue.snapshot.terms, campaignKind: issue.snapshot.campaign_kind, metadata: issue.snapshot.metadata, discountType: issue.snapshot.discount_type, discountValue: issue.snapshot.discount_value, originalPrice: issue.snapshot.original_price, discountedPrice: issue.snapshot.discounted_price, storeId: issue.snapshot.store_id, storeName: issue.snapshot.store_name, merchantName: issue.snapshot.merchant_name, storeMetadata: issue.snapshot.store_metadata }, claimed_at: issue.claimed_at, expires_at: issue.snapshot.ends_at, redeemed_at: null } }); }
  const row = await (await getRepository()).claimCoupon(userId(req), req.params.couponId, { ...body, isPremium: req.header("x-user-tier") === "PREMIUM", idempotencyKey: req.header("Idempotency-Key") ?? undefined });
  res.status(201).json({ data: { id: row.id, coupon_id: row.couponId, status: "issued", redemption_code: `DG-${row.couponId}`, snapshot: { title: row.coupon.title, description: "팅커벨 공통 쿠폰 혜택", terms: "매장 결제 시 쿠폰을 보여주세요.", campaignKind: "standard", metadata: { usageModes: row.coupon.usageType === "PICKUP" ? ["pickup"] : ["visit"], discountRate: row.coupon.discountRate }, discountType: row.coupon.discountRate >= 100 ? "free" : "percent", discountValue: row.coupon.discountRate, originalPrice: row.coupon.originalPrice, discountedPrice: row.coupon.discountPrice, storeId: row.coupon.merchantId, storeName: row.coupon.merchantName, merchantName: row.coupon.merchantName, storeMetadata: { branchName: row.coupon.branchName, address: row.coupon.address, phone: row.coupon.phone } }, claimed_at: row.createdAt, expires_at: new Date(Date.now() + 7 * 86400000).toISOString(), redeemed_at: null } });
}));
router.get("/events", (req, res) => {
  res.status(200).set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
  res.write(`event: ready\ndata: {}\n\n`);
  const listener = (event: { action: string; couponId: string; storeId?: string; at: string }) => { res.write(`event: coupon\ndata: ${JSON.stringify(event)}\n\n`); };
  sharedEventListeners.add(listener);
  const heartbeat = setInterval(() => res.write(`: heartbeat ${Date.now()}\n\n`), 15000);
  req.on("close", () => { clearInterval(heartbeat); sharedEventListeners.delete(listener); });
});
router.get("/health", (_req, res) => res.json({ ok: true, source: process.env.API_DEV_FALLBACK === "true" ? "development-fallback" : "postgresql" }));

export const consumerApiRouter = router;
