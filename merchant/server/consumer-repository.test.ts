import { describe, expect, it } from "vitest";
import { createDevelopmentRepository, RepositoryError } from "./consumer-repository";

describe("consumer coupon repository", () => {
  it("returns the neighborhood coupon feed", async () => {
    const repository = createDevelopmentRepository();
    const coupons = await repository.listCoupons({ regionCodes: ["1168064000"], userId: "test-user" });
    expect(coupons).toHaveLength(9);
    expect(coupons[0]?.title).toBe("아메리카노 1잔 무료");
    expect(coupons[0]?.targetRegionCodes).toEqual(["1168064000"]);
    expect(coupons[0]?.address).toBe("강남");
    expect(coupons[0]?.storeAddress).toContain("테헤란로");
    await expect(repository.listCoupons({ regionCodes: ["역삼1동"], userId: "test-user" })).resolves.toHaveLength(0);
  });

  it("prevents the same merchant coupon from being claimed twice in one month", async () => {
    const repository = createDevelopmentRepository();
    await repository.claimCoupon("test-user", "1", { pickupTime: "오늘 12:00" });
    await expect(repository.claimCoupon("test-user", "1", {})).rejects.toMatchObject<RepositoryError>({
      code: "MONTHLY_CLAIM_LIMIT",
    });
  });

  it("allows the same merchant coupon to be claimed again after returning it", async () => {
    const repository = createDevelopmentRepository();
    const claimed = await repository.claimCoupon("return-user", "2", { pickupTime: "오늘 12:00" });
    await expect(repository.returnCoupon("return-user", claimed.id)).resolves.toMatchObject({ status: "RETURNED" });
    await expect(repository.claimCoupon("return-user", "2", { pickupTime: "오늘 13:00" })).resolves.toMatchObject({ status: "ACTIVE" });
  });
});

it("allows an approved regular member to claim a member-only coupon", async () => {
  const repository = createDevelopmentRepository();
  await expect(repository.claimCoupon("approved-member", "3", { isPremium: true })).resolves.toMatchObject({ couponId: "3" });
});

it("requires the merchant PIN and rejects an incorrect PIN", async () => {
  const repository = createDevelopmentRepository();
  const claimed = await repository.claimCoupon("pin-test-user", "1", {});
  await expect(
    repository.useCoupon("pin-test-user", claimed.id, "0000", undefined, claimed.coupon.usageType, "MERCHANT_PIN"),
  ).rejects.toMatchObject<RepositoryError>({ code: "INVALID_PIN" });
  await expect(
    repository.useCoupon("pin-test-user", claimed.id, "1234", undefined, claimed.coupon.usageType, "MERCHANT_PIN"),
  ).resolves.toMatchObject({ status: "USED" });
});
