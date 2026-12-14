import { calculateFreeCouponBenefitKrw, CONSUMER_NON_MEMBER_BENEFIT_LIMIT_KRW, type FreeCouponDiscountMode } from "../../shared/free-distribution-policy";

export type ConsumerOfferIdentity = {
  storePublicId?: string;
  /** Legacy caller compatibility; storePublicId takes precedence. */
  merchantId?: string;
  productName: string;
  originalPrice: number;
};

export type ConsumerBusinessOfferIdentity = {
  businessRegistrationHash?: string | null;
  productName: string;
  originalPrice: number;
};

export type ConsumerCouponBenefitInput = {
  discountType?: string | null;
  discountMode?: string | null;
  discountValue?: number | string | null;
  originalPrice?: number | string | null;
  discount?: string | null;
};

export function normalizedProductName(value: string): string | undefined {
  const normalized = value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("ko-KR");
  return normalized || undefined;
}

export function normalizedPrice(value: unknown): number | undefined {
  if (value === null || value === undefined || typeof value === "boolean" || (typeof value === "string" && value.trim() === "")) return undefined;
  const price = Number(value);
  return Number.isSafeInteger(price) && price >= 0 ? price : undefined;
}

export function consumerOfferKey(identity: ConsumerOfferIdentity): string | undefined {
  const storePublicId = (identity.storePublicId ?? identity.merchantId ?? "").trim();
  const productName = normalizedProductName(identity.productName);
  const price = normalizedPrice(identity.originalPrice);
  if (!storePublicId || !productName || price === undefined) return undefined;
  return JSON.stringify([storePublicId, productName, price]);
}

export function consumerProductPriceKey(productNameValue: string, originalPriceValue: unknown): string | undefined {
  const productName = normalizedProductName(productNameValue);
  const price = normalizedPrice(originalPriceValue);
  if (!productName || price === undefined) return undefined;
  return JSON.stringify([productName, price]);
}

/** HMAC is computed server-side from the business registration number; only its 64-hex digest enters this key. */
export function consumerBusinessOfferKey(identity: ConsumerBusinessOfferIdentity): string | undefined {
  const businessRegistrationHash = identity.businessRegistrationHash?.trim().toLowerCase();
  const productName = normalizedProductName(identity.productName);
  const price = normalizedPrice(identity.originalPrice);
  if (!businessRegistrationHash || !/^[a-f0-9]{64}$/.test(businessRegistrationHash) || !productName || price === undefined) return undefined;
  return JSON.stringify([businessRegistrationHash, productName, price]);
}

/** Prefer the immutable claim-time HMAC; legacy rows may fall back only when no snapshot exists. */
export function consumerBusinessRegistrationHashForClaim(
  claimSnapshotHash: string | null | undefined,
  currentAccountHash: string | null | undefined,
): string | undefined {
  const value = claimSnapshotHash === null || claimSnapshotHash === undefined ? currentAccountHash : claimSnapshotHash;
  const normalized = value?.trim().toLowerCase();
  return normalized && /^[a-f0-9]{64}$/.test(normalized) ? normalized : undefined;
}

function discountMode(input: ConsumerCouponBenefitInput): FreeCouponDiscountMode {
  const explicit = input.discountMode?.toLowerCase() ?? input.discountType?.toLowerCase();
  if (["rate", "percent", "percentage"].includes(explicit ?? "")) return "rate";
  if (["amount", "fixed"].includes(explicit ?? "")) return "amount";
  if (["service", "free"].includes(explicit ?? "")) return "service";
  if (input.discount?.includes("%")) return "rate";
  if (input.discount?.includes("원")) return "amount";
  return "service";
}

export function consumerCouponBenefitKrw(input: ConsumerCouponBenefitInput): number {
  const mode = discountMode(input);
  const displayAmount = input.discount?.includes("원")
    ? normalizedPrice(input.discount.replace(/[^0-9]/g, ""))
    : undefined;
  const discountValue = mode === "amount" && displayAmount !== undefined
    ? displayAmount
    : normalizedPrice(input.discountValue) ?? (input.discount?.includes("%") ? normalizedPrice(input.discount.replace(/[^0-9]/g, "")) : undefined) ?? 0;
  const originalPrice = normalizedPrice(input.originalPrice) ?? 0;
  return calculateFreeCouponBenefitKrw(mode, discountValue, originalPrice) ?? 0;
}

export function consumerCouponIsMemberOnly(input: ConsumerCouponBenefitInput): boolean {
  return consumerCouponBenefitKrw(input) > CONSUMER_NON_MEMBER_BENEFIT_LIMIT_KRW;
}

export function consumerCouponRequiresMembership(
  input: ConsumerCouponBenefitInput,
  isPremium: boolean,
  isVerifiedMinor: boolean,
): boolean {
  return consumerCouponIsMemberOnly(input) && !isPremium && !isVerifiedMinor;
}

export function kstMonthBounds(value: Date = new Date()): { start: Date; end: Date } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(value);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const start = new Date(Date.UTC(year, month - 1, 1) - 9 * 60 * 60 * 1000);
  const end = new Date(Date.UTC(year, month, 1) - 9 * 60 * 60 * 1000);
  return { start, end };
}

export function isWithinKstMonth(value: string | Date, monthReference: Date = new Date()): boolean {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return false;
  const { start, end } = kstMonthBounds(monthReference);
  return date >= start && date < end;
}
