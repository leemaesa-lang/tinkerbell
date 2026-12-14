import { canonicalConsumerBrowseRegionCodes } from "@tinkerbell/region-picker";
import { canonicalManualRegionCodes } from "./region-codes";

export type InitialCouponBrowseRegionOptions = {
  savedBrowseCodes: readonly string[];
  savedBrowseSelectionPresent: boolean;
  stagingPreviewDefaultCodes?: readonly string[];
  fallbackBrowseCodes?: readonly string[];
};

export const COUPON_BROWSE_REGION_SOURCE_STORAGE_KEY = "dangam_coupon_browse_region_source";
export type CouponBrowseRegionSource = "manual" | "device" | "sample" | "automatic";

export type InitialCouponBrowseRegionSourceOptions = {
  persistedSource: string | null;
  savedBrowseSelectionPresent: boolean;
  stagingPreviewDefaultSelected: boolean;
};

/** A saved selection from older builds is treated as manual because its source was not recorded. */
export function resolveInitialCouponBrowseRegionSource({
  persistedSource,
  savedBrowseSelectionPresent,
  stagingPreviewDefaultSelected,
}: InitialCouponBrowseRegionSourceOptions): CouponBrowseRegionSource {
  const normalizedSource = persistedSource?.trim().toLowerCase();
  if (normalizedSource === "manual") return "manual";
  if (normalizedSource === "device") return "device";
  if (savedBrowseSelectionPresent) return "manual";
  return stagingPreviewDefaultSelected ? "sample" : "automatic";
}

export function shouldApplyDeviceBrowseRegion(source: CouponBrowseRegionSource): boolean {
  return source !== "manual";
}

/** Canonicalize a manually selected Home coupon-browse filter. */
export function consumerBrowseRegionCodes(value: unknown): string[] {
  return canonicalConsumerBrowseRegionCodes(value) ?? [];
}

/** Community browse has independent storage and accepts up to three dongs or one whole district. */
export function communityBrowseRegionCodes(value: unknown): string[] {
  return canonicalConsumerBrowseRegionCodes(value) ?? [];
}

/** Never infer a search area from profile data; explicit saved/manual and device locations outrank the optional staging sample. */
export function chooseInitialCouponBrowseRegionCodes({
  savedBrowseCodes,
  savedBrowseSelectionPresent,
  stagingPreviewDefaultCodes,
  fallbackBrowseCodes,
}: InitialCouponBrowseRegionOptions): string[] {
  const savedBrowse = consumerBrowseRegionCodes(savedBrowseCodes);
  if (savedBrowseSelectionPresent || savedBrowseCodes.length > 0) return savedBrowse;
  return consumerBrowseRegionCodes(stagingPreviewDefaultCodes ?? fallbackBrowseCodes ?? []);
}
