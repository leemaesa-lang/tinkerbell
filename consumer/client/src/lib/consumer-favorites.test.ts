import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { favoriteCouponCards, favoriteCouponUiIds, favoriteStoreNames, hasAnotherSavedCouponForStore, isFavoriteWalletPath } from "./consumer-favorites";

const home = readFileSync(new URL("../pages/Home.tsx", import.meta.url), "utf8");
const apiClient = readFileSync(new URL("./consumer-api.ts", import.meta.url), "utf8");
const apiServer = readFileSync(new URL("../../../server/consumer-api.ts", import.meta.url), "utf8");
const dbRepository = readFileSync(new URL("../../../server/consumer-db-repository.ts", import.meta.url), "utf8");
const sharedRepository = readFileSync(new URL("../../../server/shared-business-coupon-repository.ts", import.meta.url), "utf8");
const schema = readFileSync(new URL("../../../drizzle/schema.ts", import.meta.url), "utf8");
const rootSchema = readFileSync(new URL("../../../../drizzle/schema.ts", import.meta.url), "utf8");
const favoritesMigration = readFileSync(new URL("../../../../deploy/mariadb/migrations/0010_consumer_store_coupon_favorites.sql", import.meta.url), "utf8");
const routeManifest = JSON.parse(readFileSync(new URL("../../public/manus-routes.json", import.meta.url), "utf8")) as { routes: { path: string }[] };

describe("Consumer coupon favorites", () => {
  it("routes /favorites and /saved directly to the wallet favorite tab only", () => {
    expect(isFavoriteWalletPath("/favorites")).toBe(true);
    expect(isFavoriteWalletPath("/saved/")).toBe(true);
    expect(isFavoriteWalletPath("/stores/example")).toBe(false);
    expect(home).toContain("isFavoriteWalletPath(window.location.pathname)");
    expect(home).toContain('useState<NavTab>(() => isFavoriteWalletPath(window.location.pathname) ? "coupons"');
    expect(home).toContain('window.addEventListener("popstate", syncFavoriteRoute)');
    expect(routeManifest.routes.map((route) => route.path)).toEqual(expect.arrayContaining(["/favorites", "/saved"]));
  });

  it("maps server-owned public coupon IDs to visible UI coupon IDs", () => {
    expect(favoriteCouponUiIds([
      { id: 1, bridgeCouponId: "public-coupon-1" },
      { id: 2 },
      { id: 3, bridgeCouponId: "public-coupon-3" },
    ], ["public-coupon-1", "2"])).toEqual([1, 2]);
  });

  it("shows favorited cards and store names from live feed records by stable public ID", () => {
    const liveCoupons = [
      { id: 71, bridgeCouponId: "coupon-live-a", storePublicId: "store-live-a", store: "실제 매장 A" },
      { id: 72, bridgeCouponId: "coupon-live-b", storePublicId: "store-live-b", store: "실제 매장 B" },
      { id: 99, bridgeCouponId: "coupon-live-a", storePublicId: "store-live-a", store: "중복 피드 카드" },
    ];
    expect(favoriteCouponCards(liveCoupons, ["coupon-live-a"])).toEqual([liveCoupons[0]]);
    expect(favoriteStoreNames(liveCoupons, ["store-live-a"])).toEqual(["실제 매장 A"]);
  });

  it("keeps a store favorite when another saved coupon is absent from the active feed", () => {
    const activeFeed = [{ id: 71, bridgeCouponId: "coupon-live-a", storePublicId: "store-live-a" }];
    const serverFavorites = [{ id: 72, bridgeCouponId: "coupon-live-b", storePublicId: "store-live-a" }];
    expect(hasAnotherSavedCouponForStore(
      [...activeFeed, ...serverFavorites],
      ["coupon-live-a", "coupon-live-b"],
      "store-live-a",
      "coupon-live-a",
    )).toBe(true);
  });

  it("uses the authenticated same-origin REST API and keeps card hearts server-owned", () => {
    expect(apiClient).toContain('requestFrom<ConsumerFavoritesDto>("/api", "/consumer/me/favorites"');
    expect(apiClient).toContain('`/consumer/me/favorites/coupons/${encodeURIComponent(couponPublicId)}`');
    expect(apiServer).toContain('const authenticatedOpenId = (req: Request)');
    expect(apiServer).toContain('router.put("/consumer/me/favorites/stores/:storePublicId"');
    expect(apiServer).toContain('router.delete("/consumer/me/favorites/stores/:storePublicId"');
    expect(apiServer).toContain('router.put("/consumer/me/favorites/coupons/:couponPublicId"');
    expect(apiServer).toContain('router.delete("/consumer/me/favorites/coupons/:couponPublicId"');
    expect(apiServer).toContain('res.setHeader("Cache-Control", "private, no-store")');
    expect(apiServer).toContain("favoritePublicId(req.params.couponPublicId)");
    expect(apiServer).toContain("couponRepository.listFavoriteStores(openId, isVerifiedAdult)");
    expect(dbRepository).toContain("businessStores.publicId, storePublicId");
    expect(dbRepository).toContain("businessCoupons.publicId, couponPublicId");
    expect(dbRepository).toContain("onDuplicateKeyUpdate");
    expect(sharedRepository).toContain("consumerFavoriteStores");
    expect(sharedRepository).toContain("async listFavoriteStores(userOpenId, isVerifiedAdult = false)");
    expect(sharedRepository).toContain("!isStoreAdultRestricted(store.category, false)");
    expect(schema).toContain('mysqlTable("consumer_favorite_stores"');
    expect(schema).toContain('mysqlTable("consumer_favorite_coupons"');
    expect(schema).toContain('mysqlTable("marketplaceListingFavorites"');
    expect(rootSchema).toContain("consumerFavoriteStores,");
    expect(rootSchema).toContain("consumerFavoriteCoupons,");
    expect(favoritesMigration).toContain("CREATE TABLE `consumer_favorite_stores`");
    expect(favoritesMigration).toContain("CREATE TABLE `consumer_favorite_coupons`");
    expect(home).toContain("await consumerApi.setFavoriteCoupon(couponPublicId, nextFavorite)");
    expect(home).toContain("favoriteCouponItems={favoriteCouponItems}");
    expect(home).toContain("favoriteStoreItems={favoriteStoreRecords}");
    expect(home).toContain("favoriteStoreItems.map((store)");
    expect(home).toContain("onRemoveFavoriteStore={removeFavoriteStore}");
    expect(home).toContain("toggleFavoriteCoupon(liveCoupon)");
    expect(home).toContain("favoriteCouponPublicIdSet.has(String(liveCoupon.bridgeCouponId ?? liveCoupon.id))");
    expect(home).not.toContain("dangam_favorite_coupon_ids");
  });

  it("keeps coupon-card selection connected to its detail modal", () => {
    expect(home).toContain("onClick={onSelect}");
    expect(home).toContain("onSelect={() => { setSelectedSource(\"home\"); setSelected(liveCoupon); }}");
    expect(home).toContain("{selected && <DetailSheet");
  });
});
