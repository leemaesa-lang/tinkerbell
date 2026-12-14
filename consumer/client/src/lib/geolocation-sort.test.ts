import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const home = readFileSync(new URL("../pages/Home.tsx", import.meta.url), "utf8");
const community = readFileSync(new URL("../components/community/CommunityMarketplace.tsx", import.meta.url), "utf8");
const marketplace = community.slice(community.indexOf("function CommunityMarketplace"));
const resolver = readFileSync(new URL("./admin-dong-location.ts", import.meta.url), "utf8");
const consumerApi = readFileSync(new URL("../../../server/consumer-api.ts", import.meta.url), "utf8");
const mockConsumerApi = readFileSync(new URL("../../../../server/mock/consumer-routes.ts", import.meta.url), "utf8");
const mockCentralStore = readFileSync(new URL("../../../../server/mock/central-store.ts", import.meta.url), "utf8");

describe("automatic administrative-region location", () => {
  it("starts at the default area and silently follows current GPS only after permission is granted", () => {
    const syncStart = home.indexOf("const synchronizeRegion");
    const syncEnd = home.indexOf("const handleExplicitRefresh", syncStart);
    const locationSync = home.slice(syncStart, syncEnd);

    expect(home).toContain("useState<string[]>([fallbackBrowseRegionCode])");
    expect(home).toContain("watchGrantedBrowserGeolocation((point) => liveLocationSyncRef.current(point))");
    expect(home).toContain('requestSource === "explicit" ? await requestCurrentDevicePosition() : null');
    expect(home).not.toContain("shouldAutomaticallyLocateOnEntry");
    expect(home).not.toContain("markAutomaticLocationAttempted");
    expect(home).not.toContain("saveDetectedDeviceDong");
    expect(home).not.toContain("hasGrantedBrowserGeolocationPermission");
    expect(home).toContain('window.addEventListener("dangam:refresh-consumer-region", handleExplicitRefresh)');
    expect(home).toContain("currentDetectedRegionCodeRef.current = uniqueRegionCodes[0] ?? fallbackBrowseRegionCode");
    expect(home).toContain("setCouponBrowseRegionCodes(codes)");
    expect(home).toContain("setCommunityBrowseRegionCodes(codes)");
    expect(home).toContain("const message = `현재 ${region.dong}에 위치합니다`");
    expect(home).toContain("}, 1500);");
    expect(locationSync).not.toContain("watchPosition");
    expect(locationSync).not.toContain("setInterval");
    expect(home).not.toContain("위치를 허용하겠습니까");
  });

  it("uses the browser point and official WGS84 polygons locally", () => {
    expect(resolver).toContain("navigator.geolocation.getCurrentPosition(");
    expect(resolver).toContain('new DecompressionStream("gzip")');
    expect(resolver).toContain("pointInAdministrativeFeature");
    expect(resolver).toContain("findAdminRegionByCode");
    expect(resolver).not.toContain("nominatim.openstreetmap.org");
  });

  it("never sends raw consumer coordinates to coupon or marketplace APIs", () => {
    expect(home).toContain('couponBrowseRegionCodes.join(",")');
    expect(home).toContain("consumerApi.listCoupons({ regionCodes })");
    expect(home).not.toContain("consumerApi.listCoupons({})");
    expect(home).not.toContain("sharedCoupons.nearbyFeed(");
    expect(home).not.toContain("/coupons/nearby");
    expect(consumerApi).not.toContain("/coupons/nearby");
    expect(mockConsumerApi).not.toContain('router.get("/coupons/nearby"');
    expect(mockConsumerApi).not.toContain("parseCurrentLocationPoint");
    expect(mockCentralStore).not.toContain("consumerNearbyCoupons");
    expect(consumerApi).not.toContain("latitude: String(point.latitude)");
    expect(marketplace).not.toContain("latitude:");
    expect(marketplace).not.toContain("longitude:");
    expect(marketplace).not.toContain("navigator.geolocation");
    expect(community).toContain('window.dispatchEvent(new Event("dangam:refresh-consumer-region"))');
  });

  it("resolves GPS locally to an administrative area and retains region filtering without distance ranking", () => {
    const consumerUi = `${home}\n${community}`;
    for (const phrase of ["5km", "내 주변 상품 검색", "위치 동의", "상품을 올릴 동네를 먼저 선택해 주세요."]) {
      expect(consumerUi).not.toContain(phrase);
    }
    expect(home).toContain("resolveAdministrativeDongCode(point)");
    expect(home).not.toContain('sortTab === "거리"');
    expect(home).not.toContain("haversineDistanceMeters");
    expect(home).not.toContain("currentGpsPoint");
    expect(home).not.toContain("getAdministrativeDongCenter(code)");
    expect(home).toContain("filterByRegionCodes(allMeetings, browseRegionCodes)");
    expect(marketplace).toContain("{ regionCodes: browseRegionCodes, clientUserId: currentUserId }");
  });
});
