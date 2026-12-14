import { describe, expect, it } from "vitest";
import { canConsumerBrowsePartnerStore } from "./partner-store-access";

describe("Consumer community partner-ad category access", () => {
  it("hides restricted store categories from users without adult verification", () => {
    expect(canConsumerBrowsePartnerStore("주류/유흥", false, false)).toBe(false);
    expect(canConsumerBrowsePartnerStore("숙박", false, undefined)).toBe(false);
    expect(canConsumerBrowsePartnerStore("식당·맛집", true, false)).toBe(false);
  });

  it("allows ordinary categories to unverified users and adult categories only to verified adults", () => {
    expect(canConsumerBrowsePartnerStore("식당·맛집", false, false)).toBe(true);
    expect(canConsumerBrowsePartnerStore("주류/유흥", false, true)).toBe(true);
    expect(canConsumerBrowsePartnerStore("숙박", false, true)).toBe(false);
  });
});
