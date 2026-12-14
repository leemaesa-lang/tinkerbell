import { adminRegions, type AdminRegion } from "./admin-regions";

export { adminRegions };
export type { AdminRegion };

export const ADMIN_REGION_SOURCE_VERSION = "jscode20260930";
export type AdminDistrict = { name: string; towns: string[] };
export type AdminProvince = { name: string; districts: AdminDistrict[] };
export type RegionSearchResult = AdminRegion & { path: string };
export type RegionSearchOptions = { province?: string; district?: string; limit?: number };

type RoadAliases = Record<string, string[]>;
const representativeRoadsByTown: RoadAliases = {
  "산본1동": ["산본로", "번영로"],
  "산본2동": ["산본로", "번영로"],
  "역삼1동": ["테헤란로", "강남대로"],
  "역삼2동": ["테헤란로", "강남대로"],
  "논현1동": ["강남대로", "학동로"],
  "논현2동": ["학동로", "도산대로"],
  "삼성1동": ["테헤란로", "영동대로"],
  "삼성2동": ["테헤란로", "영동대로"],
};

const sortKorean = (left: string, right: string) => left.localeCompare(right, "ko");
const provinceNames = Array.from(new Set(adminRegions.map((region) => region.province))).sort(sortKorean);
const regionsByCode = new Map(adminRegions.map((region) => [region.code, region]));
export const NATIONWIDE_REGION_TARGET_CODE = "__nationwide__";
const DISTRICT_TARGET_PREFIX = "__district__:";

export const administrativeRegions: AdminProvince[] = provinceNames.map((name) => {
  const provinceRows = adminRegions.filter((region) => region.province === name);
  const districtNames = Array.from(new Set(provinceRows.map((region) => region.district))).sort(sortKorean);
  return {
    name,
    districts: districtNames.map((districtName) => ({
      name: districtName,
      towns: provinceRows.filter((region) => region.district === districtName).map((region) => region.dong).sort(sortKorean),
    })),
  };
});

export const regionSearchIndex: RegionSearchResult[] = adminRegions.map((region) => ({
  ...region,
  path: `${region.province} ${region.district} ${region.dong}`,
}));

export function getAdminProvinces(): string[] {
  return provinceNames;
}

export function getAdminDistricts(province: string): string[] {
  return Array.from(new Set(adminRegions.filter((region) => region.province === province).map((region) => region.district))).sort(sortKorean);
}

export function getAdminRegions(province?: string, district?: string): AdminRegion[] {
  return adminRegions.filter((region) => (!province || region.province === province) && (!district || region.district === district));
}

export function findAdminRegionByCode(code: string): AdminRegion | undefined {
  return regionsByCode.get(code);
}

export function findAdminRegionCode(province: string, district: string, dong: string): string | undefined {
  return adminRegions.find((region) => region.province === province && region.district === district && region.dong === dong)?.code;
}

export function findAdminRegionsByCodes(codes: string[]): AdminRegion[] {
  return codes.flatMap((code) => {
    const region = regionsByCode.get(code);
    return region ? [region] : [];
  });
}

export function isAdminRegionCode(value: string): boolean {
  return /^\d{10}$/.test(value) && regionsByCode.has(value);
}

export function districtRegionTargetCode(province: string, district: string): string {
  return `${DISTRICT_TARGET_PREFIX}${province}:${district}`;
}

export function isAdminRegionTargetCode(value: string): boolean {
  if (value === NATIONWIDE_REGION_TARGET_CODE || isAdminRegionCode(value)) return true;
  const match = /^__district__:([^:]+):([^:]+)$/.exec(value);
  return Boolean(match && getAdminDistricts(match[1]).includes(match[2]));
}

export function adminRegionMatchesTarget(targetCode: string, regionCode: string): boolean {
  const region = findAdminRegionByCode(regionCode);
  if (!region) return false;
  if (targetCode === NATIONWIDE_REGION_TARGET_CODE || targetCode === regionCode) return true;
  const match = /^__district__:([^:]+):([^:]+)$/.exec(targetCode);
  return Boolean(match && region.province === match[1] && region.district === match[2]);
}

export function adminRegionTargetLabel(targetCode: string): string {
  if (targetCode === NATIONWIDE_REGION_TARGET_CODE) return "전국 전체";
  const districtMatch = /^__district__:([^:]+):([^:]+)$/.exec(targetCode);
  if (districtMatch && getAdminDistricts(districtMatch[1]).includes(districtMatch[2])) return `${districtMatch[2]} 전체`;
  return findAdminRegionByCode(targetCode)?.dong ?? targetCode;
}

export function roadNamesForTown(town: string): string[] {
  return representativeRoadsByTown[town] ?? [];
}

export function searchAdminRegions(query: string, options: RegionSearchOptions = {}): RegionSearchResult[] {
  const term = query.trim().toLocaleLowerCase("ko").replace(/\s+/g, " ");
  const matches = adminRegions.filter((region) => {
    if (options.province && region.province !== options.province) return false;
    if (options.district !== undefined && region.district !== options.district) return false;
    if (!term) return true;
    const searchable = [region.code, region.province, region.district, region.dong, ...roadNamesForTown(region.dong)]
      .join(" ").toLocaleLowerCase("ko").replace(/\s+/g, " ");
    return searchable.includes(term);
  });
  const score = (region: AdminRegion) => {
    if (!term) return 0;
    const dong = region.dong.toLocaleLowerCase("ko");
    if (dong === term) return 0;
    if (dong.startsWith(term)) return 1;
    if (region.district.toLocaleLowerCase("ko").startsWith(term)) return 2;
    return 3;
  };
  return matches
    .sort((left, right) => score(left) - score(right) || sortKorean(left.province, right.province) || sortKorean(left.district, right.district) || sortKorean(left.dong, right.dong))
    .slice(0, options.limit ?? 80)
    .map((region) => ({ ...region, path: `${region.province} ${region.district} ${region.dong}` }));
}

/** Resolve old name-only localStorage selections only when hierarchy disambiguates them. */
export function resolveLegacyRegionCodes(
  names: string[],
  context: { province?: string; district?: string } = {},
): string[] {
  const resolved: string[] = [];
  for (const name of names.filter(Boolean)) {
    const candidates = adminRegions.filter((region) => region.dong === name
      && (!context.province || region.province === context.province)
      && (!context.district || region.district === context.district));
    if (candidates.length === 1) resolved.push(candidates[0].code);
  }
  return Array.from(new Set(resolved));
}

export function buildAdminRegionHierarchy(): Record<string, Record<string, string[]>> {
  return Object.fromEntries(administrativeRegions.map((province) => [
    province.name,
    Object.fromEntries(province.districts.map((district) => [district.name, district.towns])),
  ]));
}

export const KOREAN_REGION_HIERARCHY = buildAdminRegionHierarchy();
