import { z } from "zod";
import type { CouponLifecycle, ReservationLifecycle, StoreLifecycle } from "@shared/bridge-contracts";
import { publicProcedure, router } from "../_core/trpc";
import { centralStore, DEMO_STORE_ID } from "./central-store";
import { isAdminRegionTargetCode } from "../../packages/region-picker/src/regions";

const publicId = z.string().min(1).max(256);
const regionTargetCode = z.string().trim().min(1).max(32).refine(isAdminRegionTargetCode, "대상 지역 코드는 공통 행정구역 데이터에 있어야 합니다.");
const couponMediaInput = z.object({
  id: z.string().trim().min(1).max(128),
  kind: z.enum(["image", "video"]),
  name: z.string().trim().max(255),
  dataUrl: z.string().min(1).max(40_000_000),
  posterDataUrl: z.string().max(5_000_000).optional(),
  durationSeconds: z.number().finite().min(0).max(600).optional(),
});

const createCouponInput = z.object({
  storePublicId: publicId,
  idempotencyKey: z.string().trim().min(8).max(128),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(4000).default(""),
  storeName: z.string().trim().min(1).max(160).optional(),
  storeRegionLabel: z.string().trim().min(1).max(64).optional(),
  specialCutoffTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).optional(),
  specialValidityDays: z.union([z.literal(1), z.literal(2)]).optional(),
  couponType: z.enum(["special", "discount", "trial", "hq_free", "meetup"]).default("discount"),
  discountMode: z.enum(["rate", "amount", "service"]).default("rate"),
  discountValue: z.number().int().min(0).max(10_000_000).default(0),
  originalPrice: z.number().int().min(0).max(100_000_000).default(0),
  serviceGift: z.string().trim().max(255).default(""),
  startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quantity: z.number().int().min(1).max(1_000_000),
  distributionMultiplier: z.union([z.literal(3), z.literal(4), z.literal(5)]).default(3),
  targetRegions: z.array(regionTargetCode).max(100).default([]),
  targetGender: z.enum(["all", "female", "male"]).default("all"),
  targetAges: z.array(z.string().trim().min(1).max(16)).max(20).default([]),
  radiusKm: z.number().int().min(1).max(50).default(5),
  mediaAssetPublicIds: z.array(publicId).max(20).default([]),
  mediaItems: z.array(couponMediaInput).max(10).default([]),
  trialBenefit: z.string().trim().max(255).optional(),
  trialMission: z.string().trim().max(1000).optional(),
  trialRecruitmentGoal: z.number().int().min(1).max(1000).optional(),
  trialRequiredGender: z.enum(["all", "female", "male"]).optional(),
  trialRequiredAgeBands: z.array(z.string().trim().min(1).max(16)).max(10).optional(),
  trialReviewChannels: z.array(z.string().trim().min(1).max(60)).max(10).optional(),
}).superRefine((input, context) => {
  if (input.couponType === "special" && input.specialValidityDays !== 1 && input.specialValidityDays !== 2) context.addIssue({ code: z.ZodIssueCode.custom, path: ["specialValidityDays"], message: "당일 특가는 오늘 또는 내일만 선택할 수 있습니다." });
  if (input.couponType === "special" && !input.specialCutoffTime) context.addIssue({ code: z.ZodIssueCode.custom, path: ["specialCutoffTime"], message: "당일 특가 마감 시각을 선택해 주세요." });
  const encodedMediaBytes = input.mediaItems.reduce((total, item) => total + item.dataUrl.length + (item.posterDataUrl?.length ?? 0), 0);
  if (encodedMediaBytes > 42_000_000) context.addIssue({ code: z.ZodIssueCode.custom, path: ["mediaItems"], message: "쿠폰 사진·영상 합계는 42MB 이하로 선택해 주세요." });
});

const createTrialCampaignInput = z.object({
  storePublicId: publicId,
  idempotencyKey: z.string().trim().min(8).max(128),
  couponPublicId: publicId.optional(),
  title: z.string().trim().min(1).max(160),
  benefit: z.string().trim().max(500).optional(),
  mission: z.string().trim().max(2000).optional(),
  recruitmentGoal: z.number().int().min(1).max(1000),
  requiredGender: z.enum(["all", "female", "male"]).default("all"),
  requiredAgeBands: z.array(z.string().trim().min(1).max(16)).max(10).default(["all"]),
  targetRegionCodes: z.array(regionTargetCode).max(100).default([]),
  reviewChannels: z.array(z.string().trim().min(1).max(60)).min(1).max(10),
  applicationEndsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

const businessDashboard = router({
  summary: publicProcedure.input(z.object({ storePublicId: publicId })).query(({ input }) => {
    centralStore.markProtocol("business-trpc");
    return centralStore.businessSummary(input.storePublicId);
  }),
});

const businessCoupons = router({
  list: publicProcedure.input(z.object({ storePublicId: publicId }).optional()).query(({ input }) => {
    centralStore.markProtocol("business-trpc");
    return centralStore.listCoupons(input?.storePublicId);
  }),
  create: publicProcedure.input(createCouponInput).mutation(({ input }) => {
    centralStore.markProtocol("business-trpc");
    const { coupon, replayed } = centralStore.createCoupon(input);
    return { publicId: coupon.publicId, replayed };
  }),
  setStatus: publicProcedure.input(z.object({ storePublicId: publicId, couponPublicId: publicId, status: z.enum(["active", "paused", "ended", "closed"]) })).mutation(({ input }) => {
    centralStore.markProtocol("business-trpc");
    const coupon = centralStore.getCoupon(input.couponPublicId);
    if (!coupon || coupon.storePublicId !== input.storePublicId) throw new Error("쿠폰을 찾을 수 없습니다.");
    const updated = centralStore.setCouponStatus(input.couponPublicId, input.status as CouponLifecycle);
    return { ok: true, status: updated.status };
  }),
  redemptionHistory: publicProcedure.input(z.object({ storePublicId: publicId })).query(({ input }) => {
    centralStore.markProtocol("business-trpc");
    return centralStore.listRedemptions(input.storePublicId).map(item => ({ publicId: item.publicId, couponPublicId: item.couponPublicId, couponTitle: item.couponTitle, benefitAmount: item.benefitAmount, redeemedAt: item.redeemedAt }));
  }),
  claimsForStore: publicProcedure.input(z.object({ storePublicId: publicId, status: z.enum(["available", "redeemed", "expired", "closed"]).default("available"), limit: z.number().int().min(1).max(200).default(100) })).query(({ input }) => {
    centralStore.markProtocol("business-trpc");
    return centralStore.listClaims(input.storePublicId, input.status === "closed" ? "expired" : input.status, input.limit).map(claim => {
      const coupon = centralStore.getCoupon(claim.couponPublicId);
      return { publicId: claim.publicId, couponPublicId: claim.couponPublicId, couponTitle: coupon?.title ?? "쿠폰", couponStatus: coupon?.status ?? "closed", status: claim.status, claimedAt: claim.claimedAt, startsOn: coupon?.startsOn ?? new Date(), endsOn: coupon?.endsOn ?? new Date() };
    });
  }),
  pinStatus: publicProcedure.input(z.object({ storePublicId: publicId })).query(({ input }) => {
    centralStore.markProtocol("business-trpc");
    return centralStore.pinStatus(input.storePublicId);
  }),
  setPin: publicProcedure.input(z.object({ storePublicId: publicId, pin: z.string().regex(/^\d{4,6}$/) })).mutation(({ input }) => {
    centralStore.markProtocol("business-trpc");
    return centralStore.setStorePin(input.storePublicId, input.pin);
  }),
  redeem: publicProcedure.input(z.object({ storePublicId: publicId, claimPublicId: publicId, pin: z.string().regex(/^\d{4,6}$/), idempotencyKey: z.string().trim().min(8).max(128) })).mutation(({ input }) => {
    centralStore.markProtocol("business-trpc");
    const result = centralStore.redeemCoupon(input.storePublicId, input.claimPublicId, input.idempotencyKey, input.pin);
    return { publicId: result.redemption.publicId, replayed: result.replayed };
  }),
});

const businessBookings = router({
  listForStore: publicProcedure.input(z.object({ storePublicId: publicId })).query(({ input }) => {
    centralStore.markProtocol("business-trpc");
    return centralStore.listReservations(input.storePublicId).map(item => ({
      publicId: item.publicId,
      customerName: item.customerName,
      phone: item.phoneMasked,
      contactAvailable: false,
      contactPurpose: null,
      service: item.service,
      visitDate: item.visitDate,
      visitTime: item.visitTime,
      endTime: item.endTime,
      people: item.people,
      memo: item.memo,
      status: item.status,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));
  }),
  setStatus: publicProcedure.input(z.object({ storePublicId: publicId, bookingPublicId: publicId, status: z.enum(["approved", "visited", "no_show", "cancelled", "declined"]) })).mutation(({ input }) => {
    centralStore.markProtocol("business-trpc");
    const reservation = centralStore.getReservation(input.bookingPublicId);
    if (!reservation || reservation.storePublicId !== input.storePublicId) throw new Error("예약을 찾을 수 없습니다.");
    const updated = centralStore.setReservationStatus(input.bookingPublicId, input.status as ReservationLifecycle);
    return { ok: true, status: updated.status };
  }),
});

export const operationsRouter = router({
  overview: publicProcedure.query(() => centralStore.getSummary()),
  stores: publicProcedure.query(() => centralStore.listStores()),
  coupons: publicProcedure.input(z.object({ storePublicId: publicId.optional() }).optional()).query(({ input }) => centralStore.listCoupons(input?.storePublicId)),
  reservations: publicProcedure.input(z.object({ storePublicId: publicId.optional() }).optional()).query(({ input }) => centralStore.listReservations(input?.storePublicId)),
  events: publicProcedure.input(z.object({ limit: z.number().int().min(1).max(500).default(100), status: z.enum(["queued", "processed", "failed"]).optional() })).query(({ input }) => centralStore.listEvents(input.limit, input.status)),
  acknowledgeEvent: publicProcedure.input(z.object({ eventId: publicId })).mutation(({ input }) => {
    const event = centralStore.acknowledgeEvent(input.eventId);
    if (!event) throw new Error("이벤트를 찾을 수 없습니다.");
    return event;
  }),
  setStoreStatus: publicProcedure.input(z.object({ storePublicId: publicId, status: z.enum(["active", "paused"]) })).mutation(({ input }) => centralStore.updateStoreStatus(input.storePublicId, input.status as StoreLifecycle)),
  setCouponStatus: publicProcedure.input(z.object({ couponPublicId: publicId, status: z.enum(["active", "paused", "ended", "closed"]) })).mutation(({ input }) => centralStore.setCouponStatus(input.couponPublicId, input.status as CouponLifecycle, "dashboard")),
  markFreeDistributionSent: publicProcedure.input(z.object({ couponPublicId: publicId })).mutation(({ input }) => centralStore.markFreeDistributionSent(input.couponPublicId)),
  setReservationStatus: publicProcedure.input(z.object({ reservationPublicId: publicId, status: z.enum(["approved", "visited", "no_show", "cancelled", "declined"]) })).mutation(({ input }) => centralStore.setReservationStatus(input.reservationPublicId, input.status as ReservationLifecycle)),
  resetDemo: publicProcedure.mutation(() => {
    centralStore.resetDemoData();
    return centralStore.getSummary();
  }),
});

const businessTrials = router({
  listCampaigns: publicProcedure.input(z.object({ storePublicId: publicId })).query(({ input }) => {
    centralStore.markProtocol("business-trpc");
    return centralStore.listTrialCampaigns(input.storePublicId);
  }),
  createCampaign: publicProcedure.input(createTrialCampaignInput).mutation(({ input }) => {
    centralStore.markProtocol("business-trpc");
    return centralStore.createTrialCampaign(input);
  }),
  setCampaignStatus: publicProcedure.input(z.object({ storePublicId: publicId, campaignPublicId: publicId, status: z.enum(["open", "paused", "closed"]) })).mutation(({ input }) => {
    centralStore.markProtocol("business-trpc");
    const campaign = centralStore.listTrialCampaigns(input.storePublicId).find(item => item.publicId === input.campaignPublicId);
    if (!campaign) throw new Error("체험단 모집을 찾을 수 없습니다.");
    return centralStore.setTrialCampaignStatus(input.campaignPublicId, input.status);
  }),
  listApplications: publicProcedure.input(z.object({ storePublicId: publicId })).query(({ input }) => {
    centralStore.markProtocol("business-trpc");
    centralStore.getStore(input.storePublicId);
    return [] as Array<never>;
  }),
  reviewApplication: publicProcedure.input(z.object({ storePublicId: publicId, applicationPublicId: publicId, status: z.enum(["selected", "rejected", "visited", "closed"]) })).mutation(({ input }) => {
    centralStore.markProtocol("business-trpc");
    centralStore.getStore(input.storePublicId);
    return { ok: false, mockOnly: true, message: "지원자 연동은 아직 저장되지 않는 Mock입니다." };
  }),
});

export const businessBridgeRouter = router({ dashboard: businessDashboard, coupons: businessCoupons, bookings: businessBookings, trials: businessTrials });
export const demoStorePublicId = DEMO_STORE_ID;
