import {
  couponRegionTargetFromLegacyCodes,
  couponRegionTargetMatches,
  couponRegionTargetToLegacyCodes,
  createDongCouponTarget,
  isCouponRegionTarget,
  isCouponStoreRadiusTarget,
  normalizeCouponRegionTarget,
  type CouponRegionTarget,
} from "@tinkerbell/region-picker/coupon-target";
import { canonicalConsumerBrowseRegionCodes, isAdminRegionCode, normalizeAdminRegionTargetCodes } from "@tinkerbell/region-picker/regions";

/** All current Consumer target projections are explicit administrative-region targets. */
export type ConsumerCouponTarget = CouponRegionTarget & { targetMode: "region" };

/** MariaDB/MySQL adapters may return a JSON column as an encoded string. */
function parseStoredJsonValue(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try { return JSON.parse(value) as unknown; } catch { return value; }
}

/** Accept exactly one canonical administrative-dong code; everything else is no location. */
export function selectedConsumerDongCode(value: unknown): string | undefined {
  if (!Array.isArray(value) || value.length !== 1) return undefined;
  const [code] = value;
  return typeof code === "string" && isAdminRegionCode(code) ? code : undefined;
}

/**
 * Read a new region target or normalize a non-empty legacy array at the server boundary.
 * Missing targetMode is a read-only legacy region projection; malformed values fail closed.
 */
export function readConsumerCouponRegionTarget(
  explicitTarget: unknown,
  legacyCodes: unknown,
): CouponRegionTarget | undefined {
  explicitTarget = parseStoredJsonValue(explicitTarget);
  legacyCodes = parseStoredJsonValue(legacyCodes);
  if (explicitTarget === null) explicitTarget = undefined;
  if (explicitTarget !== undefined) {
    if (!isCouponRegionTarget(explicitTarget, { allowNone: true })) return undefined;
    try { return normalizeCouponRegionTarget(explicitTarget, { allowNone: true }); } catch { return undefined; }
  }
  if (!Array.isArray(legacyCodes) || legacyCodes.length === 0) return undefined;
  if (legacyCodes.some((value) => typeof value !== "string" || !value.trim())) return undefined;

  try {
    return couponRegionTargetFromLegacyCodes(legacyCodes);
  } catch {
    // Older boundaries may contain uniquely resolvable labels. Resolve each independently
    // and require every non-empty input to resolve, so malformed entries cannot be dropped.
    const normalized: string[] = [];
    for (const value of legacyCodes) {
      const resolved = normalizeAdminRegionTargetCodes([value]);
      if (resolved.length !== 1) return undefined;
      normalized.push(resolved[0]!);
    }
    try { return couponRegionTargetFromLegacyCodes(normalized); } catch { return undefined; }
  }
}

function legacyStoreDongTarget(explicitTarget: unknown, couponType: unknown, storeDongCode: unknown): ConsumerCouponTarget | undefined {
  if (!explicitTarget || typeof explicitTarget !== "object" || Array.isArray(explicitTarget)) return undefined;
  const record = explicitTarget as Record<string, unknown>;
  const effectiveCouponType = couponType ?? record.couponType;
  if (effectiveCouponType !== "special" || !isCouponStoreRadiusTarget(record, effectiveCouponType)) return undefined;
  const code = storeDongCode ?? (record as Record<string, unknown>).storeDongCode;
  if (typeof code !== "string" || !isAdminRegionCode(code)) return undefined;
  return { ...createDongCouponTarget([code]), targetMode: "region" };
}

/** Read legacy store-radius records as exact store-dong targets; never calculate proximity. */
export function readConsumerCouponTarget(
  explicitTarget: unknown,
  legacyCodes?: unknown,
  couponType?: unknown,
  storeDongCode?: unknown,
): ConsumerCouponTarget | undefined {
  if (Array.isArray(explicitTarget) && legacyCodes === undefined) {
    legacyCodes = explicitTarget;
    explicitTarget = undefined;
  }
  if (explicitTarget && typeof explicitTarget === "object" && !Array.isArray(explicitTarget)) {
    const record = explicitTarget as Record<string, unknown>;
    if (record.targetMode !== undefined && record.targetMode !== "region" && record.targetMode !== "store_radius") return undefined;
    if (record.targetMode === "store_radius") return legacyStoreDongTarget(record, couponType, storeDongCode);
  }
  const regionTarget = readConsumerCouponRegionTarget(explicitTarget, legacyCodes);
  return regionTarget ? { ...regionTarget, targetMode: "region" } : undefined;
}

/** Business routes require explicit modes; system-only none remains unavailable to merchants. */
export function parseBusinessCouponTarget(
  explicitTarget: unknown,
  legacyCodes: unknown,
  couponType: unknown,
  storeDongCode: unknown,
): ConsumerCouponTarget {
  if (!explicitTarget || typeof explicitTarget !== "object" || Array.isArray(explicitTarget)) {
    throw new TypeError("신규 쿠폰에는 targetMode와 명시적 타깃 필드가 필요합니다.");
  }
  const target = explicitTarget as Record<string, unknown>;
  const allowedTargetFields = new Set(["targetMode", "targetScope", "targetAreaLevel", "targetDistrictCode", "targetDongCodes"]);
  if (Object.keys(target).some((field) => !allowedTargetFields.has(field))) throw new TypeError("쿠폰 지역 타깃은 행정동 코드 필드만 사용할 수 있습니다.");
  if (target.targetMode !== "region") throw new TypeError("신규 쿠폰에는 targetMode를 명시해야 합니다.");
  const regionTarget = parseBusinessCouponRegionTarget(target, legacyCodes);
  if (couponType === "special" && (typeof storeDongCode !== "string" || !isAdminRegionCode(storeDongCode)
    || regionTarget.targetScope !== "dong" || regionTarget.targetDongCodes.length !== 1
    || regionTarget.targetDongCodes[0] !== storeDongCode)) {
    throw new TypeError("당일 특가는 매장에 등록된 정본 행정동으로만 노출할 수 있습니다.");
  }
  return { ...regionTarget, targetMode: "region" };
}

/** Business routes may not create the system/Admin-only none scope. */
export function parseBusinessCouponRegionTarget(
  explicitTarget: unknown,
  legacyCodes: unknown,
): CouponRegionTarget {
  if (explicitTarget !== undefined) return normalizeCouponRegionTarget(explicitTarget);
  if (!Array.isArray(legacyCodes) || legacyCodes.length === 0) {
    throw new TypeError("쿠폰 대상 지역이 필요하며 빈 지역 목록은 전국 또는 none으로 추정할 수 없습니다.");
  }
  const target = readConsumerCouponRegionTarget(undefined, legacyCodes);
  if (!target || target.targetScope === "none") throw new TypeError("정본 행정구역 대상 지역이 필요합니다.");
  return target;
}

export function couponTargetMatchesConsumerLocation(target: unknown, locationCodes?: string[]): boolean {
  return couponRegionTargetMatches(target, selectedConsumerDongCode(locationCodes));
}

export function couponTargetMatchesConsumerDong(
  target: unknown,
  couponType: unknown,
  storeDongCode: unknown,
  selectedDongCode?: string | null,
): boolean {
  const normalized = readConsumerCouponTarget(target, undefined, couponType, storeDongCode);
  if (!normalized || normalized.targetScope === "none") return false;
  return couponRegionTargetMatches(normalized, selectedDongCode);
}

/** Match browse selections as OR across validated administrative dongs; there is no distance/radius path. */
export function couponTargetMatchesConsumerBrowseSelection(
  target: unknown,
  couponType: unknown,
  storeDongCode: unknown,
  selectedRegionCodes?: string[],
): boolean {
  const codes = canonicalConsumerBrowseRegionCodes(selectedRegionCodes ?? []);
  if (codes === null) return false;
  if (codes.length === 0) return couponTargetMatchesConsumerDong(target, couponType, storeDongCode);
  return codes.some((code) => couponTargetMatchesConsumerDong(target, couponType, storeDongCode, code));
}

export function projectCouponTargetToLegacyCodes(target: unknown): string[] {
  return couponRegionTargetToLegacyCodes(target);
}

export function projectConsumerCouponTarget(target: ConsumerCouponTarget | CouponRegionTarget) {
  const normalized = normalizeCouponRegionTarget(target, { allowNone: true });
  return {
    targetMode: "region" as const,
    targetScope: normalized.targetScope,
    targetAreaLevel: normalized.targetAreaLevel,
    targetDistrictCode: normalized.targetDistrictCode,
    targetDongCodes: [...normalized.targetDongCodes],
    targetRegionCodes: projectCouponTargetToLegacyCodes(normalized),
  };
}
