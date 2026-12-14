import express from "express";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "../_core/context";
import type { CentralPopupAdMedia, CentralPopupAdRecord, CentralPopupAdRegionTarget } from "../../shared/bridge-contracts";
import { validatePopupAdMediaList } from "../../shared/popup-ad-policy";
import { adminRegions, findAdminRegionByCode, findCouponTargetAreaCode } from "@tinkerbell/region-picker";
import { businessMockRestRouter } from "./business-rest";
import { operationsRouter } from "./bridge-router";
import { centralStore, DEMO_STORE_ID } from "./central-store";
import { consumerMockRouter } from "./consumer-routes";

const makeAdminCaller = (openId = "popup-ad-preview-admin") => operationsRouter.createCaller({
  req: { get: (name: string) => name.toLowerCase() === "sec-fetch-site" ? "same-origin" : undefined } as unknown as TrpcContext["req"],
  res: {} as TrpcContext["res"],
  user: { openId, role: "admin" } as TrpcContext["user"],
});

function imageMedia(id = "image-1"): CentralPopupAdMedia {
  return { id, kind: "image", name: `${id}.png`, mimeType: "image/png", dataUrl: "data:image/png;base64,AA==", exposureSeconds: 20 };
}
function videoMedia(id = "video-1"): CentralPopupAdMedia {
  return { id, kind: "video", name: `${id}.mp4`, mimeType: "video/mp4", dataUrl: "data:video/mp4;base64,AA==", exposureSeconds: 20 };
}
const draft = (overrides: Partial<Omit<CentralPopupAdRecord, "publicId" | "createdAt" | "updatedAt">> = {}) => ({
  title: "주말 메뉴 안내",
  enabled: true,
  audiences: ["consumer", "merchant"] as Array<"consumer" | "merchant">,
  regionTarget: { targetScope: "nationwide", targetAreaLevel: null, targetDistrictCode: null, targetDongCodes: [] } as CentralPopupAdRegionTarget,
  startsAt: null,
  endsAt: null,
  priority: 0,
  media: [imageMedia(), videoMedia()],
  ...overrides,
});

async function withPopupApi<T>(run: (baseUrl: string, consumerSession: string, merchantSession: string) => Promise<T>): Promise<T> {
  const app = express();
  app.use(express.json({ limit: "50mb" }));
  app.use("/api/v1", consumerMockRouter);
  app.use("/api", businessMockRestRouter);
  const server = createServer(app);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address() as AddressInfo;
  try {
    return await run(`http://127.0.0.1:${address.port}`, centralStore.createPreviewConsumerSession(), centralStore.createPreviewMerchantSession().sessionToken);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}

beforeEach(() => centralStore.resetDemoData());
afterEach(() => vi.unstubAllEnvs());

describe("CentralMock popup-ad bridge", () => {
  it("delivers active records only to selected Consumer/Merchant apps and publishes change events", async () => {
    const caller = makeAdminCaller();
    const consumerChanges = vi.fn();
    const merchantChanges = vi.fn();
    const unsubscribeConsumer = centralStore.subscribePopupAds("consumer", consumerChanges);
    const unsubscribeMerchant = centralStore.subscribePopupAds("merchant", merchantChanges);
    try {
      const both = await caller.createPopupAd(draft());
      const consumerOnly = await caller.createPopupAd(draft({ title: "소비자 전용 공지", audiences: ["consumer"], media: [imageMedia("consumer-image")] }));
      const disabled = await caller.createPopupAd(draft({ title: "중지 상태 광고", enabled: false }));
      const result = await withPopupApi(async (baseUrl, consumerSession, merchantSession) => {
        const consumerResponse = await fetch(`${baseUrl}/api/v1/consumer/popup-ads`, { headers: { "X-Preview-Consumer-Session": consumerSession } });
        const merchantResponse = await fetch(`${baseUrl}/api/v1/business/popup-ads`, { headers: { "X-Preview-Merchant-Session": merchantSession } });
        return {
          consumerStatus: consumerResponse.status,
          consumer: (await consumerResponse.json() as { data: Array<{ publicId: string; title: string }> }).data,
          merchantStatus: merchantResponse.status,
          merchant: (await merchantResponse.json() as { data: Array<{ publicId: string; title: string }> }).data,
        };
      });
      expect(result.consumerStatus).toBe(200);
      expect(result.merchantStatus).toBe(200);
      expect(result.consumer.map(ad => ad.publicId)).toEqual([both.publicId, consumerOnly.publicId]);
      expect(result.merchant.map(ad => ad.publicId)).toEqual([both.publicId]);
      expect(result.consumer.some(ad => ad.publicId === disabled.publicId)).toBe(false);
      expect(consumerChanges).toHaveBeenCalledTimes(3);
      expect(merchantChanges).toHaveBeenCalledTimes(2);
    } finally {
      unsubscribeConsumer();
      unsubscribeMerchant();
    }
  });

  it("filters regional feeds and sorts matching ads by region specificity, schedule, and priority", async () => {
    const caller = makeAdminCaller();
    const dongCode = centralStore.getStore(DEMO_STORE_ID)?.dongCode;
    expect(dongCode).toMatch(/^\d{10}$/);
    const dong = findAdminRegionByCode(dongCode!);
    expect(dong).toBeTruthy();
    const sidoCode = findCouponTargetAreaCode("sido", dong!.province);
    const sigunguCode = findCouponTargetAreaCode("sigungu", dong!.province, dong!.district);
    expect(sidoCode).toBeTruthy();
    expect(sigunguCode).toBeTruthy();
    const nationwide: CentralPopupAdRegionTarget = { targetScope: "nationwide", targetAreaLevel: null, targetDistrictCode: null, targetDongCodes: [] };
    const sidoTarget: CentralPopupAdRegionTarget = { targetScope: "district", targetAreaLevel: "sido", targetDistrictCode: sidoCode!, targetDongCodes: [] };
    const sigunguTarget: CentralPopupAdRegionTarget = { targetScope: "district", targetAreaLevel: "sigungu", targetDistrictCode: sigunguCode!, targetDongCodes: [] };
    const dongTarget: CentralPopupAdRegionTarget = { targetScope: "dong", targetAreaLevel: null, targetDistrictCode: null, targetDongCodes: [dongCode!] };
    const otherDongCode = adminRegions.find(region => region.code !== dongCode && region.province !== dong!.province)?.code;
    expect(otherDongCode).toBeTruthy();
    const now = new Date("2026-11-01T04:00:00.000Z");

    await caller.createPopupAd(draft({ title: "전국", audiences: ["consumer"], regionTarget: nationwide, priority: 999 }));
    await caller.createPopupAd(draft({ title: "시도", audiences: ["consumer"], regionTarget: sidoTarget, priority: 0 }));
    await caller.createPopupAd(draft({ title: "시군구 낮음", audiences: ["consumer"], regionTarget: sigunguTarget, priority: 1 }));
    await caller.createPopupAd(draft({ title: "시군구 높음", audiences: ["consumer"], regionTarget: sigunguTarget, priority: 5 }));
    await caller.createPopupAd(draft({ title: "읍면동", audiences: ["consumer"], regionTarget: dongTarget }));
    await caller.createPopupAd(draft({ title: "다른 동", audiences: ["consumer"], regionTarget: { ...dongTarget, targetDongCodes: [otherDongCode!] } }));
    await caller.createPopupAd(draft({ title: "사업자 역삼", audiences: ["merchant"], regionTarget: dongTarget }));
    await caller.createPopupAd(draft({ title: "시작 전", audiences: ["consumer"], regionTarget: nationwide, startsAt: "2099-11-01T04:01:00.000Z" }));
    await caller.createPopupAd(draft({ title: "종료 시각", audiences: ["consumer"], regionTarget: nationwide, endsAt: now.toISOString() }));

    expect(centralStore.listPopupAdsForAudience("consumer", [dongCode!], now).map(ad => ad.title)).toEqual([
      "읍면동", "시군구 높음", "시군구 낮음", "시도", "전국",
    ]);
    expect(centralStore.listPopupAdsForAudience("consumer", [], now).map(ad => ad.title)).toEqual(["전국"]);

    const feedResults = await withPopupApi(async (baseUrl, consumerSession, merchantSession) => {
      const consumer = await fetch(`${baseUrl}/api/v1/consumer/popup-ads?regionCodes=${dongCode}`, { headers: { "X-Preview-Consumer-Session": consumerSession } });
      const unlocated = await fetch(`${baseUrl}/api/v1/consumer/popup-ads`, { headers: { "X-Preview-Consumer-Session": consumerSession } });
      const invalid = await fetch(`${baseUrl}/api/v1/consumer/popup-ads?regionCodes=0000000000`, { headers: { "X-Preview-Consumer-Session": consumerSession } });
      const merchant = await fetch(`${baseUrl}/api/v1/business/popup-ads?regionCodes=${dongCode}`, { headers: { "X-Preview-Merchant-Session": merchantSession } });
      const merchantUnlocated = await fetch(`${baseUrl}/api/v1/business/popup-ads`, { headers: { "X-Preview-Merchant-Session": merchantSession } });
      const merchantInvalid = await fetch(`${baseUrl}/api/v1/business/popup-ads?regionCodes=0000000000`, { headers: { "X-Preview-Merchant-Session": merchantSession } });
      return { consumer: (await consumer.json() as { data: Array<{ title: string }> }).data.map(ad => ad.title), unlocated: (await unlocated.json() as { data: Array<{ title: string }> }).data.map(ad => ad.title), merchant: (await merchant.json() as { data: Array<{ title: string }> }).data.map(ad => ad.title), merchantUnlocated: (await merchantUnlocated.json() as { data: Array<{ title: string }> }).data.map(ad => ad.title), invalidStatus: invalid.status, merchantInvalidStatus: merchantInvalid.status };
    });
    expect(feedResults.consumer).toEqual(["읍면동", "시군구 높음", "시군구 낮음", "시도", "전국"]);
    expect(feedResults.unlocated).toEqual(["전국"]);
    expect(feedResults.merchant).toEqual(["사업자 역삼"]);
    expect(feedResults.merchantUnlocated).toEqual([]);
    expect(feedResults.invalidStatus).toBe(400);
    expect(feedResults.merchantInvalidStatus).toBe(400);
  });

  it("rejects missing or invalid Merchant Preview sessions for popup feeds and SSE", async () => {
    const result = await withPopupApi(async baseUrl => {
      const responses = await Promise.all([
        fetch(`${baseUrl}/api/v1/business/popup-ads`),
        fetch(`${baseUrl}/api/v1/business/popup-ads`, { headers: { "X-Preview-Merchant-Session": "invalid-session" } }),
        fetch(`${baseUrl}/api/v1/business/popup-ads/stream`),
        fetch(`${baseUrl}/api/v1/business/popup-ads/stream`, { headers: { "X-Preview-Merchant-Session": "invalid-session" } }),
      ]);
      return responses.map(response => response.status);
    });
    expect(result).toEqual([401, 401, 401, 401]);
  });

  it("updates target, media order and 20-second durations, then hides and deletes immediately", async () => {
    const caller = makeAdminCaller();
    const created = await caller.createPopupAd(draft());
    const updated = await caller.updatePopupAd({
      publicId: created.publicId,
      ...draft({ title: "수정한 팝업", audiences: ["merchant"], media: [videoMedia("first-video"), imageMedia("last-image")] }),
    }) as CentralPopupAdRecord;
    expect(updated).toMatchObject({ title: "수정한 팝업", audiences: ["merchant"] });
    expect(updated.media.map(item => item.id)).toEqual(["first-video", "last-image"]);
    expect(updated.media.every(item => item.exposureSeconds === 20)).toBe(true);
    expect(centralStore.listPopupAdsForAudience("consumer")).toHaveLength(0);
    expect(centralStore.listPopupAdsForAudience("merchant")).toHaveLength(1);
    await caller.setPopupAdEnabled({ publicId: created.publicId, enabled: false });
    expect(centralStore.listPopupAdsForAudience("merchant")).toHaveLength(0);
    await caller.setPopupAdEnabled({ publicId: created.publicId, enabled: true });
    expect(centralStore.listPopupAdsForAudience("merchant")).toHaveLength(1);
    await caller.deletePopupAd({ publicId: created.publicId });
    expect(centralStore.listAdminPopupAds()).toHaveLength(0);
  });

  it("rejects unsupported files, oversized media sets, and non-20-second slides", async () => {
    const caller = makeAdminCaller();
    const invalid = imageMedia("invalid-svg");
    invalid.mimeType = "image/svg+xml";
    invalid.dataUrl = "data:image/svg+xml;base64,AA==";
    await expect(caller.createPopupAd(draft({ media: [invalid] }))).rejects.toMatchObject({ code: "BAD_REQUEST" });
    const wrongDuration = { ...imageMedia(), exposureSeconds: 19 as 20 };
    expect(validatePopupAdMediaList([wrongDuration])).toContain("20초");
    await expect(caller.createPopupAd(draft({ media: Array.from({ length: 6 }, (_value, index) => imageMedia(`image-${index}`)) }))).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(caller.createPopupAd(draft({ regionTarget: { targetScope: "dong", targetAreaLevel: null, targetDistrictCode: null, targetDongCodes: ["0000000000"] } }))).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(caller.createPopupAd(draft({ startsAt: "2026-11-01T12:00:00.000Z", endsAt: "2026-11-01T11:00:00.000Z" }))).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });

  it("fails closed for Admin operations and both app feeds in production mode", async () => {
    const caller = makeAdminCaller();
    vi.stubEnv("NODE_ENV", "production");
    await expect(caller.popupAds()).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(caller.createPopupAd(draft())).rejects.toMatchObject({ code: "NOT_FOUND" });
    const result = await withPopupApi(async (baseUrl, consumerSession, merchantSession) => {
      const consumerResponse = await fetch(`${baseUrl}/api/v1/consumer/popup-ads`, { headers: { "X-Preview-Consumer-Session": consumerSession } });
      const merchantResponse = await fetch(`${baseUrl}/api/v1/business/popup-ads`, { headers: { "X-Preview-Merchant-Session": merchantSession } });
      return { consumerStatus: consumerResponse.status, merchantStatus: merchantResponse.status };
    });
    expect(result).toEqual({ consumerStatus: 404, merchantStatus: 404 });
  });
});
