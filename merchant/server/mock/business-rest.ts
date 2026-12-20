import express from "express";
import { randomUUID } from "node:crypto";
import { centralStore, couponExpiryAt } from "./central-store";

const router = express.Router();
const DISCLAIMER = "주요 음료는 별도 추가 금액은 현장에서 결제하셔야 합니다.";
const respondError = (res: express.Response, status: number, code: string, message: string) => res.status(status).json({ error: { code, message, requestId: randomUUID() } });
const asString = (value: unknown, fallback = "") => typeof value === "string" ? value : fallback;
const asNumber = (value: unknown, fallback = 0) => typeof value === "number" && Number.isFinite(value) ? value : fallback;

function toBusinessCoupon(coupon: ReturnType<typeof centralStore.getCoupon>) {
  if (!coupon) return null;
  return {
    id: coupon.publicId,
    storeId: coupon.storePublicId,
    title: coupon.title,
    description: coupon.description,
    couponType: coupon.couponType,
    specialValidityDays: coupon.specialValidityDays,
    specialCutoffTime: coupon.specialCutoffTime ?? undefined,
    storeName: coupon.storeName,
    storeRegionLabel: coupon.storeRegionLabel,
    imageUrl: null,
    discountType: coupon.discountMode === "rate" ? "percent" : coupon.discountMode === "amount" ? "amount" : "service",
    discountValue: coupon.discountValue,
    targetRegionCodes: coupon.targetRegions,
    radiusKm: [1, 5, 10, 15].includes(coupon.radiusKm) ? coupon.radiusKm : 5,
    distributionMultiplier: coupon.distributionMultiplier,
    gender: coupon.targetGender,
    ageBands: coupon.targetAges,
    startsAt: coupon.startsOn.toISOString(),
    endsAt: couponExpiryAt(coupon).toISOString(),
    issueQuantity: coupon.quantity,
    issuedCount: coupon.issuedCount,
    usedCount: centralStore.listRedemptions(coupon.storePublicId).filter(item => item.couponPublicId === coupon.publicId).length,
    monthlyClaimLimit: 1,
    status: coupon.status === "ended" ? "expired" : coupon.status,
    disclaimer: DISCLAIMER,
    createdAt: coupon.createdAt.toISOString(),
    updatedAt: coupon.updatedAt.toISOString(),
  };
}

router.get("/v1/business/stores/:storeId/coupons", (req, res) => {
  centralStore.markProtocol("business-rest");
  res.json({ data: centralStore.listCoupons(req.params.storeId).map(coupon => toBusinessCoupon(coupon)) });
});
router.post("/v1/business/stores/:storeId/coupons", (req, res) => {
  centralStore.markProtocol("business-rest");
  const body = req.body ?? {};
  const couponType = (["special", "discount", "trial", "hq_free", "meetup"] as const).find(value => value === body.couponType) ?? "discount";
  const discountType = asString(body.discountType);
  const specialValidityDays = body.specialValidityDays === 1 ? 1 : body.specialValidityDays === 2 ? 2 : undefined;
  try {
    const created = centralStore.createCoupon({
      storePublicId: req.params.storeId,
      idempotencyKey: req.header("Idempotency-Key") || asString(body.idempotencyKey, randomUUID()),
      title: asString(body.title), description: asString(body.description),
      couponType,
      specialValidityDays,
      specialCutoffTime: asString(body.specialCutoffTime) || undefined,
      storeName: asString(body.storeName) || undefined,
      storeRegionLabel: asString(body.storeRegionLabel) || undefined,
      discountMode: discountType === "amount" ? "amount" : discountType === "service" ? "service" : "rate",
      discountValue: asNumber(body.discountValue), originalPrice: asNumber(body.originalPrice),
      startsOn: asString(body.startsAt, new Date().toISOString().slice(0, 10)).slice(0, 10),
      endsOn: asString(body.endsAt, new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)).slice(0, 10),
      quantity: asNumber(body.issueQuantity, 50),
      distributionMultiplier: [3, 4, 5].includes(body.distributionMultiplier) ? body.distributionMultiplier : 3,
      targetRegions: Array.isArray(body.targetRegionCodes) ? body.targetRegionCodes.filter((item: unknown) => typeof item === "string") : [],
      targetGender: body.gender === "male" || body.gender === "female" ? body.gender : "all",
      targetAges: Array.isArray(body.ageBands) ? body.ageBands.filter((item: unknown) => typeof item === "string") : [],
      radiusKm: [1, 5, 10, 15].includes(body.radiusKm) ? body.radiusKm : 5,
    }, "business-rest");
    res.status(created.replayed ? 200 : 201).json({ data: toBusinessCoupon(created.coupon) });
  } catch (error) {
    respondError(res, 400, "invalid_coupon", error instanceof Error ? error.message : "쿠폰 생성에 실패했습니다.");
  }
});
router.patch("/v1/business/stores/:storeId/coupons/:couponId/status", (req, res) => {
  centralStore.markProtocol("business-rest");
  const status = req.body?.status;
  if (status !== "active" && status !== "paused") return respondError(res, 400, "invalid_status", "status는 active 또는 paused여야 합니다.");
  const coupon = centralStore.getCoupon(req.params.couponId);
  if (!coupon || coupon.storePublicId !== req.params.storeId) return respondError(res, 404, "not_found", "쿠폰을 찾을 수 없습니다.");
  try { res.json({ data: toBusinessCoupon(centralStore.setCouponStatus(coupon.publicId, status, "business-rest")) }); }
  catch (error) { respondError(res, 409, "conflict", error instanceof Error ? error.message : "쿠폰 상태를 변경하지 못했습니다."); }
});
router.post("/v1/business/stores/:storeId/coupons/:couponId/close", (req, res) => {
  centralStore.markProtocol("business-rest");
  const coupon = centralStore.getCoupon(req.params.couponId);
  if (!coupon || coupon.storePublicId !== req.params.storeId) return respondError(res, 404, "not_found", "쿠폰을 찾을 수 없습니다.");
  try { res.json({ data: toBusinessCoupon(centralStore.setCouponStatus(coupon.publicId, "closed", "business-rest")) }); }
  catch (error) { respondError(res, 409, "conflict", error instanceof Error ? error.message : "쿠폰을 마감하지 못했습니다."); }
});
router.get("/v1/business/stores/:storeId/coupon-usages", (req, res) => {
  centralStore.markProtocol("business-rest");
  const period = typeof req.query.period === "string" ? req.query.period : undefined;
  const rows = centralStore.listRedemptions(req.params.storeId).filter(item => !period || item.redeemedAt.toISOString().startsWith(period));
  res.json({ data: rows.map(item => ({ id: item.publicId, storeId: item.storePublicId, couponId: item.couponPublicId, claimId: item.claimPublicId, usedAt: item.redeemedAt.toISOString(), discountAmountKrw: item.benefitAmount })) });
});
router.post("/v1/business/stores/:storeId/pin/verify", (req, res) => {
  centralStore.markProtocol("business-rest");
  const pin = asString(req.body?.pin);
  if (!/^\d{4,8}$/.test(pin)) return respondError(res, 400, "invalid_pin", "PIN 형식이 올바르지 않습니다.");
  const verified = centralStore.verifyPin(req.params.storeId, pin);
  res.json({ data: { storeId: req.params.storeId, verified, verifiedAt: verified ? new Date().toISOString() : null } });
});
router.post("/v1/business/stores/:storeId/coupon-redemptions", (req, res) => {
  centralStore.markProtocol("business-rest");
  const body = req.body ?? {};
  const claimId = asString(body.claimId || body.claimPublicId);
  const pin = asString(body.pin);
  if (!claimId || !/^\d{4,8}$/.test(pin)) return respondError(res, 400, "invalid_redemption", "claim ID와 4~8자리 Mock PIN이 필요합니다.");
  try {
    const idempotencyKey = req.header("Idempotency-Key") || asString(body.idempotencyKey, randomUUID());
    const result = centralStore.redeemCoupon(req.params.storeId, claimId, idempotencyKey, pin, "business-rest");
    res.json({ data: { publicId: result.redemption.publicId, replayed: result.replayed, usage: { id: result.redemption.publicId, storeId: result.redemption.storePublicId, couponId: result.redemption.couponPublicId, claimId: result.redemption.claimPublicId, usedAt: result.redemption.redeemedAt.toISOString(), discountAmountKrw: result.redemption.benefitAmount }, usageFee: { amountKrw: 1000, status: "not_connected", referenceId: null } } });
  } catch (error) { respondError(res, 409, "redemption_rejected", error instanceof Error ? error.message : "사용 완료를 기록하지 못했습니다."); }
});
router.get("/v1/business/accounts/:accountId/subscription", (req, res) => {
  centralStore.markProtocol("business-rest");
  res.json({ data: { accountId: req.params.accountId, status: "not_connected", planName: "정회원 Mock", monthlyFeeKrw: 10000, nextBillingAt: null, billingProvider: "none" } });
});
router.get("/v1/business/stores/:storeId/partner-settlements", (req, res) => {
  centralStore.markProtocol("business-rest");
  const period = typeof req.query.period === "string" ? req.query.period : new Date().toISOString().slice(0, 7);
  res.json({ data: [{ id: `mock-${req.params.storeId}-${period}`, storeId: req.params.storeId, period, status: "not_connected", commissionPercent: 20, subscriptionRevenueKrw: 0, commissionKrw: 0, currency: "KRW" }] });
});
router.post("/v1/notifications/sms", (req, res) => {
  centralStore.markProtocol("business-rest");
  const phone = asString(req.body?.toPhoneE164);
  res.json({ data: { requestId: randomUUID(), accepted: true, provider: "mock", recipientMasked: phone.length > 4 ? `${phone.slice(0, 3)}***${phone.slice(-2)}` : "***", status: "mock_accepted" } });
});
router.post("/v1/notifications/alimtalk", (req, res) => {
  centralStore.markProtocol("business-rest");
  const phone = asString(req.body?.toPhoneE164);
  res.json({ data: { requestId: randomUUID(), accepted: true, provider: "mock", recipientMasked: phone.length > 4 ? `${phone.slice(0, 3)}***${phone.slice(-2)}` : "***", status: "mock_accepted" } });
});

export const businessMockRestRouter = router;
