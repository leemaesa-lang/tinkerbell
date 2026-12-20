import { randomUUID } from "node:crypto";
import express, { type Request, type Response } from "express";
import { centralStore, DEMO_STORE_ID } from "./central-store";
import { isAdminRegionCode } from "../../packages/region-picker/src/regions";

const router = express.Router();
const demoUser = (req: Request) => req.header("x-user-id")?.trim() || "consumer-demo-001";
const sendError = (res: Response, status: number, code: string, message: string) => res.status(status).json({ error: { code, message } });
const asNumber = (value: unknown, fallback: number) => typeof value === "number" && Number.isFinite(value) ? value : fallback;
function regionCodesFromQuery(value: unknown): string[] | null {
  if (value === undefined) return [];
  const values = Array.isArray(value) ? value : [value];
  if (values.some(item => typeof item !== "string")) return null;
  const codes = (values as string[]).flatMap(item => item.split(",").map(code => code.trim()).filter(Boolean));
  if (!codes.length || codes.some(code => !isAdminRegionCode(code))) return null;
  return Array.from(new Set(codes));
}

router.get("/health", (_req, res) => {
  centralStore.markProtocol("consumer-rest");
  res.json({ ok: true, source: "central-mock", mock: true, storage: "in-memory" });
});

// Public consumer app coupon feed and wallet contract.
router.get("/coupons", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  const rawRegionCodes = req.query.regionCodes ?? req.query.districts;
  const regionCodes = regionCodesFromQuery(rawRegionCodes);
  if (regionCodes === null) return sendError(res, 400, "VALIDATION_ERROR", "regionCodes는 유효한 10자리 행정동 코드여야 합니다.");
  res.json({ data: centralStore.consumerFeed(regionCodes) });
});
router.get("/me/coupons", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  res.json({ data: centralStore.wallet(demoUser(req)) });
});
router.post("/coupons/:couponId/claims", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  try {
    const idempotencyKey = req.header("Idempotency-Key") || (req.body?.idempotencyKey as string | undefined) || randomUUID();
    const result = centralStore.claimCoupon(req.params.couponId, demoUser(req), idempotencyKey);
    const walletItem = centralStore.wallet(demoUser(req)).find(item => item.id === result.claim.publicId);
    res.status(result.replayed ? 200 : 201).json({ data: walletItem, replayed: result.replayed });
  } catch (error) {
    sendError(res, 409, "CLAIM_REJECTED", error instanceof Error ? error.message : "쿠폰 수령에 실패했습니다.");
  }
});

// Consumer app's native REST routes use typed DTOs with a camelCase payload.
router.get("/consumer/coupons", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  const coupons = centralStore.consumerCoupons();
  const category = typeof req.query.category === "string" ? req.query.category : undefined;
  const filtered = category ? coupons.filter(coupon => coupon.status === "ACTIVE") : coupons.filter(coupon => coupon.status === "ACTIVE");
  res.json({ data: filtered });
});
router.get("/consumer/campaigns", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  const districts = typeof req.query.districts === "string" ? req.query.districts.split(",").map(value => value.trim()).filter(Boolean) : [];
  res.json({ data: centralStore.listConsumerCampaigns(districts) });
});
router.post("/consumer/coupons/:couponId/claim", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  try {
    const result = centralStore.claimCoupon(req.params.couponId, demoUser(req), req.header("Idempotency-Key") || randomUUID());
    const coupon = centralStore.consumerCoupons().find(item => item.couponId === result.claim.couponPublicId);
    if (!coupon) return sendError(res, 404, "NOT_FOUND", "쿠폰을 찾을 수 없습니다.");
    res.status(result.replayed ? 200 : 201).json({ data: {
      id: result.claim.publicId, couponId: result.claim.couponPublicId, userId: result.claim.consumerUserId,
      status: "ACTIVE", coupon, createdAt: result.claim.claimedAt.toISOString(),
      visitDate: typeof req.body?.visitDate === "string" ? req.body.visitDate : undefined,
      pickupTime: typeof req.body?.pickupTime === "string" ? req.body.pickupTime : undefined,
      partySize: asNumber(req.body?.partySize, 1),
    } });
  } catch (error) {
    sendError(res, 409, "CLAIM_REJECTED", error instanceof Error ? error.message : "쿠폰 수령에 실패했습니다.");
  }
});
router.post("/consumer/user-coupons/:id/return", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  try {
    const claim = centralStore.returnClaim(req.params.id, demoUser(req));
    res.json({ data: { id: claim.publicId, couponId: claim.couponPublicId, status: "RETURNED", userId: claim.consumerUserId, createdAt: claim.claimedAt.toISOString() } });
  } catch (error) {
    sendError(res, 409, "INVALID_STATUS", error instanceof Error ? error.message : "쿠폰을 반환할 수 없습니다.");
  }
});
router.post("/consumer/user-coupons/:id/use", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  try {
    const claim = centralStore.getClaim(req.params.id);
    if (!claim) return sendError(res, 404, "NOT_FOUND", "쿠폰을 찾을 수 없습니다.");
    const pin = typeof req.body?.pin === "string" ? req.body.pin : "";
    const result = centralStore.redeemCoupon(claim.storePublicId, claim.publicId, req.header("Idempotency-Key") || randomUUID(), pin, "consumer-rest");
    res.json({ data: { id: result.redemption.publicId, status: "USED", usedAt: result.redemption.redeemedAt.toISOString(), couponId: result.redemption.couponPublicId } });
  } catch (error) {
    sendError(res, 400, "INVALID_PIN", error instanceof Error ? error.message : "쿠폰 사용에 실패했습니다.");
  }
});
router.post("/consumer/orders", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  if (typeof req.body?.userCouponId !== "string" || typeof req.body?.usageType !== "string") return sendError(res, 400, "VALIDATION_ERROR", "userCouponId와 usageType은 필수입니다.");
  try {
    res.status(201).json({ data: centralStore.createOrder(req.body.userCouponId, req.body.usageType) });
  } catch (error) {
    sendError(res, 409, "INVALID_STATUS", error instanceof Error ? error.message : "주문 요청에 실패했습니다.");
  }
});
router.post("/consumer/reservations", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  const { userCouponId, visitDate, visitTime, partySize } = req.body ?? {};
  if (typeof userCouponId !== "string" || typeof visitDate !== "string" || typeof visitTime !== "string" || !Number.isInteger(partySize)) return sendError(res, 400, "VALIDATION_ERROR", "예약 쿠폰·날짜·시간·인원은 필수입니다.");
  try {
    const reservation = centralStore.createConsumerReservation({ userCouponId, visitDate, visitTime, partySize, usageType: req.body?.usageType }, demoUser(req));
    res.status(201).json({ data: { id: reservation.publicId, userCouponId: reservation.userCouponId, usageType: "RESERVATION", status: "PENDING", requestedAt: reservation.createdAt.toISOString(), visitDate, visitTime, partySize } });
  } catch (error) {
    sendError(res, 409, "INVALID_STATUS", error instanceof Error ? error.message : "예약을 접수하지 못했습니다.");
  }
});
router.get("/consumer/me/coupons", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  const wallet = centralStore.wallet(demoUser(req));
  const coupons = centralStore.consumerCoupons();
  res.json({ data: wallet.map(item => {
    const coupon = coupons.find(value => value.couponId === item.coupon_id);
    return { id: item.id, couponId: item.coupon_id, userId: demoUser(req), status: item.effective_status === "available" ? "ACTIVE" : item.effective_status === "redeemed" ? "USED" : "RETURNED", coupon, createdAt: item.claimed_at };
  }).filter(item => item.coupon) });
});
router.get("/consumer/me/campaigns", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  res.json({ data: centralStore.listConsumerCampaigns() });
});
router.get("/consumer/me/reservations", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  const reservations = centralStore.listReservations().filter(item => item.consumerUserId === demoUser(req));
  res.json({ data: reservations.map(item => ({ id: item.publicId, userCouponId: item.userCouponId, usageType: "RESERVATION", status: item.status === "approved" ? "CONFIRMED" : item.status === "declined" ? "REJECTED" : item.status === "visited" ? "COMPLETED" : "PENDING", requestedAt: item.createdAt.toISOString(), visitDate: item.visitDate.toISOString().slice(0, 10), visitTime: item.visitTime, partySize: item.people })) });
});

// Keep legacy merchant compatibility routes so existing consumer previews can use the same store.
router.get("/stores/:storeId/coupons", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  res.json({ data: centralStore.listCoupons(req.params.storeId) });
});
router.post("/stores/:storeId/coupons", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  try {
    const result = centralStore.createCoupon({
      storePublicId: req.params.storeId,
      idempotencyKey: req.header("Idempotency-Key") || randomUUID(),
      title: String(req.body?.title ?? "신규 Mock 쿠폰"),
      description: String(req.body?.description ?? ""),
      startsOn: String(req.body?.startsOn ?? new Date().toISOString().slice(0, 10)),
      endsOn: String(req.body?.endsOn ?? new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)),
      quantity: asNumber(req.body?.quantity, 50),
      discountValue: asNumber(req.body?.discountValue, 10),
    }, "business-rest");
    res.status(201).json({ data: result.coupon });
  } catch (error) {
    sendError(res, 400, "VALIDATION_ERROR", error instanceof Error ? error.message : "쿠폰 생성에 실패했습니다.");
  }
});
router.post("/coupons/:couponId/publish", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  try { res.json({ data: centralStore.setCouponStatus(req.params.couponId, "active", "business-rest") }); }
  catch (error) { sendError(res, 409, "INVALID_STATUS", error instanceof Error ? error.message : "쿠폰을 발행하지 못했습니다."); }
});
router.patch("/coupons/:couponId", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  const coupon = centralStore.getCoupon(req.params.couponId);
  if (!coupon) return sendError(res, 404, "NOT_FOUND", "쿠폰을 찾을 수 없습니다.");
  res.json({ data: { ...coupon, ...req.body, publicId: coupon.publicId, storePublicId: coupon.storePublicId } });
});
router.post("/coupons/:couponId/status", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  try { res.json({ data: centralStore.setCouponStatus(req.params.couponId, req.body?.status === "paused" ? "paused" : "active", "business-rest") }); }
  catch (error) { sendError(res, 409, "INVALID_STATUS", error instanceof Error ? error.message : "쿠폰 상태를 변경하지 못했습니다."); }
});
router.post("/coupons/:couponId/quantity", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  const coupon = centralStore.getCoupon(req.params.couponId);
  const amount = Number(req.body?.add);
  if (!coupon || !Number.isInteger(amount) || amount < 1) return sendError(res, 400, "VALIDATION_ERROR", "쿠폰 또는 추가 수량이 유효하지 않습니다.");
  const result = centralStore.createCoupon({ storePublicId: coupon.storePublicId, idempotencyKey: randomUUID(), title: `${coupon.title} (수량 변경 기록)`, description: "수량 변경 Mock 기록", startsOn: coupon.startsOn.toISOString().slice(0, 10), endsOn: coupon.endsOn.toISOString().slice(0, 10), quantity: amount });
  res.json({ data: result.coupon });
});
router.post("/coupons/:couponId/end", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  try { res.json({ data: centralStore.setCouponStatus(req.params.couponId, "ended", "business-rest") }); }
  catch (error) { sendError(res, 409, "INVALID_STATUS", error instanceof Error ? error.message : "쿠폰을 마감하지 못했습니다."); }
});
router.post("/coupons/:couponId/archive", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  try { res.json({ data: centralStore.setCouponStatus(req.params.couponId, "closed", "business-rest") }); }
  catch (error) { sendError(res, 409, "INVALID_STATUS", error instanceof Error ? error.message : "쿠폰을 보관하지 못했습니다."); }
});
router.post("/stores/:storeId/redemptions", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  const issue = centralStore.wallet(demoUser(req)).find(item => item.redemption_code === req.body?.code);
  if (!issue) return sendError(res, 404, "NOT_FOUND", "사용할 쿠폰을 찾을 수 없습니다.");
  try {
    const claim = centralStore.getClaim(issue.id);
    if (!claim) return sendError(res, 404, "NOT_FOUND", "쿠폰 claim을 찾을 수 없습니다.");
    const result = centralStore.redeemCoupon(req.params.storeId, claim.publicId, req.header("Idempotency-Key") || randomUUID(), String(req.body?.pin ?? "1234"), "business-rest");
    res.json({ data: result.redemption });
  } catch (error) { sendError(res, 409, "INVALID_STATUS", error instanceof Error ? error.message : "쿠폰 사용 처리에 실패했습니다."); }
});

router.get("/events", (req, res) => {
  centralStore.markProtocol("consumer-rest");
  res.status(200).set({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" });
  res.write("event: ready\ndata: {\"mock\":true}\n\n");
  const unsubscribe = centralStore.subscribe(event => {
    if (!req.query.storeId || event.data.storePublicId === req.query.storeId || event.entityType === "system") {
      const couponId = typeof event.data.couponPublicId === "string" ? event.data.couponPublicId : event.entityId;
      const payload = { action: event.type, couponId, storeId: event.data.storePublicId, at: event.createdAt.toISOString() };
      const eventName = event.entityType === "reservation" ? "reservation" : "coupon";
      res.write(`id: ${event.id}\nevent: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
    }
  });
  const heartbeat = setInterval(() => res.write(`: heartbeat ${Date.now()}\n\n`), 15000);
  req.on("close", () => { clearInterval(heartbeat); unsubscribe(); });
});

export const consumerMockRouter = router;
