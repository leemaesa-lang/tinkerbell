import {
  adminRegionMatchesTarget,
  findAdminRegionByCode,
  formatAdminRegionShortLabel,
  isAdminRegionCode,
  isAdminRegionTargetCode,
} from "@tinkerbell/region-picker";

export function canonicalRegionCodes(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(
      value.filter(
        (code): code is string =>
          typeof code === "string" && isAdminRegionCode(code)
      )
    )
  );
}

/** Accept only official codes or shared package target codes; never match labels. */
export function canonicalRegionTargetCodes(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(
      value.filter(
        (code): code is string =>
          typeof code === "string" && isAdminRegionTargetCode(code)
      )
    )
  );
}

export function regionTargetsMatchSelection(
  targets: unknown,
  selection: unknown
): boolean {
  const targetCodes = canonicalRegionTargetCodes(targets);
  const selectedCodes = canonicalRegionCodes(selection);
  if (!targetCodes.length || !selectedCodes.length) return false;
  return selectedCodes.some((selectedCode) =>
    targetCodes.some((targetCode) =>
      adminRegionMatchesTarget(targetCode, selectedCode)
    )
  );
}

export function shortRegionLabelForCode(value: unknown): string {
  return typeof value === "string" && isAdminRegionCode(value)
    ? formatAdminRegionShortLabel(value)
    : "";
}

export function regionPathForCode(value: unknown): string {
  if (typeof value !== "string" || !isAdminRegionCode(value)) return "";
  const region = findAdminRegionByCode(value);
  return region
    ? [region.province, region.district, region.dong].filter(Boolean).join(" ")
    : "";
}

export function formatRegionCodeSelection(value: unknown): string {
  const names = canonicalRegionCodes(value).flatMap((code) => {
    const region = findAdminRegionByCode(code);
    return region ? [region.dong] : [];
  });
  if (names.length <= 1) return names[0] ?? "동네 선택";
  return `${names[0]} 외 ${names.length - 1}곳`;
}
