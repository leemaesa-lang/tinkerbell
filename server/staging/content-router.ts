import { TRPCError } from "@trpc/server";
import { isStagingHostForAudience } from "../../shared/staging-host-policy";
import { publicProcedure, router } from "../_core/trpc";

export interface StagingAdminSummary {
  totalRecords: number;
  regionCount: number;
  paymentScenarioCount: number;
  batches: Array<{ version: string }>;
  breakdown: Array<{ type: string; total: number }>;
  // Type-only compatibility with the existing staging preview page. The route below
  // remains fail-closed and never creates or returns these metrics.
  previewMetrics: {
    monthlySubscriptionStoreCount: number;
    monthlySubscriptionRevenueKrw: number;
    monthlyPartnerSettlementTotalKrw: number;
    partnerSettlementPaidStoreCount: number;
    monthlyCouponRedemptions: number;
    cumulativeConsumerMemberCount: number;
  };
}

async function unavailableSummary(): Promise<StagingAdminSummary> {
  throw new TRPCError({ code: "NOT_FOUND", message: "Staging fixture data is unavailable." });
}

export const stagingContentRouter = router({
  adminSummary: publicProcedure.query(async ({ ctx }) => {
    const requestHost = ctx.req.headers.host;
    if (process.env.NODE_ENV !== "staging" || !isStagingHostForAudience(requestHost, "admin")) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Not Found" });
    }
    return unavailableSummary();
  }),
});
