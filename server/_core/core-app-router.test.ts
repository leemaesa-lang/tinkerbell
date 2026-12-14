import { describe, expect, it } from "vitest";
import type { TrpcContext } from "./context";
import { coreAppRouter } from "./core-app-router";
import { appRouter } from "../routers";

function context(): TrpcContext {
  return {
    req: {} as TrpcContext["req"],
    res: {} as TrpcContext["res"],
    user: null,
  };
}

describe("production core tRPC router", () => {
  it("contains the approved production namespaces without exposing adminCoupons", () => {
    const namespaces = Object.keys(coreAppRouter._def.record).sort();
    expect(namespaces).toEqual(["adminBusiness", "auth", "business", "communication", "consumerProfile", "marketplace", "membership", "partnerReferralAdmin", "phoneIdentity", "stagingFixtures", "system"]);
    expect(namespaces).not.toContain("adminCoupons");
    expect(namespaces).not.toContain("stagingAuth");
    expect(namespaces).not.toContain("integration");
    expect(namespaces).not.toContain("ops");
  });

  it("registers membership status behind phone identity authentication", async () => {
    const membershipProcedures = Object.keys(coreAppRouter._def.procedures)
      .filter(path => path.startsWith("membership."));
    expect(membershipProcedures).toEqual(["membership.getStatus"]);
    const caller = coreAppRouter.createCaller(context());
    await expect(caller.membership.getStatus()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("retains aggregate, subscription-management, and business-approval procedures only under adminBusiness", () => {
    const procedures = Object.keys(coreAppRouter._def.procedures);
    expect(procedures).toContain("adminBusiness.summary");
    expect(procedures).toContain("adminBusiness.storeSubscriptions");
    expect(procedures).toContain("adminBusiness.setStoreSubscription");
    expect(procedures).toContain("adminBusiness.accounts.reviewVerification");
    expect(procedures.some(path => path.startsWith("adminCoupons."))).toBe(false);

    const rootNamespaces = Object.keys(appRouter._def.record);
    expect(rootNamespaces).not.toContain("adminCoupons");
    expect(Object.keys(appRouter._def.procedures)).toContain("ops.coupons");
  });

  it("registers first-run profile saving and protects it behind phone identity", async () => {
    const profileProcedures = Object.keys(coreAppRouter._def.procedures)
      .filter(path => path.startsWith("consumerProfile."))
      .sort();
    expect(profileProcedures).toEqual([
      "consumerProfile.get",
      "consumerProfile.save",
      "consumerProfile.validateReferralCode",
    ]);
    const caller = coreAppRouter.createCaller(context());
    await expect(caller.consumerProfile.save({ mode: "FIRST_RUN", nickname: "민이" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects unauthenticated access to Admin aggregate and subscription operations", async () => {
    const caller = coreAppRouter.createCaller(context());
    await expect(caller.adminBusiness.summary()).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(caller.adminBusiness.storeSubscriptions()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("keeps the public health procedure available without authentication", async () => {
    const caller = coreAppRouter.createCaller(context());
    await expect(caller.system.health({ timestamp: 1 })).resolves.toEqual({ ok: true });
    await expect(caller.auth.me()).resolves.toBeNull();
  });
});
