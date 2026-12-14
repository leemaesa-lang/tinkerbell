import { describe, expect, it } from "vitest";
import { getAdminRegions } from "@tinkerbell/region-picker";
import { COMMUNITY_REGION_CODES } from "./community-region";
import {
  resolveInitialCouponBrowseRegionSource,
  shouldApplyDeviceBrowseRegion,
  chooseInitialCouponBrowseRegionCodes,
  communityBrowseRegionCodes,
  consumerBrowseRegionCodes,
} from "./consumer-region-selection";

const sanbon = COMMUNITY_REGION_CODES.sanbon1Dong;
const sanbon2 = getAdminRegions("경기도", "군포시").find((region) => region.dong === "산본2동")?.code ?? "";
const yeoksam = COMMUNITY_REGION_CODES.yeoksam1Dong;
const gangnamDistrict = getAdminRegions("서울특별시", "강남구").map((region) => region.code);

describe("Consumer search region selection", () => {
  it("accepts up to three canonical dongs in one district and rejects mixed or over-limit selections", () => {
    expect(consumerBrowseRegionCodes(gangnamDistrict.slice(0, 3))).toEqual(gangnamDistrict.slice(0, 3));
    expect(consumerBrowseRegionCodes([...gangnamDistrict.slice(0, 3), gangnamDistrict[3]])).toEqual([]);
    expect(consumerBrowseRegionCodes([sanbon, yeoksam])).toEqual([]);
    expect(consumerBrowseRegionCodes(["not-an-official-code"])).toEqual([]);
  });

  it("preserves the exact official dong set when the entire district is selected", () => {
    expect(gangnamDistrict.length).toBeGreaterThan(3);
    expect(consumerBrowseRegionCodes(gangnamDistrict)).toEqual(gangnamDistrict);
  });

  it("keeps Community's separate browse selection at up to three dongs or the whole district", () => {
    expect(communityBrowseRegionCodes(gangnamDistrict.slice(0, 3))).toEqual(gangnamDistrict.slice(0, 3));
    expect(communityBrowseRegionCodes(gangnamDistrict)).toEqual(gangnamDistrict);
    expect(communityBrowseRegionCodes([...gangnamDistrict.slice(0, 3), gangnamDistrict[3]])).toEqual([]);
    expect(communityBrowseRegionCodes([sanbon, yeoksam])).toEqual([]);
  });

  it("uses an explicitly saved browsing choice", () => {
    expect(chooseInitialCouponBrowseRegionCodes({
      savedBrowseCodes: gangnamDistrict,
      savedBrowseSelectionPresent: true,
    })).toEqual(gangnamDistrict);
  });

  it("preserves an explicit empty browse selection", () => {
    expect(chooseInitialCouponBrowseRegionCodes({
      savedBrowseCodes: [],
      savedBrowseSelectionPresent: true,
    })).toEqual([]);
  });

  it("starts unfiltered when the user has no saved search selection", () => {
    expect(chooseInitialCouponBrowseRegionCodes({
      savedBrowseCodes: [],
      savedBrowseSelectionPresent: false,
    })).toEqual([]);
    expect(chooseInitialCouponBrowseRegionCodes({
      savedBrowseCodes: [],
      savedBrowseSelectionPresent: false,
      fallbackBrowseCodes: [sanbon],
    })).toEqual([sanbon]);
  });

  it("preserves manual and legacy saved regions when device location refreshes", () => {
    expect(resolveInitialCouponBrowseRegionSource({
      persistedSource: "manual",
      savedBrowseSelectionPresent: true,
      stagingPreviewDefaultSelected: false,
    })).toBe("manual");
    expect(resolveInitialCouponBrowseRegionSource({
      persistedSource: null,
      savedBrowseSelectionPresent: true,
      stagingPreviewDefaultSelected: true,
    })).toBe("manual");
    expect(shouldApplyDeviceBrowseRegion("manual")).toBe(false);
  });

  it("continues applying device location for device, fresh, and staging-sample defaults", () => {
    expect(resolveInitialCouponBrowseRegionSource({
      persistedSource: "device",
      savedBrowseSelectionPresent: true,
      stagingPreviewDefaultSelected: false,
    })).toBe("device");
    expect(shouldApplyDeviceBrowseRegion("device")).toBe(true);
    expect(resolveInitialCouponBrowseRegionSource({
      persistedSource: null,
      savedBrowseSelectionPresent: false,
      stagingPreviewDefaultSelected: true,
    })).toBe("sample");
    expect(shouldApplyDeviceBrowseRegion("sample")).toBe(true);
  });

  it("uses Sanbon 2-dong only as the explicit staging Preview fallback", () => {
    expect(sanbon2).toBe("4141055000");
    expect(chooseInitialCouponBrowseRegionCodes({
      savedBrowseCodes: [],
      savedBrowseSelectionPresent: false,
      stagingPreviewDefaultCodes: [sanbon2],
    })).toEqual([sanbon2]);
    expect(chooseInitialCouponBrowseRegionCodes({
      savedBrowseCodes: [],
      savedBrowseSelectionPresent: true,
      stagingPreviewDefaultCodes: [sanbon2],
    })).toEqual([]);
  });

  it("uses the configured default dong when no saved or staging region exists", () => {
    expect(chooseInitialCouponBrowseRegionCodes({
      savedBrowseCodes: [],
      savedBrowseSelectionPresent: false,
      fallbackBrowseCodes: [sanbon],
    })).toEqual([sanbon]);
  });
});
