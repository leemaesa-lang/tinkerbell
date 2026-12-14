import {
  isStoreAdultRestricted,
  normalizeStoreCategory,
  visibleStoreCategoriesForAdult,
} from "../../shared/store-category";

/** Whether a Consumer may see a Community partner-store ad for its category/adult flag. */
export function canConsumerBrowsePartnerStore(
  category: unknown,
  couponIsAdultOnly: unknown,
  isVerifiedAdult: boolean | undefined,
): boolean {
  const verifiedAdult = isVerifiedAdult === true;
  const normalizedCategory = normalizeStoreCategory(category);
  const visibleCategories = new Set<string>(visibleStoreCategoriesForAdult(verifiedAdult));
  if (!visibleCategories.has(normalizedCategory)) return false;
  return !isStoreAdultRestricted(category, couponIsAdultOnly) || verifiedAdult;
}
