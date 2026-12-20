import {
  findAdminRegionByCode,
  findAdminRegionCode,
  isAdminRegionCode,
  resolveLegacyRegionCodes,
} from "@tinkerbell/region-picker";

export const REGION_SELECTION_STORAGE_KEY = "dangam_region_selection_v1";
export const REGION_SELECTION_CHANGED_EVENT = "dangam:region-selection-changed";
export const DEFAULT_YEOKSAM_1_DONG_CODE = findAdminRegionCode("서울특별시", "강남구", "역삼1동")!;
export const DEFAULT_SANBON_1_DONG_CODE = findAdminRegionCode("경기도", "군포시", "산본1동")!;

export type RegionSelection = {
  version: 1;
  codes: string[];
  names: string[];
  labels: string[];
};

function uniqueValidCodes(codes: unknown): string[] {
  if (!Array.isArray(codes)) return [];
  return Array.from(new Set(codes.filter((code): code is string => typeof code === "string" && isAdminRegionCode(code))));
}

export function regionPathForCode(code: string): string | undefined {
  const region = findAdminRegionByCode(code);
  if (!region) return undefined;
  return [region.province, region.district, region.dong].filter(Boolean).join(" ");
}

export function createRegionSelection(codes: unknown): RegionSelection {
  const validCodes = uniqueValidCodes(codes);
  const regions = validCodes.flatMap((code) => {
    const region = findAdminRegionByCode(code);
    return region ? [region] : [];
  });
  return {
    version: 1,
    codes: regions.map((region) => region.code),
    names: regions.map((region) => region.dong),
    labels: regions.map((region) => [region.province, region.district, region.dong].filter(Boolean).join(" ")),
  };
}

function parseStringArray(raw: string | null): string[] {
  try {
    const parsed = raw ? JSON.parse(raw) as unknown : [];
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === "string" && value.trim().length > 0) : [];
  } catch {
    return [];
  }
}

const LEGACY_REGION_SELECTION_KEYS = [
  "dangam_selected_region_codes",
  "dangam_coupon_browse_region_codes",
  "dangam_community_browse_region_codes",
  "dangam_selected_dongs",
  "dangam_coupon_browse_dongs",
  "dangam_community_browse_dongs",
  "dangam_selected_region_label",
  "dangam_coupon_browse_label",
  "dangam_community_browse_label",
];

function clearLegacyRegionSelection(storage: Storage) {
  for (const key of LEGACY_REGION_SELECTION_KEYS) storage.removeItem(key);
}

function exactCanonicalContext(label: string | null): { province?: string; district?: string } {
  if (!label) return {};
  const normalized = label.trim().replace(/\s+/g, " ");
  const parts = normalized.split(" ");
  if (parts.length < 3) return {};
  const [province, district] = parts;
  const code = findAdminRegionCode(province, district, parts.slice(2).join(" "));
  return code ? { province, district } : {};
}

export function readStoredRegionCodes(
  codeStorageKey: string,
  legacyNamesKey: string,
  fallbackCodes: string[] = [],
  contextLabelKey?: string,
): string[] {
  const storage = window.localStorage;
  const storedCodes = storage.getItem(codeStorageKey);
  if (storedCodes !== null) return uniqueValidCodes(parseStringArray(storedCodes));

  const legacyNames = parseStringArray(storage.getItem(legacyNamesKey));
  if (legacyNames.length) {
    const label = storage.getItem(contextLabelKey ?? "dangam_consumer_address_display");
    const migrated = resolveLegacyRegionCodes(legacyNames, exactCanonicalContext(label));
    if (migrated.length) {
      storage.setItem(codeStorageKey, JSON.stringify(migrated));
      return migrated;
    }
  }

  const safeFallbacks = uniqueValidCodes(fallbackCodes);
  if (safeFallbacks.length) storage.setItem(codeStorageKey, JSON.stringify(safeFallbacks));
  return safeFallbacks;
}

function legacySelection(storage: Storage): RegionSelection | undefined {
  const legacyCodeKeys = [
    "dangam_selected_region_codes",
    "dangam_coupon_browse_region_codes",
    "dangam_community_browse_region_codes",
  ];
  for (const key of legacyCodeKeys) {
    const codes = uniqueValidCodes(parseStringArray(storage.getItem(key)));
    if (codes.length) return createRegionSelection(codes);
  }

  const nameSources = [
    { namesKey: "dangam_selected_dongs", labelKey: "dangam_selected_region_label" },
    { namesKey: "dangam_coupon_browse_dongs", labelKey: "dangam_coupon_browse_label" },
    { namesKey: "dangam_community_browse_dongs", labelKey: "dangam_community_browse_label" },
  ];
  for (const source of nameSources) {
    const names = parseStringArray(storage.getItem(source.namesKey));
    if (!names.length) continue;
    const codes = resolveLegacyRegionCodes(names, exactCanonicalContext(storage.getItem(source.labelKey)));
    if (codes.length === names.length) return createRegionSelection(codes);
  }
  return undefined;
}

export function readRegionSelection(storage: Storage): RegionSelection {
  try {
    const raw = storage.getItem(REGION_SELECTION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { version?: unknown; codes?: unknown };
      if (parsed.version === 1) {
        const current = createRegionSelection(parsed.codes);
        if (current.codes.length) {
          clearLegacyRegionSelection(storage);
          return current;
        }
      }
    }
  } catch {
    // Invalid records fall through to the safe, one-time legacy migration.
  }
  const migrated = legacySelection(storage) ?? createRegionSelection([DEFAULT_YEOKSAM_1_DONG_CODE]);
  saveRegionSelection(migrated.codes, storage);
  return migrated;
}

export function saveRegionSelection(codes: unknown, storage: Storage): RegionSelection {
  const selection = createRegionSelection(codes);
  const safe = selection.codes.length ? selection : createRegionSelection([DEFAULT_YEOKSAM_1_DONG_CODE]);
  storage.setItem(REGION_SELECTION_STORAGE_KEY, JSON.stringify(safe));
  clearLegacyRegionSelection(storage);
  return safe;
}
