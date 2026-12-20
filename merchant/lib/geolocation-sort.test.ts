import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("automatic location and distance sorting", () => {
  const source = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");

  it("requests browser location on mount without a manual consent sheet", () => {
    expect(source).toContain("navigator.geolocation.getCurrentPosition");
    expect(source).toContain("setDistanceEnabled(true)");
    expect(source).toContain("setDong(address.label)");
    expect(source).toContain('setLocationStatus("resolved")');
    expect(source).toContain("setUserPosition(fallbackGeoPoint)");
    expect(source).not.toContain("LocationConsentSheet");
    expect(source).not.toContain("distanceConsentOpen");
    expect(source).toContain("nominatim.openstreetmap.org/reverse");
    expect(source).toContain('addressdetails: \"1\"');
    expect(source).toContain("address.county || address.borough || address.city_district");
  });

  it("passes the resolved location into neighborhood meeting distance sorting", () => {
    expect(source).toContain("function distanceForMeeting");
    expect(source).toContain("sortByDistance");
    expect(source).toContain("distanceForMeeting(a, userPosition) - distanceForMeeting(b, userPosition)");
    expect(source).toContain("<MeetingView userPosition={userPosition} sortByDistance={distanceEnabled} onOpenChatList");
  });

  it("does not use distance for the coupon feed", () => {
    expect(source).toContain('list = [...list].sort((a, b) => (Date.parse(b.publishedAt ?? "") || 0) - (Date.parse(a.publishedAt ?? "") || 0))');
    expect(source).not.toContain('if (feedTab === "가까운 순" && !hasLiveCoupons)');
  });

  it("filters GPS coupon results to the default 5km radius without emptying the feed", () => {
    expect(source).toContain("const DEFAULT_SEARCH_RADIUS_KM = 5;");
    expect(source).toContain("const DEFAULT_SEARCH_RADIUS_METERS = DEFAULT_SEARCH_RADIUS_KM * 1000;");
    expect(source).toContain("<= DEFAULT_SEARCH_RADIUS_METERS");
    expect(source).toContain("distanceEnabled && nearby.length > 0 ? nearby : categorized");
  });

  it("shows the radius wording beneath the neighborhood name", () => {
    expect(source).toContain('className="header-radius-badge"');
    expect(source).toContain('{DEFAULT_SEARCH_RADIUS_KM}km 반경');
  });
});
