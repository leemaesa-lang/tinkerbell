import { existsSync, readFileSync } from "node:fs";
import { adminRegions } from "@tinkerbell/region-picker";
import { describe, expect, it } from "vitest";
import { resolveMarketplaceListingRegionCodes } from "./marketplace-chat";

const implementation = readFileSync(new URL("./marketplace-chat.ts", import.meta.url), "utf8");
const router = readFileSync(new URL("./routers.ts", import.meta.url), "utf8");
const schema = readFileSync(new URL("../drizzle/schema.ts", import.meta.url), "utf8");
const journal = JSON.parse(readFileSync(new URL("../drizzle/meta/_journal.json", import.meta.url), "utf8")) as {
  entries: Array<{ idx: number; tag: string }>;
};

describe("Marketplace official-region location policy", () => {
  it("keeps only an official region code in the public listing DTO", () => {
    const publicDto = implementation.slice(
      implementation.indexOf("function publicListing"),
      implementation.indexOf("function compactCreatedLabel"),
    );
    expect(publicDto).toContain("regionCode: row.regionCode");
    expect(publicDto).not.toMatch(/\b(?:latitude|longitude|locationConsentAt)\b/);
  });

  it("fails closed on a missing region filter and never widens it to every listing", () => {
    const code = adminRegions[0].code;
    expect(resolveMarketplaceListingRegionCodes([])).toEqual([]);
    expect(resolveMarketplaceListingRegionCodes([code])).toEqual([code]);
    expect(implementation).toContain("if (canonicalRegionCodes.length === 0) return [];");
    expect(implementation).toContain(".where(inArray(marketplaceListings.regionCode, canonicalRegionCodes))");
  });

  it("does not accept raw GPS coordinates or expose a radius-search API", () => {
    const marketplaceRouter = router.slice(router.indexOf("marketplace: router({"), router.indexOf("integration: integrationRouter"));
    expect(implementation).not.toMatch(/\b(?:latitude|longitude|locationConsentAt|listNearbyMarketplaceListings)\b/);
    expect(marketplaceRouter).not.toMatch(/\b(?:latitude|longitude|locationConsent|listNearbyListings)\b/);
    expect(marketplaceRouter).toContain("listListings: publicProcedure");
    expect(marketplaceRouter).toContain("publishMarketplaceListing(input.listing");
  });

  it("persists only the immutable official region code for a newly published listing", () => {
    const listingInput = implementation.slice(
      implementation.indexOf("export type MarketplaceListingInput"),
      implementation.indexOf("type ActorRole"),
    );
    const publish = implementation.slice(
      implementation.indexOf("export async function publishMarketplaceListing"),
      implementation.indexOf("export async function openMarketplaceChat"),
    );
    const listingSchema = schema.slice(
      schema.indexOf("export const marketplaceListings"),
      schema.indexOf("export const marketplaceChatRooms"),
    );
    expect(listingInput).toContain("regionCode: string");
    expect(listingInput).not.toMatch(/\b(?:latitude|longitude|location)\b/);
    expect(publish).toContain("regionCode: initialRegionCodes[0]");
    expect(publish).not.toMatch(/\b(?:latitude|longitude|locationConsentAt)\b/);
    expect(listingSchema).toContain('regionCode: varchar("regionCode"');
    expect(listingSchema).not.toMatch(/\b(?:latitude|longitude|locationConsentAt)\b/);
  });

  it("does not register or apply the obsolete coordinate-storage migration", () => {
    const migrationUrl = new URL("../drizzle/0014_marketplace_listing_location.sql", import.meta.url);
    const snapshotUrl = new URL("../drizzle/meta/0014_snapshot.json", import.meta.url);
    expect(existsSync(migrationUrl)).toBe(false);
    expect(existsSync(snapshotUrl)).toBe(false);
    expect(journal.entries).toContainEqual(expect.objectContaining({ idx: 13, tag: "0013_communication_room_type" }));
    expect(journal.entries.some((entry) => entry.tag === "0014_marketplace_listing_location")).toBe(false);
  });
});
