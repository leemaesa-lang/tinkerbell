import assert from "node:assert/strict";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import superjson from "superjson";
import type { AppRouter } from "../server/routers";
import { findAdminRegionCode } from "../packages/region-picker/src/regions";

const origin = (process.env.BRIDGE_ORIGIN || "http://127.0.0.1:3000").replace(/\/+$/, "");
const storePublicId = "550e8400-e29b-41d4-a716-446655440001";
const YEOKSAM_1_DONG_CODE = findAdminRegionCode("서울특별시", "강남구", "역삼1동");
const GURO_1_DONG_CODE = findAdminRegionCode("서울특별시", "구로구", "구로제1동");
if (!YEOKSAM_1_DONG_CODE || !GURO_1_DONG_CODE) throw new Error("공유 행정구역 데이터에 테스트 동 코드가 없습니다.");
const YEOKSAM_REGION_QUERY = new URLSearchParams({ regionCodes: YEOKSAM_1_DONG_CODE }).toString();
const GURO_REGION_QUERY = new URLSearchParams({ regionCodes: GURO_1_DONG_CODE }).toString();
const userId = `bridge-test-${crypto.randomUUID()}`;
const trpc = createTRPCClient<AppRouter>({ links: [httpBatchLink({ url: `${origin}/api/trpc`, transformer: superjson })] });

function koreaDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (type: "year" | "month" | "day") => parts.find(item => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}
function addKoreaDays(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${origin}${path}`, init);
  const payload = await response.json().catch(() => null) as { data?: T; error?: { message?: string } } | null;
  assert.equal(response.ok, true, `${init?.method ?? "GET"} ${path} returned ${response.status}: ${payload?.error?.message ?? ""}`);
  return payload?.data as T;
}

const headers = (idempotencyKey?: string) => ({ "Content-Type": "application/json", "X-User-Id": userId, ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}) });
const startsOn = koreaDateKey();
const tomorrowOn = addKoreaDays(startsOn, 1);
const endsOn = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

async function createPartnerCoupon(couponType: "special" | "trial" | "hq_free", title: string) {
  const modes = {
    special: { discountMode: "amount" as const, discountValue: 2500, originalPrice: 9000 },
    trial: { discountMode: "service" as const, discountValue: 0, originalPrice: 0 },
    hq_free: { discountMode: "rate" as const, discountValue: 100, originalPrice: 10000 },
  };
  const created = await trpc.business.coupons.create.mutate({
    storePublicId, idempotencyKey: crypto.randomUUID(), title, description: "쿠폰 타입·원본 상세 브리지 자동 확인",
    storeName: "솥뚜껑 파전", storeRegionLabel: "산본 1동",
    couponType, ...modes[couponType], serviceGift: "테스트 제공 혜택", startsOn, endsOn: couponType === "special" ? startsOn : endsOn,
    specialCutoffTime: couponType === "special" ? "18:30" : undefined,
    specialValidityDays: couponType === "special" ? 2 : undefined, quantity: 8,
    distributionMultiplier: 3, targetRegions: [YEOKSAM_1_DONG_CODE], targetGender: "all", targetAges: [], radiusKm: 5,
    mediaAssetPublicIds: [],
    mediaItems: couponType === "special" || couponType === "trial" ? [
      { id: `${couponType}-photo`, kind: "image", name: "사업자 업로드 사진", dataUrl: "data:image/png;base64,aW1hZ2U=" },
      { id: `${couponType}-video`, kind: "video", name: "사업자 업로드 영상", dataUrl: "data:video/mp4;base64,dmlkZW8=", posterDataUrl: "data:image/png;base64,cG9zdGVy", durationSeconds: 8 },
    ] : [],
    trialBenefit: "체험단 테스트 혜택", trialMission: "테스트 후기 작성",
    trialRecruitmentGoal: 4, trialRequiredGender: "all", trialRequiredAgeBands: ["all"], trialReviewChannels: ["blog"],
  });
  await trpc.business.coupons.setStatus.mutate({ storePublicId, couponPublicId: created.publicId, status: "active" });
  return created.publicId;
}

async function main() {
  const preflight = await fetch(`${origin}/api/v1/coupons`, {
    method: "OPTIONS",
    headers: {
      Origin: "https://consumer.example.com",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "authorization,content-type,x-tinkerbell-app,x-api-version,idempotency-key",
    },
  });
  assert.equal(preflight.status, 204, `CORS preflight returned ${preflight.status}`);
  assert.equal(preflight.headers.get("access-control-allow-origin"), "*");

  const trpcPreflight = await fetch(`${origin}/api/trpc/integration.submitMembershipPayment`, {
    method: "OPTIONS",
    headers: {
      Origin: "https://consumer.example.com",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type",
    },
  });
  assert.equal(trpcPreflight.status, 204, `consumer tRPC CORS preflight returned ${trpcPreflight.status}`);

  const healthResponse = await fetch(`${origin}/api/v1/health`);
  assert.equal(healthResponse.ok, true, `consumer health returned ${healthResponse.status}`);
  const health = await healthResponse.json() as { ok: boolean; mock: boolean };
  assert.equal(health.ok, true);
  assert.equal(health.mock, true);

  const paymentEventId = crypto.randomUUID();
  const paymentRequest = await trpc.integration.submitMembershipPayment.mutate({
    eventId: paymentEventId, clientUserId: userId, displayName: "샘플 소비자", amount: 10000, method: "CARD",
  });
  assert.equal(paymentRequest.payment.status, "PENDING");
  assert.equal(paymentRequest.checkout.provider, "MOCK");
  const paymentConfirmation = await trpc.integration.confirmTestMembershipPayment.mutate({
    eventId: paymentEventId, clientUserId: paymentRequest.effectiveUserId, periodEnd: new Date(Date.now() + 30 * 86400000).toISOString(),
  });
  assert.equal(paymentConfirmation.status, "MOCK_CONFIRMED");

  const applicationEventId = crypto.randomUUID();
  const partnerApplication = await trpc.integration.submitPartnerApplication.mutate({
    eventId: applicationEventId, clientUserId: userId, displayName: "샘플 신청자", applicantName: "샘플 신청자",
    phone: "010-9999-8888", bank: "테스트은행", accountNumber: "123456789012", accountHolder: "샘플 예금주",
    isRecurringSubscription: true, isPartnerApplication: true,
  });
  assert.equal(partnerApplication.application.status, "PENDING");
  assert(!JSON.stringify(partnerApplication.event.data).includes("123456789012"), "full account number was stored");
  assert(!JSON.stringify(partnerApplication.event.data).includes("010-9999-8888"), "full phone number was stored");
  const integrationEvents = await trpc.ops.events.query({ limit: 200 });
  assert(integrationEvents.some(event => event.type === "membership.payment.mock_confirmed" && event.data.eventId === paymentEventId), "Mock payment was not visible in the admin event queue");
  assert(integrationEvents.some(event => event.type === "partner.application.submitted" && event.data.eventId === applicationEventId), "partner application was not visible in the admin event queue");
  const overview = await trpc.ops.overview.query();
  assert(overview.stats.mockPayments >= 1);
  assert(overview.stats.partnerApplications >= 1);

  const couponCreate = await trpc.business.coupons.create.mutate({
    storePublicId, idempotencyKey: crypto.randomUUID(), title: `API 왕복 테스트 ${Date.now()}`,
    description: "자동 통합 확인용 Mock 쿠폰 원본 설명", storeName: "솥뚜껑 파전", storeRegionLabel: "산본 1동",
    couponType: "discount", discountMode: "rate", discountValue: 15,
    originalPrice: 6000, serviceGift: "", startsOn, endsOn, quantity: 8, distributionMultiplier: 3,
    targetRegions: [YEOKSAM_1_DONG_CODE], targetGender: "all", targetAges: [], radiusKm: 5, mediaAssetPublicIds: [],
    mediaItems: [{ id: "discount-photo", kind: "image", name: "사업자 쿠폰 사진", dataUrl: "data:image/png;base64,aW1hZ2U=" }],
  });
  const couponId = couponCreate.publicId;
  await trpc.business.coupons.setStatus.mutate({ storePublicId, couponPublicId: couponId, status: "active" });

  const feed = await json<Array<{ id: string; coupon_type?: string; store_name: string; region_label?: string; description: string; usage_end_date?: string; media_items?: Array<{ kind: string; url: string; posterUrl?: string }> }>>(`/api/v1/coupons?${YEOKSAM_REGION_QUERY}`);
  assert(feed.some(item => item.id === couponId), "new coupon was not visible in the consumer REST feed");
  const nonTargetFeed = await json<Array<{ id: string }>>(`/api/v1/coupons?${GURO_REGION_QUERY}`);
  assert(!nonTargetFeed.some(item => item.id === couponId), "Yeoksam-targeted coupon leaked into the Guro consumer feed");
  const nameOnlyRegionResponse = await fetch(`${origin}/api/v1/coupons?regionCodes=${encodeURIComponent("역삼1동")}`);
  assert.equal(nameOnlyRegionResponse.status, 400, "consumer feed accepted a name-only region instead of an official code");
  const feedCoupon = feed.find(item => item.id === couponId)!;
  assert.equal(feedCoupon.coupon_type, "discount", "discount type was not preserved in the consumer feed");
  assert.equal(feedCoupon.store_name, "솥뚜껑 파전", "business store name did not reach the consumer feed");
  assert.equal(feedCoupon.region_label, "산본", "consumer feed did not reduce the store address to its region label");
  assert.equal(feedCoupon.description, "자동 통합 확인용 Mock 쿠폰 원본 설명", "partner description did not reach consumer feed");
  assert.equal(feedCoupon.usage_end_date, endsOn, "consumer feed did not preserve the partner coupon end date");
  assert.equal(feedCoupon.media_items?.[0]?.kind, "image", "business coupon image was not included in consumer feed");
  const businessCoupons = await json<Array<{ id: string; status: string }>>(`/api/v1/business/stores/${storePublicId}/coupons`);
  assert(businessCoupons.some(item => item.id === couponId && item.status === "active"), "same coupon was not visible in business REST");
  const consumerDtos = await json<Array<{ couponId: string; couponType?: string; merchantName: string; branchName: string; address: string; description?: string; usageEndDate?: string; mediaItems?: Array<{ kind: string; url: string; posterUrl?: string }> }>>("/api/v1/consumer/coupons");
  const consumerCoupon = consumerDtos.find(item => item.couponId === couponId)!;
  assert.equal(consumerCoupon.couponType, "discount", "discount type was not preserved in the consumer app DTO");
  assert.equal(consumerCoupon.merchantName, "솥뚜껑 파전");
  assert.equal(consumerCoupon.branchName, "산본");
  assert.equal(consumerCoupon.address, "산본", "full street address leaked into the consumer coupon DTO");
  assert.equal(consumerCoupon.description, "자동 통합 확인용 Mock 쿠폰 원본 설명");
  assert.equal(consumerCoupon.usageEndDate, endsOn);
  assert.equal(consumerCoupon.mediaItems?.[0]?.url, "data:image/png;base64,aW1hZ2U=");

  const specialTitle = `당일특가 타입 테스트 ${Date.now()}`;
  const specialId = await createPartnerCoupon("special", specialTitle);
  const specialFeed = await json<Array<{ id: string; coupon_type?: string; store_name: string; region_label?: string; special_cutoff_time?: string; usage_end_date?: string; ends_at?: string; media_items?: Array<{ kind: string; url: string; posterUrl?: string }> }>>(`/api/v1/coupons?${YEOKSAM_REGION_QUERY}`);
  const specialCoupon = specialFeed.find(item => item.id === specialId)!;
  assert.equal(specialCoupon.coupon_type, "special", "partner special coupon did not reach the consumer daily-special feed");
  assert.equal(specialCoupon.store_name, "솥뚜껑 파전");
  assert.equal(specialCoupon.region_label, "산본");
  assert.equal(specialCoupon.usage_end_date, tomorrowOn, "special coupon end date was not derived from its creation date and two-day selection");
  assert.equal(specialCoupon.special_cutoff_time, "18:30", "partner special cutoff time was lost");
  assert.equal(Date.parse(specialCoupon.ends_at ?? ""), Date.parse(`${tomorrowOn}T18:30:00+09:00`), "special coupon ends_at was not the exact KST cutoff");
  assert.deepEqual(specialCoupon.media_items?.map(item => item.kind), ["image", "video"]);
  assert.equal(specialCoupon.media_items?.find(item => item.kind === "video")?.posterUrl, "data:image/png;base64,cG9zdGVy", "video poster was not preserved in the consumer feed");
  const specialDtos = await json<Array<{ couponId: string; couponType?: string; specialCutoffTime?: string; usageEndDate?: string; mediaItems?: Array<{ kind: string; url: string; posterUrl?: string }> }>>("/api/v1/consumer/coupons");
  const specialDto = specialDtos.find(item => item.couponId === specialId)!;
  assert.equal(specialDto.couponType, "special", "special coupon type was not preserved in the consumer API DTO");
  assert.equal(specialDto.specialCutoffTime, "18:30");
  assert.equal(specialDto.usageEndDate, tomorrowOn);
  assert.equal(specialDto.mediaItems?.find(item => item.kind === "video")?.url, "data:video/mp4;base64,dmlkZW8=");
  assert.equal(specialDto.mediaItems?.find(item => item.kind === "video")?.posterUrl, "data:image/png;base64,cG9zdGVy", "video poster was not preserved in the consumer DTO");

  const restSpecial = await json<{ id: string; couponType: string; specialValidityDays?: number; specialCutoffTime?: string; endsAt: string }>(`/api/v1/business/stores/${storePublicId}/coupons`, {
    method: "POST", headers: headers(crypto.randomUUID()), body: JSON.stringify({
      title: `REST 특가 검증 ${Date.now()}`, description: "REST 호환 경로의 오늘/내일 만료 검증", couponType: "special", discountType: "amount",
      discountValue: 1200, originalPrice: 8000, specialValidityDays: 2, specialCutoffTime: "18:30",
      startsAt: "2000-01-01", endsAt: "2000-01-01", issueQuantity: 4, targetRegionCodes: [YEOKSAM_1_DONG_CODE],
      storeName: "솥뚜껑 파전", storeRegionLabel: "산본 1동",
    }),
  });
  assert.equal(restSpecial.couponType, "special");
  assert.equal(restSpecial.specialValidityDays, 2);
  assert.equal(restSpecial.specialCutoffTime, "18:30");
  assert.equal(Date.parse(restSpecial.endsAt), Date.parse(`${tomorrowOn}T18:30:00+09:00`), "business REST did not return the exact KST cutoff");

  const trialTitle = `체험단 캠페인 타입 테스트 ${Date.now()}`;
  const trialId = await createPartnerCoupon("trial", trialTitle);
  const campaigns = await json<Array<{ id: string; title: string; recruitment_goal: number; store_name?: string; address?: string; image_url?: string }>>("/api/v1/consumer/campaigns");
  const trialCampaign = campaigns.find(item => item.title === trialTitle);
  assert(trialCampaign && trialCampaign.recruitment_goal === 4, `trial coupon ${trialId} did not become a consumer campaign`);
  assert.equal(trialCampaign.store_name, "솥뚜껑 파전");
  assert.equal(trialCampaign.address, "산본");
  assert.equal(trialCampaign.image_url, "data:image/png;base64,aW1hZ2U=", "trial coupon cover image did not reach the consumer campaign");

  const freeTitle = `관리자 무료 발송 타입 테스트 ${Date.now()}`;
  const freeId = await createPartnerCoupon("hq_free", freeTitle);
  const pendingQueue = await trpc.ops.coupons.query();
  assert.equal(pendingQueue.find(item => item.publicId === freeId)?.freeDistributionStatus, "pending", "new HQ free coupon did not enter the admin queue");
  const pendingFeed = await json<Array<{ id: string }>>(`/api/v1/coupons?${YEOKSAM_REGION_QUERY}`);
  assert(!pendingFeed.some(item => item.id === freeId), "pending HQ free coupon leaked into the consumer feed");
  const pendingConsumerDtos = await json<Array<{ couponId: string }>>("/api/v1/consumer/coupons");
  assert(!pendingConsumerDtos.some(item => item.couponId === freeId), "pending HQ free coupon leaked into the consumer app coupon list");
  const blockedFreeClaim = await fetch(`${origin}/api/v1/coupons/${freeId}/claims`, { method: "POST", headers: headers(crypto.randomUUID()), body: JSON.stringify({}) });
  assert.equal(blockedFreeClaim.ok, false, "consumer could claim a free coupon before admin processing");
  await assert.rejects(() => trpc.ops.markFreeDistributionSent.mutate({ couponPublicId: couponId }), /본사 무료 발송 쿠폰만/);
  await trpc.ops.markFreeDistributionSent.mutate({ couponPublicId: freeId });
  const releasedFeed = await json<Array<{ id: string; coupon_type?: string }>>(`/api/v1/coupons?${YEOKSAM_REGION_QUERY}`);
  assert.equal(releasedFeed.find(item => item.id === freeId)?.coupon_type, "hq_free", "admin-approved free coupon was not released to the consumer feed");
  const releasedClaim = await json<{ id: string }>(`/api/v1/coupons/${freeId}/claims`, { method: "POST", headers: headers(crypto.randomUUID()), body: JSON.stringify({}) });
  assert(releasedClaim.id, "consumer could not claim the admin-approved free coupon");
  const dispatchEvents = await trpc.ops.events.query({ limit: 200 });
  assert(dispatchEvents.some(event => event.type === "coupon.free_distribution_sent" && event.entityId === freeId), "admin free-distribution event was not recorded");

  const claim = await json<{ id: string }>(`/api/v1/coupons/${couponId}/claims`, {
    method: "POST", headers: headers(crypto.randomUUID()), body: JSON.stringify({}),
  });
  assert(claim.id, "consumer claim did not return an id");
  const businessClaims = await trpc.business.coupons.claimsForStore.query({ storePublicId, status: "available", limit: 200 });
  assert(businessClaims.some(item => item.publicId === claim.id), "same claim was not visible in business tRPC");

  const visitDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const reservation = await json<{ id: string; status: string }>("/api/v1/consumer/reservations", {
    method: "POST", headers: headers(), body: JSON.stringify({ userCouponId: claim.id, usageType: "RESERVATION", visitDate, visitTime: "14:30", partySize: 2 }),
  });
  assert.equal(reservation.status, "PENDING");
  const bookings = await trpc.business.bookings.listForStore.query({ storePublicId });
  assert(bookings.some(item => item.publicId === reservation.id), "consumer reservation was not visible in business tRPC");
  await trpc.business.bookings.setStatus.mutate({ storePublicId, bookingPublicId: reservation.id, status: "approved" });
  const consumerReservations = await json<Array<{ id: string; status: string }>>("/api/v1/consumer/me/reservations", { headers: headers() });
  assert(consumerReservations.some(item => item.id === reservation.id && item.status === "CONFIRMED"), "business reservation status did not sync to consumer REST");

  await trpc.business.coupons.redeem.mutate({ storePublicId, claimPublicId: claim.id, pin: "1234", idempotencyKey: crypto.randomUUID() });
  const wallet = await json<Array<{ id: string; effective_status: string }>>("/api/v1/me/coupons", { headers: headers() });
  assert(wallet.some(item => item.id === claim.id && item.effective_status === "redeemed"), "business redemption did not sync to consumer wallet");
  const history = await trpc.business.coupons.redemptionHistory.query({ storePublicId });
  assert(history.some(item => item.couponPublicId === couponId), "redemption was not visible in business tRPC history");
  const summary = await trpc.business.dashboard.summary.query({ storePublicId });
  assert.equal(summary.store?.publicId, storePublicId);

  const controller = new AbortController();
  const sse = await fetch(`${origin}/api/v1/events?storeId=${storePublicId}`, { headers: { Accept: "text/event-stream" }, signal: controller.signal });
  assert.equal(sse.ok, true, `SSE returned ${sse.status}`);
  assert((sse.headers.get("content-type") || "").includes("text/event-stream"), "SSE content type was not set");
  const sseReader = sse.body!.getReader();
  const firstFrame = await sseReader.read();
  assert(new TextDecoder().decode(firstFrame.value).includes("event: ready"), "SSE readiness frame missing");
  await trpc.business.coupons.setStatus.mutate({ storePublicId, couponPublicId: couponId, status: "paused" });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const nextFrame = await Promise.race([
    sseReader.read(),
    new Promise<ReadableStreamReadResult<Uint8Array>>((_, reject) => { timer = setTimeout(() => reject(new Error("SSE event timed out")), 5000); }),
  ]);
  if (timer) clearTimeout(timer);
  const eventText = new TextDecoder().decode(nextFrame.value);
  assert(eventText.includes("event: coupon"), "consumer-compatible coupon SSE event missing");
  const eventData = eventText.split("\n").find(line => line.startsWith("data: "))?.slice(6);
  assert.equal(JSON.parse(eventData ?? "{}").couponId, couponId, "SSE coupon ID did not match the shared record");
  await trpc.business.coupons.setStatus.mutate({ storePublicId, couponPublicId: couponId, status: "active" });
  controller.abort();

  const routesResponse = await fetch(`${origin}/manus-routes.json`);
  assert.equal(routesResponse.status, 200);
  const routes = await routesResponse.json() as { routes?: unknown[] };
  assert.equal(routes.routes?.length, 8);

  console.log(JSON.stringify({
    ok: true,
    mockOnly: true,
    protocols: ["consumer REST", "coupon type mapping", "trial campaign mapping", "admin free-distribution approval", "consumer tRPC Mock payment/application", "business tRPC", "business REST", "consumer SSE", "cross-origin CORS"],
    couponId,
    claimId: claim.id,
    reservationId: reservation.id,
    paymentEventId,
    partnerApplicationEventId: applicationEventId,
    reservationStatus: "CONFIRMED",
    redemptionStatus: wallet.find(item => item.id === claim.id)?.effective_status,
    routes: routes.routes?.length,
    note: "Synthetic in-memory data only; no production billing, messaging, settlement, or customer PII was used.",
  }, null, 2));
}

main().catch(error => {
  console.error(error instanceof Error ? error.stack ?? error.message : error);
  process.exitCode = 1;
});
