import {
  couponRegionTargetFromLegacyCodes,
  couponRegionTargetMatches,
  couponRegionTargetToLegacyCodes,
  createDongCouponTarget,
  createNoneCouponTarget,
  isCouponRegionTarget,
  isCouponStoreRadiusTarget,
  normalizeCouponRegionTarget,
  type CouponRegionTarget,
} from "../../../packages/region-picker/src/coupon-target";
import { isAdminRegionCode } from "../../../packages/region-picker/src/regions";

export { createDongCouponTarget };

export type BusinessCouponTarget = CouponRegionTarget & { targetMode: "region" };

function equalTargets(left: CouponRegionTarget, right: CouponRegionTarget): boolean {
  return left.targetScope === right.targetScope
    && left.targetAreaLevel === right.targetAreaLevel
    && left.targetDistrictCode === right.targetDistrictCode
    && left.targetDongCodes.length === right.targetDongCodes.length
    && left.targetDongCodes.every((code, index) => code === right.targetDongCodes[index]);
}

/** Resolve a create request without inferring nationwide from absent/empty codes. */
export function resolveBusinessCouponTarget(
  explicitValue: unknown,
  legacyCodes: unknown,
  couponType?: unknown,
  storeDongCode?: unknown,
): BusinessCouponTarget {
  if (!explicitValue || typeof explicitValue !== "object" || Array.isArray(explicitValue)) {
    throw new TypeError("신규 쿠폰에는 targetMode와 명시적 타깃 필드가 필요합니다.");
  }
  const explicit = explicitValue as Record<string, unknown>;
  if (explicit.targetMode !== "region") throw new TypeError("신규 쿠폰은 행정구역 타깃만 사용할 수 있습니다.");
  if (!isCouponRegionTarget(explicit)) throw new TypeError("쿠폰 대상 지역 스코프가 유효하지 않습니다.");
  const normalized = normalizeCouponRegionTarget(explicit);
  if (!Array.isArray(legacyCodes) || legacyCodes.length === 0) throw new TypeError("지역 타깃과 호환 코드가 모두 필요합니다.");
  const legacy = couponRegionTargetFromLegacyCodes(legacyCodes);
  if (!equalTargets(normalized, legacy)) throw new TypeError("명시적 지역 타깃과 호환 코드가 일치하지 않습니다.");
  if (couponType === "special" && (typeof storeDongCode !== "string" || !isAdminRegionCode(storeDongCode)
    || normalized.targetScope !== "dong" || normalized.targetDongCodes.length !== 1
    || normalized.targetDongCodes[0] !== storeDongCode)) {
    throw new TypeError("당일 특가는 매장에 등록된 정본 행정동으로만 노출할 수 있습니다.");
  }
  return { ...normalized, targetMode: "region" };
}

/** Decode legacy stored targets without any distance calculation; missing store region fails closed. */
export function decodeStoredBusinessCouponTarget(value: unknown, storeDongCode?: unknown): BusinessCouponTarget {
  if (isCouponStoreRadiusTarget(value, "special")) {
    if (typeof storeDongCode === "string" && isAdminRegionCode(storeDongCode)) {
      return { ...createDongCouponTarget([storeDongCode]), targetMode: "region" };
    }
    return { ...createNoneCouponTarget(), targetMode: "region" };
  }
  if (isCouponRegionTarget(value, { allowNone: true })) {
    return { ...normalizeCouponRegionTarget(value, { allowNone: true }), targetMode: "region" };
  }
  try {
    return { ...couponRegionTargetFromLegacyCodes(value, { emptyScope: "none", allowNone: true }), targetMode: "region" };
  } catch {
    return { ...createNoneCouponTarget(), targetMode: "region" };
  }
}

export function businessCouponTargetMode(_value: unknown): "region" {
  return "region";
}

export function businessCouponTargetLegacyCodes(value: unknown, storeDongCode?: unknown): string[] {
  return couponRegionTargetToLegacyCodes(decodeStoredBusinessCouponTarget(value, storeDongCode));
}

/** Claim eligibility is based only on a validated 10-digit administrative-dong code. */
export function businessCouponTargetMatchesClaim(
  value: unknown,
  selectedDongCode?: string | null,
  _couponType?: unknown,
  storeDongCode?: string | null,
): boolean {
  const target = decodeStoredBusinessCouponTarget(value, storeDongCode);
  if (target.targetScope === "none") return false;
  return couponRegionTargetMatches(target, selectedDongCode);
}
