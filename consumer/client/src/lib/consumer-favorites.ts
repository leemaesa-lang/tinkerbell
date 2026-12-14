export type FavoriteCouponIdentity = {
  id: number;
  bridgeCouponId?: string;
  storePublicId?: string;
  store?: string;
};

export function isFavoriteWalletPath(pathname: string): boolean {
  return /^\/(?:favorites|saved)\/?$/.test(pathname);
}

export function favoriteCouponCards<T extends FavoriteCouponIdentity>(
  coupons: readonly T[],
  favoritePublicIds: readonly string[],
): T[] {
  const saved = new Set(favoritePublicIds);
  const seen = new Set<string>();
  return coupons.filter((coupon) => {
    const publicId = coupon.bridgeCouponId ?? String(coupon.id);
    if (!saved.has(publicId) || seen.has(publicId)) return false;
    seen.add(publicId);
    return true;
  });
}

export function favoriteCouponUiIds(
  coupons: readonly FavoriteCouponIdentity[],
  favoritePublicIds: readonly string[],
): number[] {
  return favoriteCouponCards(coupons, favoritePublicIds).map((coupon) => coupon.id);
}

export function hasAnotherSavedCouponForStore(
  coupons: readonly FavoriteCouponIdentity[],
  favoritePublicIds: readonly string[],
  storePublicId: string,
  currentCouponPublicId: string,
): boolean {
  const savedCouponIds = new Set(favoritePublicIds);
  return coupons.some((coupon) => {
    const couponPublicId = String(coupon.bridgeCouponId ?? coupon.id);
    return coupon.storePublicId === storePublicId
      && couponPublicId !== currentCouponPublicId
      && savedCouponIds.has(couponPublicId);
  });
}

export function favoriteStoreNames<T extends FavoriteCouponIdentity & { store: string }>(
  coupons: readonly T[],
  favoriteStorePublicIds: readonly string[],
): string[] {
  const savedStores = new Set(favoriteStorePublicIds);
  const namesByStoreId = new Map<string, string>();
  for (const coupon of coupons) {
    const storePublicId = coupon.storePublicId;
    const storeName = coupon.store.trim();
    if (!storePublicId || !storeName || !savedStores.has(storePublicId) || namesByStoreId.has(storePublicId)) continue;
    namesByStoreId.set(storePublicId, storeName);
  }
  return [...namesByStoreId.values()];
}
