import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { centralStore } from "./central-store";

const eventId = z.string().min(12).max(64);
const clientUserId = z.string().min(1).max(128);
const base = z.object({ eventId, clientUserId, displayName: z.string().max(120).optional() });

export const consumerIntegrationRouter = router({
  submitMembershipPayment: publicProcedure.input(base.extend({
    amount: z.number().int().positive().max(1_000_000),
    method: z.enum(["CARD", "AUTO_DEBIT", "BANK"]),
    receiptName: z.string().max(120).optional(),
  })).mutation(({ input }) => centralStore.submitMembershipPayment(input)),

  confirmTestMembershipPayment: publicProcedure.input(z.object({
    eventId,
    clientUserId,
    periodEnd: z.string().datetime(),
  })).mutation(({ input }) => centralStore.confirmTestMembershipPayment(input)),

  submitPartnerApplication: publicProcedure.input(base.extend({
    applicantName: z.string().min(1).max(120),
    phone: z.string().min(8).max(40),
    bank: z.string().min(1).max(80),
    accountNumber: z.string().min(4).max(40),
    accountHolder: z.string().min(1).max(120),
    isRecurringSubscription: z.boolean().default(true),
    isPartnerApplication: z.boolean().default(true),
    bankbookFileUrl: z.string().url().max(768).optional(),
  })).mutation(({ input }) => centralStore.submitPartnerApplication(input)),
});
