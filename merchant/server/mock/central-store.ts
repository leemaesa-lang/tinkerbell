import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import type {
  BridgeProtocol,
  CentralClaimRecord,
  CentralCouponRecord,
  CentralEventRecord,
  CentralRedemptionRecord,
  CentralReservationRecord,
  CentralStoreRecord,
  CentralTrialCampaignRecord,
  CouponMediaPayload,
  ConsumerCouponMedia,
  ConsumerTrialCampaign,
  CouponLifecycle,
  EventLifecycle,
  ReservationLifecycle,
  StoreLifecycle,
} from "@shared/bridge-contracts";
import { adminRegionMatchesTarget, adminRegionTargetLabel, findAdminRegionCode, isAdminRegionTargetCode } from "../../packages/region-picker/src/regions";

export const DEMO_STORE_ID = "550e8400-e29b-41d4-a716-446655440001";
const DEMO_USER_ID = "consumer-demo-001";
const MOCK_PIN_HASH = createHash("sha256").update("1234").digest("hex");
const requiredAdminRegionCode = (province: string, district: string, dong: string) => {
  const code = findAdminRegionCode(province, district, dong);
  if (!code) throw new Error(`공유 행정구역 코드 누락: ${province} ${district} ${dong}`);
  return code;
};
const YEOKSAM_1_DONG_CODE = requiredAdminRegionCode("서울특별시", "강남구", "역삼1동");
const YEOKSAM_2_DONG_CODE = requiredAdminRegionCode("서울특별시", "강남구", "역삼2동");
function normalizeRegionTargets(targets: string[] | undefined): string[] {
  const uniqueTargets = Array.from(new Set((targets ?? []).map((target) => target.trim())));
  const invalid = uniqueTargets.find((target) => !isAdminRegionTargetCode(target));
  if (invalid) throw new Error("대상 지역은 공통 행정동 10자리 코드 또는 등록된 전국·구 전체 코드여야 합니다.");
  return uniqueTargets;
}

export interface CreateCouponInput {
  storePublicId: string;
  idempotencyKey: string;
  title: string;
  description?: string;
  storeName?: string;
  storeRegionLabel?: string;
  specialCutoffTime?: string;
  specialValidityDays?: 1 | 2;
  couponType?: CentralCouponRecord["couponType"];
  discountMode?: CentralCouponRecord["discountMode"];
  discountValue?: number;
  originalPrice?: number;
  serviceGift?: string;
  startsOn: string;
  endsOn: string;
  quantity: number;
  distributionMultiplier?: 3 | 4 | 5;
  targetRegions?: string[];
  targetGender?: "all" | "female" | "male";
  targetAges?: string[];
  radiusKm?: number;
  mediaAssetPublicIds?: string[];
  mediaItems?: CouponMediaPayload[];
  trialBenefit?: string;
  trialMission?: string;
  trialRecruitmentGoal?: number;
  trialRequiredGender?: "all" | "female" | "male";
  trialRequiredAgeBands?: string[];
  trialReviewChannels?: string[];
}

export interface CreateConsumerReservationInput {
  userCouponId: string;
  visitDate: string;
  visitTime: string;
  partySize: number;
  usageType?: string;
}

export interface ProtocolHealth {
  label: string;
  protocol: string;
  connected: boolean;
  status: "ready" | "waiting";
  lastSeen: string | null;
  requestCount: number;
}

const plusDays = (days: number) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date;
};
const dayDate = (days: number) => new Date(`${plusDays(days).toISOString().slice(0, 10)}T00:00:00.000Z`);
function koreaDateKey(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = (type: "year" | "month" | "day") => parts.find(item => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}
function addDateKeyDays(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
function specialCouponCutoffAt(coupon: Pick<CentralCouponRecord, "endsOn" | "specialCutoffTime">): Date | null {
  const time = coupon.specialCutoffTime?.trim();
  if (!time || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const timestamp = Date.parse(`${coupon.endsOn.toISOString().slice(0, 10)}T${time}:00+09:00`);
  return Number.isFinite(timestamp) ? new Date(timestamp) : null;
}
export function couponExpiryAt(coupon: CentralCouponRecord): Date {
  if (coupon.couponType === "special") return specialCouponCutoffAt(coupon) ?? new Date(0);
  return new Date(coupon.endsOn.getTime() + 86_399_999);
}
function couponIsExpired(coupon: CentralCouponRecord, now = new Date()): boolean {
  if (coupon.couponType === "special") {
    const cutoff = specialCouponCutoffAt(coupon);
    return !cutoff || now.getTime() >= cutoff.getTime();
  }
  return coupon.endsOn.toISOString().slice(0, 10) < koreaDateKey(now);
}
const clone = <T>(value: T): T => structuredClone(value);
function compactRegionLabel(value?: string | null): string {
  const addressLike = (value ?? "").trim().split(/[\n,]/)[0]?.trim() ?? "";
  const withoutNeighborhoodNumber = addressLike.replace(/\s*\d*(?:동|읍|면|리)$/u, "").trim();
  const lastPart = withoutNeighborhoodNumber.split(/\s+/).filter(Boolean).at(-1) ?? "";
  return lastPart.replace(/(?:특별자치도|특별시|광역시|자치시|시|군|구|도)$/u, "").trim();
}

class CentralMockStore {
  private stores = new Map<string, CentralStoreRecord>();
  private coupons = new Map<string, CentralCouponRecord>();
  private couponMedia = new Map<string, CouponMediaPayload[]>();
  private trialCampaigns = new Map<string, CentralTrialCampaignRecord>();
  private trialCampaignByCoupon = new Map<string, string>();
  private trialCampaignKeys = new Map<string, string>();
  private claims = new Map<string, CentralClaimRecord>();
  private reservations = new Map<string, CentralReservationRecord>();
  private redemptions = new Map<string, CentralRedemptionRecord>();
  private events: CentralEventRecord[] = [];
  private listeners = new Set<(event: CentralEventRecord) => void>();
  private couponKeys = new Map<string, string>();
  private claimKeys = new Map<string, string>();
  private redemptionKeys = new Map<string, string>();
  private orders = new Map<string, { id: string; userCouponId: string; usageType: string; status: string; requestedAt: string }>();
  private pinHashes = new Map<string, string>();
  private protocolHealth = new Map<BridgeProtocol, { lastSeen: string | null; requestCount: number }>();
  readonly startedAt = new Date();
  private resetAt = new Date();

  constructor() {
    this.resetDemoData();
  }

  resetDemoData() {
    this.stores.clear();
    this.coupons.clear();
    this.couponMedia.clear();
    this.trialCampaigns.clear();
    this.trialCampaignByCoupon.clear();
    this.trialCampaignKeys.clear();
    this.claims.clear();
    this.reservations.clear();
    this.redemptions.clear();
    this.events = [];
    this.couponKeys.clear();
    this.claimKeys.clear();
    this.redemptionKeys.clear();
    this.orders.clear();
    this.pinHashes.clear();
    this.protocolHealth.clear();
    this.resetAt = new Date();

    const now = new Date();
    const todayKey = koreaDateKey(now);
    const tomorrowKey = addDateKeyDays(todayKey, 1);
    const store: CentralStoreRecord = {
      publicId: DEMO_STORE_ID,
      name: "팅커벨 역삼점",
      category: "카페 · 디저트",
      district: "역삼1동",
      address: "서울 강남구 테헤란로 123",
      phone: "02-555-0100",
      operatingStatus: "open",
      status: "active",
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    this.stores.set(store.publicId, store);
    this.pinHashes.set(store.publicId, MOCK_PIN_HASH);

    const samples: Array<Pick<CentralCouponRecord, "publicId" | "title" | "description" | "couponType" | "discountMode" | "discountValue" | "originalPrice" | "quantity" | "status"> & Partial<CentralCouponRecord>> = [
      { publicId: "550e8400-e29b-41d4-a716-446655440101", title: "아메리카노 1+1", description: "테스트용 대표 쿠폰", couponType: "discount", discountMode: "rate", discountValue: 50, originalPrice: 6000, quantity: 120, status: "active", issuedCount: 37, remaining: 120, targetRegions: [YEOKSAM_1_DONG_CODE, YEOKSAM_2_DONG_CODE] },
      { publicId: "550e8400-e29b-41d4-a716-446655440102", title: "디저트 세트 2,000원 할인", description: "Mock API 공유 데이터 확인용", couponType: "special", specialValidityDays: 2, specialCutoffTime: "23:59", discountMode: "amount", discountValue: 2000, originalPrice: 12000, quantity: 80, status: "active", issuedCount: 22, remaining: 80, targetRegions: [YEOKSAM_1_DONG_CODE] },
      { publicId: "550e8400-e29b-41d4-a716-446655440103", title: "신메뉴 체험단 모집", description: "신메뉴를 체험하고 리뷰를 남겨 주세요.", couponType: "trial", discountMode: "service", discountValue: 0, originalPrice: 0, quantity: 10, status: "active", issuedCount: 4, remaining: 10, targetRegions: [YEOKSAM_1_DONG_CODE] },
      { publicId: "550e8400-e29b-41d4-a716-446655440104", title: "첫 방문 무료 음료", description: "관리자 무료 발송 처리 대기 Mock 쿠폰입니다.", couponType: "hq_free", discountMode: "service", discountValue: 0, originalPrice: 0, quantity: 50, status: "active", issuedCount: 0, remaining: 50, targetRegions: [YEOKSAM_1_DONG_CODE] },
    ];
    samples.forEach((sample, index) => {
      const createdAt = sample.couponType === "special" ? now : plusDays(-index - 1);
      const coupon: CentralCouponRecord = {
        publicId: sample.publicId,
        storePublicId: store.publicId,
        title: sample.title,
        description: sample.description,
        specialCutoffTime: sample.specialCutoffTime ?? null,
        specialValidityDays: sample.specialValidityDays,
        couponType: sample.couponType,
        discountMode: sample.discountMode,
        discountValue: sample.discountValue,
        originalPrice: sample.originalPrice,
        serviceGift: sample.couponType === "hq_free" ? "무료 음료" : "",
        startsOn: sample.couponType === "special" ? new Date(`${todayKey}T00:00:00.000Z`) : dayDate(-2),
        endsOn: sample.couponType === "special" ? new Date(`${tomorrowKey}T00:00:00.000Z`) : dayDate(21),
        quantity: sample.quantity,
        distributionMultiplier: 3,
        freeDistributionStatus: sample.couponType === "meetup" ? "not_required" : "pending",
        freeDistributionSentAt: null,
        issuedCount: sample.issuedCount ?? 0,
        remaining: sample.remaining ?? sample.quantity,
        targetRegions: sample.targetRegions ?? [store.district],
        targetGender: "all",
        targetAges: [],
        radiusKm: 5,
        mediaAssetPublicIds: [],
        status: sample.status,
        createdAt,
        updatedAt: createdAt,
      };
      this.coupons.set(coupon.publicId, coupon);
    });

    const trialSample = this.coupons.get("550e8400-e29b-41d4-a716-446655440103")!;
    const trialCampaign: CentralTrialCampaignRecord = {
      publicId: "550e8400-e29b-41d4-a716-446655440501",
      storePublicId: store.publicId,
      couponPublicId: trialSample.publicId,
      title: trialSample.title,
      benefit: "신메뉴 무료 체험",
      mission: trialSample.description,
      recruitmentGoal: trialSample.quantity,
      requiredGender: "all",
      requiredAgeBands: ["all"],
      targetRegionCodes: trialSample.targetRegions,
      reviewChannels: ["instagram", "blog"],
      status: "open",
      applicationEndsOn: trialSample.endsOn.toISOString().slice(0, 10),
      createdAt: trialSample.createdAt,
      updatedAt: trialSample.updatedAt,
    };
    this.trialCampaigns.set(trialCampaign.publicId, trialCampaign);
    this.trialCampaignByCoupon.set(trialSample.publicId, trialCampaign.publicId);

    const activeCoupon = this.coupons.get("550e8400-e29b-41d4-a716-446655440101")!;
    const seededClaim: CentralClaimRecord = {
      publicId: "550e8400-e29b-41d4-a716-446655440201",
      couponPublicId: activeCoupon.publicId,
      storePublicId: store.publicId,
      consumerUserId: DEMO_USER_ID,
      status: "available",
      idempotencyKey: "seeded-claim",
      claimedAt: plusDays(-1),
      redeemedAt: null,
    };
    this.claims.set(seededClaim.publicId, seededClaim);

    const reservation: CentralReservationRecord = {
      publicId: "550e8400-e29b-41d4-a716-446655440301",
      storePublicId: store.publicId,
      userCouponId: seededClaim.publicId,
      consumerUserId: DEMO_USER_ID,
      customerName: "테스트 소비자",
      phoneMasked: "010-****-4321",
      service: "아메리카노 1+1 방문 예약",
      visitDate: dayDate(1),
      visitTime: "14:30",
      endTime: "15:00",
      people: 2,
      memo: "Mock 예약입니다.",
      status: "pending",
      createdAt: plusDays(-1),
      updatedAt: plusDays(-1),
    };
    this.reservations.set(reservation.publicId, reservation);
    this.seedEvent("coupon.created", "business-trpc", "coupon", activeCoupon.publicId, "사업자 앱에서 쿠폰이 발행되었습니다.");
    this.seedEvent("coupon.claimed", "consumer-rest", "claim", seededClaim.publicId, "소비자 앱에서 쿠폰을 수령했습니다.");
    this.seedEvent("reservation.created", "consumer-rest", "reservation", reservation.publicId, "소비자 앱에서 방문 예약이 접수되었습니다.");
  }

  private seedEvent(type: string, source: BridgeProtocol, entityType: CentralEventRecord["entityType"], entityId: string, message: string) {
    this.events.push({ id: randomUUID(), type, source, entityType, entityId, message, status: "processed", createdAt: new Date(), data: {} });
  }

  private pushEvent(type: string, source: BridgeProtocol | "dashboard", entityType: CentralEventRecord["entityType"], entityId: string, message: string, data: Record<string, unknown> = {}) {
    const event: CentralEventRecord = { id: randomUUID(), type, source, entityType, entityId, message, status: "queued", createdAt: new Date(), data: clone(data) };
    this.events.unshift(event);
    this.events = this.events.slice(0, 500);
    for (const listener of this.listeners) listener(clone(event));
    return clone(event);
  }

  subscribe(listener: (event: CentralEventRecord) => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  markProtocol(protocol: BridgeProtocol) {
    const current = this.protocolHealth.get(protocol) ?? { lastSeen: null, requestCount: 0 };
    this.protocolHealth.set(protocol, { lastSeen: new Date().toISOString(), requestCount: current.requestCount + 1 });
  }

  private ensureStore(storePublicId: string) {
    let store = this.stores.get(storePublicId);
    if (!store) {
      const now = new Date();
      store = {
        publicId: storePublicId,
        name: "연동 사업자 매장",
        category: "음식점",
        district: "역삼1동",
        address: "서울 강남구 (Mock 주소)",
        phone: "02-0000-0000",
        operatingStatus: "open",
        status: "active",
        isActive: true,
        createdAt: now,
        updatedAt: now,
      };
      this.stores.set(storePublicId, store);
      this.pinHashes.set(storePublicId, MOCK_PIN_HASH);
    }
    return store;
  }

  listStores() { return clone([...this.stores.values()].sort((a, b) => a.name.localeCompare(b.name, "ko"))); }
  getStore(storePublicId: string) { return clone(this.ensureStore(storePublicId)); }
  listCoupons(storePublicId?: string) {
    return clone([...this.coupons.values()].filter(row => !storePublicId || row.storePublicId === storePublicId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()));
  }
  listTrialCampaigns(storePublicId?: string) {
    return clone([...this.trialCampaigns.values()].filter(row => !storePublicId || row.storePublicId === storePublicId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()));
  }
  listConsumerCampaigns(districts: string[] = []): ConsumerTrialCampaign[] {
    return [...this.trialCampaigns.values()].filter(campaign => {
      if (campaign.status !== "open") return false;
      if (campaign.applicationEndsOn && campaign.applicationEndsOn < new Date().toISOString().slice(0, 10)) return false;
      const store = this.ensureStore(campaign.storePublicId);
      if (store.status !== "active" || !store.isActive) return false;
      if (districts.length && campaign.targetRegionCodes.length && !districts.some(regionCode => campaign.targetRegionCodes.some(targetCode => adminRegionMatchesTarget(targetCode, regionCode)))) return false;
      return true;
    }).map(campaign => {
      const store = this.ensureStore(campaign.storePublicId);
      const coupon = campaign.couponPublicId ? this.coupons.get(campaign.couponPublicId) : undefined;
      const storeName = coupon?.storeName || store.name;
      const regionLabel = compactRegionLabel(coupon?.storeRegionLabel) || compactRegionLabel(store.district) || "지역 정보 없음";
      const media = coupon ? this.consumerMediaFor(coupon.publicId) : [];
      const imageUrl = media.find(item => item.kind === "image")?.url ?? media.find(item => item.kind === "video")?.posterUrl;
      return {
        id: campaign.publicId,
        store_id: store.publicId,
        store_name: storeName,
        title: campaign.title,
        benefit: campaign.benefit,
        mission: campaign.mission,
        recruitment_goal: campaign.recruitmentGoal,
        applicants_count: 0,
        required_gender: campaign.requiredGender,
        required_age_bands: campaign.requiredAgeBands,
        target_region_codes: campaign.targetRegionCodes,
        review_channels: campaign.reviewChannels,
        status: "open" as const,
        application_ends_on: campaign.applicationEndsOn,
        address: regionLabel,
        phone: store.phone,
        image_url: imageUrl,
      };
    });
  }
  createTrialCampaign(input: {
    storePublicId: string; idempotencyKey: string; couponPublicId?: string; title: string; benefit?: string; mission?: string;
    recruitmentGoal: number; requiredGender?: "all" | "female" | "male"; requiredAgeBands?: string[];
    targetRegionCodes?: string[]; reviewChannels: string[]; applicationEndsOn?: string;
  }, source: BridgeProtocol = "business-trpc") {
    this.ensureStore(input.storePublicId);
    const targetRegionCodes = normalizeRegionTargets(input.targetRegionCodes);
    const scope = `${input.storePublicId}:${input.idempotencyKey}`;
    const previousId = this.trialCampaignKeys.get(scope);
    if (previousId) {
      const previous = this.trialCampaigns.get(previousId);
      if (previous) return clone(previous);
    }
    if (input.couponPublicId) {
      const coupon = this.coupons.get(input.couponPublicId);
      if (!coupon || coupon.storePublicId !== input.storePublicId) throw new Error("선택한 체험단 쿠폰을 찾을 수 없습니다.");
    }
    const now = new Date();
    const campaign: CentralTrialCampaignRecord = {
      publicId: randomUUID(), storePublicId: input.storePublicId, couponPublicId: input.couponPublicId ?? null,
      title: input.title.trim(), benefit: input.benefit?.trim() || "매장 체험 혜택", mission: input.mission?.trim() || "체험 후 선택한 채널에 리뷰를 남겨 주세요.",
      recruitmentGoal: input.recruitmentGoal, requiredGender: input.requiredGender ?? "all", requiredAgeBands: input.requiredAgeBands ?? ["all"],
      targetRegionCodes, reviewChannels: input.reviewChannels, status: "draft",
      applicationEndsOn: input.applicationEndsOn ?? null, createdAt: now, updatedAt: now,
    };
    this.trialCampaigns.set(campaign.publicId, campaign);
    this.trialCampaignKeys.set(scope, campaign.publicId);
    if (input.couponPublicId) this.trialCampaignByCoupon.set(input.couponPublicId, campaign.publicId);
    this.pushEvent("trial_campaign.created", source, "trial_campaign", campaign.publicId, `체험단 모집 '${campaign.title}' 초안을 저장했습니다.`, { storePublicId: input.storePublicId, couponPublicId: input.couponPublicId ?? null, status: campaign.status });
    return clone(campaign);
  }
  setTrialCampaignStatus(campaignPublicId: string, status: CentralTrialCampaignRecord["status"], source: BridgeProtocol | "dashboard" = "business-trpc") {
    const campaign = this.trialCampaigns.get(campaignPublicId);
    if (!campaign) throw new Error("체험단 모집을 찾을 수 없습니다.");
    const allowed: Record<CentralTrialCampaignRecord["status"], CentralTrialCampaignRecord["status"][]> = {
      draft: ["open", "closed"], open: ["paused", "closed"], paused: ["open", "closed"], closed: [],
    };
    if (campaign.status !== status && !allowed[campaign.status].includes(status)) throw new Error(`현재 상태 ${campaign.status}에서 ${status}(으)로 변경할 수 없습니다.`);
    const previous = campaign.status;
    campaign.status = status;
    campaign.updatedAt = new Date();
    this.pushEvent("trial_campaign.status_changed", source, "trial_campaign", campaignPublicId, `체험단 '${campaign.title}' 상태가 ${previous} → ${status}(으)로 바뀌었습니다.`, { storePublicId: campaign.storePublicId, previous, status });
    return clone(campaign);
  }
  getCoupon(couponPublicId: string) { const row = this.coupons.get(couponPublicId); return row ? clone(row) : null; }
  listClaims(storePublicId?: string, status?: CentralClaimRecord["status"], limit = 100) {
    return clone([...this.claims.values()].filter(row => (!storePublicId || row.storePublicId === storePublicId) && (!status || row.status === status)).sort((a, b) => b.claimedAt.getTime() - a.claimedAt.getTime()).slice(0, limit));
  }
  getClaim(claimPublicId: string) { const row = this.claims.get(claimPublicId); return row ? clone(row) : null; }
  listReservations(storePublicId?: string) {
    return clone([...this.reservations.values()].filter(row => !storePublicId || row.storePublicId === storePublicId).sort((a, b) => a.visitDate.getTime() - b.visitDate.getTime() || a.visitTime.localeCompare(b.visitTime)));
  }
  getReservation(reservationPublicId: string) {
    const row = this.reservations.get(reservationPublicId);
    return row ? clone(row) : null;
  }
  listRedemptions(storePublicId?: string) {
    return clone([...this.redemptions.values()].filter(row => !storePublicId || row.storePublicId === storePublicId).sort((a, b) => b.redeemedAt.getTime() - a.redeemedAt.getTime()));
  }
  listEvents(limit = 100, status?: EventLifecycle) {
    return clone(this.events.filter(event => !status || event.status === status).slice(0, limit));
  }

  acknowledgeEvent(eventId: string) {
    const event = this.events.find(row => row.id === eventId);
    if (!event) return null;
    event.status = "processed";
    return clone(event);
  }

  updateStoreStatus(storePublicId: string, status: StoreLifecycle) {
    const store = this.ensureStore(storePublicId);
    store.status = status;
    store.isActive = status === "active";
    store.updatedAt = new Date();
    this.pushEvent("store.status_changed", "dashboard", "store", storePublicId, `매장 상태를 ${status === "active" ? "운영" : "중지"}(으)로 변경했습니다.`, { status });
    return clone(store);
  }

  createCoupon(input: CreateCouponInput, source: BridgeProtocol = "business-trpc") {
    this.ensureStore(input.storePublicId);
    const targetRegions = normalizeRegionTargets(input.targetRegions);
    const scope = `${input.storePublicId}:${input.idempotencyKey}`;
    const previousId = this.couponKeys.get(scope);
    if (previousId) {
      const previous = this.coupons.get(previousId);
      if (previous) return { coupon: clone(previous), replayed: true };
    }
    const now = new Date();
    const couponType = input.couponType ?? "discount";
    let startsOn: Date;
    let endsOn: Date;
    if (couponType === "special") {
      if ((input.specialValidityDays !== 1 && input.specialValidityDays !== 2) || !input.specialCutoffTime || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(input.specialCutoffTime)) throw new Error("당일 특가는 오늘 또는 내일과 올바른 마감 시각을 선택해야 합니다.");
      const startDateKey = koreaDateKey(now);
      const endDateKey = addDateKeyDays(startDateKey, input.specialValidityDays - 1);
      const cutoffTimestamp = Date.parse(`${endDateKey}T${input.specialCutoffTime}:00+09:00`);
      if (!Number.isFinite(cutoffTimestamp) || cutoffTimestamp <= now.getTime()) throw new Error("마감 시각이 이미 지났습니다. 오늘은 현재 이후 시각이나 내일을 선택해 주세요.");
      startsOn = new Date(`${startDateKey}T00:00:00.000Z`);
      endsOn = new Date(`${endDateKey}T00:00:00.000Z`);
    } else {
      startsOn = new Date(`${input.startsOn}T00:00:00.000Z`);
      endsOn = new Date(`${input.endsOn}T00:00:00.000Z`);
    }
    if (!Number.isFinite(startsOn.getTime()) || !Number.isFinite(endsOn.getTime()) || endsOn < startsOn) throw new Error("쿠폰 종료일은 시작일보다 빠를 수 없습니다.");
    const coupon: CentralCouponRecord = {
      publicId: randomUUID(),
      storePublicId: input.storePublicId,
      title: input.title.trim(),
      description: input.description ?? "",
      storeName: input.storeName?.trim() || undefined,
      storeRegionLabel: compactRegionLabel(input.storeRegionLabel) || undefined,
      specialCutoffTime: couponType === "special" ? input.specialCutoffTime ?? null : null,
      specialValidityDays: couponType === "special" ? input.specialValidityDays : undefined,
      couponType,
      discountMode: input.discountMode ?? "rate",
      discountValue: input.discountValue ?? 0,
      originalPrice: input.originalPrice ?? 0,
      serviceGift: input.serviceGift ?? "",
      startsOn,
      endsOn,
      quantity: input.quantity,
      distributionMultiplier: input.distributionMultiplier ?? 3,
      freeDistributionStatus: (input.couponType ?? "discount") === "meetup" ? "not_required" : "pending",
      freeDistributionSentAt: null,
      issuedCount: 0,
      remaining: input.quantity,
      targetRegions,
      targetGender: input.targetGender ?? "all",
      targetAges: input.targetAges ?? [],
      radiusKm: input.radiusKm ?? 5,
      mediaAssetPublicIds: input.mediaAssetPublicIds ?? [],
      status: "draft",
      createdAt: now,
      updatedAt: now,
    };
    this.coupons.set(coupon.publicId, coupon);
    this.couponMedia.set(coupon.publicId, clone(input.mediaItems ?? []));
    this.couponKeys.set(scope, coupon.publicId);
    if (coupon.couponType === "trial") {
      const campaign: CentralTrialCampaignRecord = {
        publicId: randomUUID(), storePublicId: coupon.storePublicId, couponPublicId: coupon.publicId,
        title: coupon.title, benefit: input.trialBenefit?.trim() || coupon.serviceGift || "매장 체험 혜택",
        mission: input.trialMission?.trim() || coupon.description || "체험 후 선택한 채널에 리뷰를 남겨 주세요.",
        recruitmentGoal: input.trialRecruitmentGoal ?? coupon.quantity,
        requiredGender: input.trialRequiredGender ?? coupon.targetGender,
        requiredAgeBands: input.trialRequiredAgeBands ?? coupon.targetAges,
        targetRegionCodes: coupon.targetRegions,
        reviewChannels: input.trialReviewChannels ?? ["instagram", "blog"],
        status: "draft", applicationEndsOn: coupon.endsOn.toISOString().slice(0, 10), createdAt: now, updatedAt: now,
      };
      this.trialCampaigns.set(campaign.publicId, campaign);
      this.trialCampaignByCoupon.set(coupon.publicId, campaign.publicId);
    }
    this.pushEvent("coupon.created", source, "coupon", coupon.publicId, `쿠폰 '${coupon.title}'이 Mock 저장소에 생성되었습니다.`, { storePublicId: coupon.storePublicId, status: coupon.status });
    return { coupon: clone(coupon), replayed: false };
  }

  setCouponStatus(couponPublicId: string, status: CouponLifecycle, source: BridgeProtocol | "dashboard" = "business-trpc") {
    const coupon = this.coupons.get(couponPublicId);
    if (!coupon) throw new Error("쿠폰을 찾을 수 없습니다.");
    const allowed: Record<CouponLifecycle, CouponLifecycle[]> = {
      draft: ["active", "paused", "closed"], active: ["paused", "ended", "closed"], paused: ["active", "ended", "closed"], ended: [], closed: [],
    };
    if (coupon.status !== status && !allowed[coupon.status].includes(status)) throw new Error(`현재 상태 ${coupon.status}에서 ${status}(으)로 변경할 수 없습니다.`);
    if (status === "active" && (couponIsExpired(coupon) || coupon.remaining < 1)) throw new Error("종료됐거나 남은 수량이 없는 쿠폰은 활성화할 수 없습니다.");
    const previous = coupon.status;
    coupon.status = status;
    coupon.updatedAt = new Date();
    const trialCampaignId = this.trialCampaignByCoupon.get(couponPublicId);
    const trialCampaign = trialCampaignId ? this.trialCampaigns.get(trialCampaignId) : undefined;
    if (trialCampaign) {
      trialCampaign.status = status === "active" ? "open" : status === "paused" ? "paused" : status === "draft" ? "draft" : "closed";
      trialCampaign.updatedAt = coupon.updatedAt;
    }
    this.pushEvent("coupon.status_changed", source, "coupon", couponPublicId, `쿠폰 '${coupon.title}' 상태가 ${previous} → ${status}(으)로 바뀌었습니다.`, { previous, status, storePublicId: coupon.storePublicId });
    return clone(coupon);
  }

  markFreeDistributionSent(couponPublicId: string) {
    const coupon = this.coupons.get(couponPublicId);
    if (!coupon) throw new Error("쿠폰을 찾을 수 없습니다.");
    if (coupon.couponType !== "hq_free") throw new Error("본사 무료 발송 쿠폰만 관리자 발송 대상입니다.");
    if (coupon.status !== "active") throw new Error("발행 중인 쿠폰만 무료 발송 처리할 수 있습니다.");
    if (coupon.freeDistributionStatus === "sent") return clone(coupon);
    coupon.freeDistributionStatus = "sent";
    coupon.freeDistributionSentAt = new Date();
    coupon.updatedAt = coupon.freeDistributionSentAt;
    this.pushEvent("coupon.free_distribution_sent", "dashboard", "coupon", couponPublicId, `관리자가 '${coupon.title}' 무료 발송을 Mock 처리했습니다. 실제 문자·푸시는 전송되지 않았습니다.`, {
      storePublicId: coupon.storePublicId, couponType: coupon.couponType, distributionTarget: coupon.quantity * coupon.distributionMultiplier,
      freeDistributionStatus: coupon.freeDistributionStatus, mockOnly: true,
    });
    return clone(coupon);
  }

  consumerFeed(districts: string[] = [], now = new Date()) {
    const today = koreaDateKey(now);
    return [...this.coupons.values()].filter(coupon => {
      const startsOn = coupon.startsOn.toISOString().slice(0, 10);
      const endsOn = coupon.endsOn.toISOString().slice(0, 10);
      if (coupon.status !== "active" || startsOn > today || coupon.remaining < 1) return false;
      if (coupon.couponType === "special" ? couponIsExpired(coupon, now) : endsOn < today) return false;
      if (coupon.couponType === "trial") return false;
      if (coupon.couponType === "hq_free" && coupon.freeDistributionStatus !== "sent") return false;
      if (districts.length && coupon.targetRegions.length && !districts.some(regionCode => coupon.targetRegions.some(targetCode => adminRegionMatchesTarget(targetCode, regionCode)))) return false;
      const store = this.ensureStore(coupon.storePublicId);
      return store.status === "active" && store.isActive;
    }).map(coupon => {
      const store = this.ensureStore(coupon.storePublicId);
      const storeName = coupon.storeName || store.name;
      const regionLabel = compactRegionLabel(coupon.storeRegionLabel) || compactRegionLabel(store.district) || "지역 정보 없음";
      const mediaItems = this.consumerMediaFor(coupon.publicId);
      const primaryImage = mediaItems.find(item => item.kind === "image")?.url ?? mediaItems.find(item => item.kind === "video")?.posterUrl;
      const primaryVideo = mediaItems.find(item => item.kind === "video")?.url;
      const percent = coupon.discountMode === "rate" ? coupon.discountValue : coupon.originalPrice > 0 ? Math.round(coupon.discountValue / coupon.originalPrice * 100) : 0;
      const discountType = coupon.discountMode === "service" ? "free" : coupon.discountMode === "amount" ? "fixed" : "percent";
      const discounted = coupon.discountMode === "service" ? 0 : coupon.discountMode === "amount" ? Math.max(0, coupon.originalPrice - coupon.discountValue) : Math.round(coupon.originalPrice * (100 - Math.min(100, coupon.discountValue)) / 100);
      return {
        id: coupon.publicId,
        store_id: store.publicId,
        store_name: storeName,
        merchant_name: storeName,
        store_metadata: { branchName: regionLabel, address: regionLabel, phone: store.phone, businessHours: { open: "09:00", close: "21:00" }, regularClosedDay: "없음" },
        region_label: regionLabel,
        title: coupon.title,
        description: coupon.description || "팅커벨 공통 쿠폰 혜택",
        terms: "Mock 연동 테스트 데이터입니다. 실제 결제·정산은 진행되지 않습니다.",
        campaign_kind: coupon.couponType === "trial" ? "experience" as const : "standard" as const,
        coupon_type: coupon.couponType,
        metadata: { usageModes: ["visit"], discountRate: percent, radiusKm: coupon.radiusKm, districts: coupon.targetRegions, usageStartDate: coupon.startsOn.toISOString().slice(0, 10), usageEndDate: coupon.endsOn.toISOString().slice(0, 10), specialCutoffTime: coupon.specialCutoffTime ?? undefined },
        discount_type: discountType as "percent" | "fixed" | "free",
        discount_value: coupon.discountValue,
        original_price: coupon.originalPrice || null,
        discounted_price: coupon.originalPrice ? discounted : null,
        quantity: coupon.remaining,
        issued_count: coupon.issuedCount,
        remaining_quantity: coupon.remaining,
        starts_at: coupon.startsOn.toISOString(),
        ends_at: couponExpiryAt(coupon).toISOString(),
        usage_start_date: coupon.startsOn.toISOString().slice(0, 10),
        usage_end_date: coupon.endsOn.toISOString().slice(0, 10),
        special_cutoff_time: coupon.specialCutoffTime ?? undefined,
        imageUrl: primaryImage,
        mediaUrl: primaryImage,
        videoUrl: primaryVideo,
        mediaType: primaryVideo ? "video" : primaryImage ? "image" : undefined,
        media_items: mediaItems,
        status: coupon.status,
        issuedAt: coupon.createdAt.toISOString(),
      };
    });
  }

  private consumerMediaFor(couponPublicId: string): ConsumerCouponMedia[] {
    return (this.couponMedia.get(couponPublicId) ?? []).map(item => ({
      id: item.id,
      kind: item.kind,
      name: item.name,
      url: item.dataUrl,
      posterUrl: item.posterDataUrl,
      durationSeconds: item.durationSeconds,
    }));
  }

  claimCoupon(couponPublicId: string, userId: string = DEMO_USER_ID, idempotencyKey: string = randomUUID(), now = new Date()) {
    const key = `${userId}:${idempotencyKey}`;
    const previousId = this.claimKeys.get(key);
    if (previousId) {
      const previous = this.claims.get(previousId);
      if (previous && previous.couponPublicId === couponPublicId) return { claim: clone(previous), replayed: true };
      if (previous) throw new Error("같은 요청 키가 다른 쿠폰에 사용되었습니다.");
    }
    const coupon = this.coupons.get(couponPublicId);
    if (!coupon) throw new Error("쿠폰을 찾을 수 없습니다.");
    if (coupon.couponType === "trial") throw new Error("체험단 쿠폰은 체험단 모집에서 신청해 주세요.");
    if (coupon.couponType === "hq_free" && coupon.freeDistributionStatus !== "sent") throw new Error("관리자 무료 발송 처리 후 받을 수 있는 쿠폰입니다.");
    const today = koreaDateKey(now);
    if (coupon.status !== "active" || coupon.startsOn.toISOString().slice(0, 10) > today || couponIsExpired(coupon, now) || coupon.remaining < 1) throw new Error("현재 받을 수 없는 쿠폰입니다.");
    if (coupon.issuedCount >= coupon.quantity * coupon.distributionMultiplier) throw new Error("쿠폰 배포 목표 수량에 도달했습니다.");
    const claim: CentralClaimRecord = {
      publicId: randomUUID(), couponPublicId, storePublicId: coupon.storePublicId, consumerUserId: userId,
      status: "available", idempotencyKey, claimedAt: new Date(), redeemedAt: null,
    };
    coupon.issuedCount += 1;
    coupon.updatedAt = new Date();
    this.claims.set(claim.publicId, claim);
    this.claimKeys.set(key, claim.publicId);
    this.pushEvent("coupon.claimed", "consumer-rest", "claim", claim.publicId, `소비자가 '${coupon.title}' 쿠폰을 수령했습니다.`, { couponPublicId, storePublicId: coupon.storePublicId });
    return { claim: clone(claim), replayed: false };
  }

  wallet(userId = DEMO_USER_ID) {
    return [...this.claims.values()].filter(claim => claim.consumerUserId === userId).sort((a, b) => b.claimedAt.getTime() - a.claimedAt.getTime()).map(claim => {
      const coupon = this.coupons.get(claim.couponPublicId)!;
      const store = this.ensureStore(coupon.storePublicId);
      const discountType = coupon.discountMode === "service" ? "free" : coupon.discountMode === "amount" ? "fixed" : "percent";
      const discountRate = coupon.discountMode === "rate" ? coupon.discountValue : coupon.originalPrice ? Math.round(coupon.discountValue / coupon.originalPrice * 100) : 0;
      const discountedPrice = coupon.discountMode === "service" ? 0 : coupon.discountMode === "amount" ? Math.max(0, coupon.originalPrice - coupon.discountValue) : Math.round(coupon.originalPrice * (100 - Math.min(100, coupon.discountValue)) / 100);
      return {
        id: claim.publicId,
        coupon_id: coupon.publicId,
        status: claim.status === "available" ? "issued" as const : claim.status === "returned" ? "revoked" as const : claim.status,
        effective_status: claim.status,
        snapshot: {
          title: coupon.title, description: coupon.description || "팅커벨 공통 쿠폰 혜택", terms: "Mock 연동 테스트 데이터입니다.", campaignKind: coupon.couponType === "trial" ? "experience" : "standard",
          metadata: { usageModes: ["visit"], discountRate, radiusKm: coupon.radiusKm, districts: coupon.targetRegions }, discountType, discountValue: coupon.discountValue,
          originalPrice: coupon.originalPrice || null, discountedPrice: coupon.originalPrice ? discountedPrice : null,
          storeId: store.publicId, storeName: store.name, merchantName: store.name,
          storeMetadata: { branchName: store.name, address: store.address, phone: store.phone },
        },
        redemption_code: `TB-${claim.publicId.slice(0, 8).toUpperCase()}`,
        claimed_at: claim.claimedAt.toISOString(), expires_at: couponExpiryAt(coupon).toISOString(), redeemed_at: claim.redeemedAt?.toISOString() ?? null,
      };
    });
  }

  consumerCoupons(now = new Date()) {
    return [...this.coupons.values()].filter(coupon =>
      coupon.couponType !== "trial" &&
      (coupon.couponType !== "hq_free" || coupon.freeDistributionStatus === "sent") &&
      (coupon.couponType !== "special" || !couponIsExpired(coupon, now))
    ).map(coupon => {
      const store = this.ensureStore(coupon.storePublicId);
      const storeName = coupon.storeName || store.name;
      const regionLabel = compactRegionLabel(coupon.storeRegionLabel) || compactRegionLabel(store.district) || "지역 정보 없음";
      const mediaItems = this.consumerMediaFor(coupon.publicId);
      const primaryImage = mediaItems.find(item => item.kind === "image")?.url ?? mediaItems.find(item => item.kind === "video")?.posterUrl;
      const primaryVideo = mediaItems.find(item => item.kind === "video")?.url;
      const discountRate = coupon.discountMode === "rate" ? coupon.discountValue : coupon.originalPrice ? Math.round(coupon.discountValue / coupon.originalPrice * 100) : 0;
      const discountPrice = coupon.discountMode === "service" ? 0 : coupon.discountMode === "amount" ? Math.max(0, coupon.originalPrice - coupon.discountValue) : Math.round(coupon.originalPrice * (100 - Math.min(100, coupon.discountValue)) / 100);
      return {
        couponId: coupon.publicId,
        merchantId: store.publicId,
        merchantName: storeName,
        branchName: regionLabel,
        address: regionLabel,
        phone: store.phone,
        businessHours: { open: "09:00", close: "21:00" },
        closedDay: "없음",
        title: coupon.title,
        description: coupon.description,
        couponType: coupon.couponType,
        specialCutoffTime: coupon.specialCutoffTime ?? undefined,
        originalPrice: coupon.originalPrice,
        discountPrice,
        discountRate,
        usageType: "VISIT" as const,
        targetRadiusKm: coupon.radiusKm,
        latitude: 37.501,
        longitude: 127.039,
        targetDongs: coupon.targetRegions.map(adminRegionTargetLabel),
        remainingQuantity: coupon.remaining,
        status: coupon.status === "active" ? "ACTIVE" as const : coupon.status === "paused" ? "PAUSED" as const : coupon.status === "closed" ? "SOLD_OUT" as const : "EXPIRED" as const,
        publishedAt: coupon.createdAt.toISOString(),
        usageStartDate: coupon.startsOn.toISOString().slice(0, 10),
        usageEndDate: coupon.endsOn.toISOString().slice(0, 10),
        imageUrl: primaryImage,
        mediaUrl: primaryImage,
        videoUrl: primaryVideo,
        mediaType: primaryVideo ? "video" : primaryImage ? "image" : undefined,
        mediaItems,
      };
    });
  }

  createConsumerReservation(input: CreateConsumerReservationInput, userId = DEMO_USER_ID) {
    const claim = this.claims.get(input.userCouponId);
    if (!claim || claim.consumerUserId !== userId) throw new Error("예약에 사용할 쿠폰을 찾을 수 없습니다.");
    if (claim.status !== "available") throw new Error("현재 상태에서는 예약할 수 없습니다.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.visitDate) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.visitTime)) throw new Error("예약 날짜 또는 시간이 유효하지 않습니다.");
    const coupon = this.coupons.get(claim.couponPublicId)!;
    const now = new Date();
    const reservation: CentralReservationRecord = {
      publicId: randomUUID(), storePublicId: claim.storePublicId, userCouponId: claim.publicId, consumerUserId: userId,
      customerName: "테스트 소비자", phoneMasked: "010-****-4321", service: coupon.title,
      visitDate: new Date(`${input.visitDate}T00:00:00.000Z`), visitTime: input.visitTime, endTime: null,
      people: Math.max(1, Math.min(30, Math.floor(input.partySize))), memo: "Mock 예약입니다.", status: "pending", createdAt: now, updatedAt: now,
    };
    this.reservations.set(reservation.publicId, reservation);
    this.pushEvent("reservation.created", "consumer-rest", "reservation", reservation.publicId, `소비자 예약이 ${coupon.title} 쿠폰과 연결되었습니다.`, { storePublicId: claim.storePublicId, userCouponId: claim.publicId });
    return clone(reservation);
  }

  setReservationStatus(reservationPublicId: string, status: ReservationLifecycle) {
    const reservation = this.reservations.get(reservationPublicId);
    if (!reservation) throw new Error("예약을 찾을 수 없습니다.");
    const transitions: Record<ReservationLifecycle, ReservationLifecycle[]> = {
      pending: ["approved", "declined", "cancelled"], approved: ["visited", "no_show", "cancelled"], visited: [], no_show: [], cancelled: [], declined: [],
    };
    if (reservation.status !== status && !transitions[reservation.status].includes(status)) throw new Error(`현재 상태 ${reservation.status}에서 ${status}(으)로 변경할 수 없습니다.`);
    const previous = reservation.status;
    reservation.status = status;
    reservation.updatedAt = new Date();
    this.pushEvent("reservation.status_changed", "business-trpc", "reservation", reservationPublicId, `예약 상태가 ${previous} → ${status}(으)로 바뀌었습니다.`, { storePublicId: reservation.storePublicId, previous, status });
    return clone(reservation);
  }

  setStorePin(storePublicId: string, pin: string) {
    this.ensureStore(storePublicId);
    this.pinHashes.set(storePublicId, createHash("sha256").update(pin).digest("hex"));
    return { ok: true, updatedAt: new Date() };
  }

  pinStatus(storePublicId: string) {
    this.ensureStore(storePublicId);
    return { isSet: this.pinHashes.has(storePublicId), updatedAt: this.pinHashes.has(storePublicId) ? this.stores.get(storePublicId)!.updatedAt : null };
  }

  verifyPin(storePublicId: string, pin: string) {
    this.ensureStore(storePublicId);
    const actual = this.pinHashes.get(storePublicId);
    if (!actual) return false;
    const candidate = createHash("sha256").update(pin).digest("hex");
    return timingSafeEqual(Buffer.from(actual, "hex"), Buffer.from(candidate, "hex"));
  }

  redeemCoupon(storePublicId: string, claimPublicId: string, idempotencyKey: string, pin: string, source: BridgeProtocol = "business-trpc") {
    const key = `${storePublicId}:${idempotencyKey}`;
    const previousId = this.redemptionKeys.get(key);
    if (previousId) {
      const previous = this.redemptions.get(previousId);
      if (previous && previous.claimPublicId === claimPublicId) return { redemption: clone(previous), replayed: true };
      if (previous) throw new Error("같은 사용 요청 키가 다른 쿠폰에 사용되었습니다.");
    }
    if (!this.verifyPin(storePublicId, pin)) throw new Error("매장 PIN이 일치하지 않습니다. Mock 데모 PIN은 1234입니다.");
    const claim = this.claims.get(claimPublicId);
    if (!claim || claim.storePublicId !== storePublicId) throw new Error("이 매장에서 사용할 쿠폰을 찾을 수 없습니다.");
    if (claim.status !== "available") throw new Error("이미 사용됐거나 사용할 수 없는 쿠폰입니다.");
    const coupon = this.coupons.get(claim.couponPublicId);
    if (!coupon || coupon.status !== "active" || coupon.remaining < 1) throw new Error("쿠폰이 활성 상태가 아니거나 남은 수량이 없습니다.");
    const now = new Date();
    const redemption: CentralRedemptionRecord = {
      publicId: randomUUID(), storePublicId, couponPublicId: coupon.publicId, claimPublicId,
      couponTitle: coupon.title, benefitAmount: coupon.discountValue, redeemedAt: now, usageFeeStatus: "not_connected",
    };
    claim.status = "redeemed";
    claim.redeemedAt = now;
    coupon.remaining -= 1;
    coupon.status = coupon.remaining < 1 ? "closed" : coupon.status;
    coupon.updatedAt = now;
    this.redemptions.set(redemption.publicId, redemption);
    this.redemptionKeys.set(key, redemption.publicId);
    this.pushEvent("coupon.redeemed", source, "redemption", redemption.publicId, `쿠폰 '${coupon.title}' 사용 완료를 Mock으로 기록했습니다. 실제 과금은 없습니다.`, { storePublicId, couponPublicId: coupon.publicId, claimPublicId, usageFeeStatus: "not_connected" });
    return { redemption: clone(redemption), replayed: false };
  }

  returnClaim(claimPublicId: string, userId = DEMO_USER_ID) {
    const claim = this.claims.get(claimPublicId);
    if (!claim || claim.consumerUserId !== userId) throw new Error("쿠폰을 찾을 수 없습니다.");
    if (claim.status !== "available") throw new Error("현재 상태에서는 쿠폰을 반환할 수 없습니다.");
    claim.status = "returned";
    const coupon = this.coupons.get(claim.couponPublicId)!;
    coupon.issuedCount = Math.max(0, coupon.issuedCount - 1);
    this.pushEvent("coupon.returned", "consumer-rest", "claim", claim.publicId, `소비자가 '${coupon.title}' 쿠폰을 반환했습니다.`, { couponPublicId: coupon.publicId });
    return clone(claim);
  }

  createOrder(userCouponId: string, usageType: string) {
    const claim = this.claims.get(userCouponId);
    if (!claim) throw new Error("쿠폰을 찾을 수 없습니다.");
    const order = { id: randomUUID(), userCouponId, usageType, status: "PENDING", requestedAt: new Date().toISOString() };
    this.orders.set(order.id, order);
    this.pushEvent("order.created", "consumer-rest", "claim", claim.publicId, "소비자 주문 요청을 Mock으로 등록했습니다.", { usageType, storePublicId: claim.storePublicId });
    return clone(order);
  }

  submitMembershipPayment(input: { eventId: string; clientUserId: string; displayName?: string; amount: number; method: "CARD" | "AUTO_DEBIT" | "BANK"; receiptName?: string }) {
    this.markProtocol("consumer-trpc");
    const existing = this.events.find(event => event.type === "membership.payment.submitted" && event.data.eventId === input.eventId);
    if (existing) {
      return {
        event: clone(existing),
        payment: { publicId: existing.entityId, eventId: input.eventId, displayName: "소비자", amount: input.amount, method: input.method, status: "PENDING" as const },
        effectiveUserId: input.clientUserId,
        checkout: { provider: "MOCK", mode: "test", redirectUrl: null },
      };
    }
    const paymentId = randomUUID();
    const payment = { publicId: paymentId, eventId: input.eventId, displayName: "소비자", amount: input.amount, method: input.method, status: "PENDING" as const };
    const event = this.pushEvent("membership.payment.submitted", "consumer-trpc", "payment", paymentId, `소비자 앱에서 ${input.amount.toLocaleString("ko-KR")}원 테스트 결제(${input.method})를 접수했습니다. 실제 청구는 없습니다.`, {
      eventId: input.eventId, paymentId, amount: input.amount, method: input.method, status: "PENDING",
    });
    return { event, payment, effectiveUserId: input.clientUserId, checkout: { provider: "MOCK", mode: "test", redirectUrl: null } };
  }

  confirmTestMembershipPayment(input: { eventId: string; clientUserId: string; periodEnd: string }) {
    this.markProtocol("consumer-trpc");
    const submitted = this.events.find(event => event.type === "membership.payment.submitted" && event.data.eventId === input.eventId);
    if (!submitted) throw new Error("테스트 결제 요청을 찾을 수 없습니다.");
    const confirmed = this.events.find(event => event.type === "membership.payment.mock_confirmed" && event.data.eventId === input.eventId);
    if (confirmed) return { ok: true as const, eventId: input.eventId, status: "MOCK_CONFIRMED" as const, periodEnd: input.periodEnd };
    submitted.status = "processed";
    const event = this.pushEvent("membership.payment.mock_confirmed", "consumer-trpc", "payment", submitted.entityId, "테스트 결제를 Mock으로 승인했습니다. 실제 결제·청구는 발생하지 않았습니다.", {
      eventId: input.eventId, paymentId: submitted.entityId, amount: submitted.data.amount, method: submitted.data.method, status: "MOCK_CONFIRMED", periodEnd: input.periodEnd,
    });
    return { ok: true as const, eventId: input.eventId, status: "MOCK_CONFIRMED" as const, periodEnd: input.periodEnd, event };
  }

  submitPartnerApplication(input: { eventId: string; clientUserId: string; applicantName: string; phone: string; bank: string; accountNumber: string; accountHolder: string; isRecurringSubscription: boolean; isPartnerApplication: boolean; bankbookFileUrl?: string }) {
    this.markProtocol("consumer-trpc");
    const existing = this.events.find(event => event.type === "partner.application.submitted" && event.data.eventId === input.eventId);
    if (existing) return { event: clone(existing), application: { publicId: existing.entityId, eventId: input.eventId, status: "PENDING" as const } };
    const digits = input.accountNumber.replace(/\s/g, "");
    const accountNumberMasked = `•••• ${digits.slice(-4)}`;
    const phoneDigits = input.phone.replace(/\D/g, "");
    const phoneMasked = `010-****-${phoneDigits.slice(-4)}`;
    const applicationId = randomUUID();
    const event = this.pushEvent("partner.application.submitted", "consumer-trpc", "partner_application", applicationId, "소비자 앱에서 파트너 신청을 접수했습니다. 신청자·연락처·계좌 원문은 보관하지 않습니다.", {
      eventId: input.eventId, applicationId, applicant: "신청자(마스킹)", phoneMasked, bank: input.bank, accountNumberMasked,
      recurringSubscription: input.isRecurringSubscription, partnerApplication: input.isPartnerApplication, bankbookAttached: Boolean(input.bankbookFileUrl), status: "PENDING",
    });
    return { event, application: { publicId: applicationId, eventId: input.eventId, status: "PENDING" as const, phoneMasked, bank: input.bank, accountNumberMasked } };
  }

  getSummary() {
    const coupons = [...this.coupons.values()];
    const reservations = [...this.reservations.values()];
    const events = this.events;
    return {
      stats: {
        stores: this.stores.size,
        activeStores: [...this.stores.values()].filter(store => store.status === "active").length,
        coupons: coupons.length,
        activeCoupons: coupons.filter(coupon => coupon.status === "active").length,
        claims: this.claims.size,
        redemptions: this.redemptions.size,
        reservations: reservations.length,
        pendingReservations: reservations.filter(item => item.status === "pending").length,
        queuedEvents: events.filter(event => event.status === "queued").length,
        mockPayments: events.filter(event => event.type === "membership.payment.submitted").length,
        partnerApplications: events.filter(event => event.type === "partner.application.submitted").length,
      },
      connections: {
        consumerRest: this.connection("consumer-rest", "소비자 REST"),
        consumerTrpc: this.connection("consumer-trpc", "소비자 tRPC"),
        businessTrpc: this.connection("business-trpc", "사업자 tRPC"),
        businessRest: this.connection("business-rest", "사업자 REST"),
      },
      storage: { kind: "in-memory", volatile: true, resetAt: this.resetAt.toISOString(), startedAt: this.startedAt.toISOString() },
      mockOnly: true as const,
    };
  }

  private connection(protocol: BridgeProtocol, label: string): ProtocolHealth {
    const state = this.protocolHealth.get(protocol);
    return { label, protocol, connected: true, status: state?.lastSeen ? "ready" : "waiting", lastSeen: state?.lastSeen ?? null, requestCount: state?.requestCount ?? 0 };
  }

  businessSummary(storePublicId: string) {
    const store = this.ensureStore(storePublicId);
    const coupons = this.listCoupons(storePublicId);
    const reservations = this.listReservations(storePublicId);
    const redemptions = this.listRedemptions(storePublicId);
    const today = new Date().toISOString().slice(0, 10);
    return {
      store: { publicId: store.publicId, name: store.name, category: store.category, operatingStatus: store.operatingStatus, isActive: store.isActive },
      coupons: { total: coupons.length, active: coupons.filter(item => item.status === "active").length },
      couponUsesThisMonth: redemptions.filter(item => item.redeemedAt.toISOString().slice(0, 7) === today.slice(0, 7)).length,
      bookings: {
        open: reservations.filter(item => item.status === "pending" || item.status === "approved").length,
        pending: reservations.filter(item => item.status === "pending").length,
        approved: reservations.filter(item => item.status === "approved").length,
      },
      pendingTrialApplications: 0,
      activeTrialCampaigns: 0,
      membership: { plan: "meetup_monthly_presence" as const, status: "inactive" as const, active: false, monthlyPriceKrw: 10_000 },
      recentBookings: reservations.filter(item => item.visitDate.toISOString().slice(0, 10) >= today).slice(0, 5).map(item => ({ publicId: item.publicId, customerName: item.customerName, visitDate: item.visitDate, visitTime: item.visitTime, status: item.status })),
      finance: { status: "not_connected" as const, balance: null, message: "Mock 서버입니다. PG·다날 결제, 실잔액, 송금은 연결되지 않았습니다." },
    };
  }
}

export const centralStore = new CentralMockStore();
