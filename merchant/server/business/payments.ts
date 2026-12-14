import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  businessPaymentMethods,
  businessPaymentTransactions,
  businessWalletBalances,
  stores,
} from "../../drizzle/schema";
import { protectedProcedure as authenticatedProcedure, router } from "../_core/trpc";
import { requireAccountManager } from "./access";
import { writeAuditEvent } from "./audit";
import { decryptField, encryptField, newPublicId } from "./security";

export function isStagingPaymentsApiEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV === "staging";
}

const protectedProcedure = authenticatedProcedure.use(({ next }) => {
  if (!isStagingPaymentsApiEnabled()) {
    throw new TRPCError({ code: "NOT_FOUND", message: "요청 경로를 찾을 수 없습니다." });
  }
  return next();
});

const supportedPayMethods = ["CARD", "TRANSFER", "MOBILE"] as const;
type SupportedPayMethod = (typeof supportedPayMethods)[number];
type ClientPaymentStatus = "paid" | "pending" | "cancelled" | "failed";

type PortOneConfig = {
  storeId: string;
  channelKey: string;
  apiSecret: string;
  supportedMethods: SupportedPayMethod[];
};

type PortOnePayment = {
  id?: unknown;
  status?: unknown;
  storeId?: unknown;
  currency?: unknown;
  amount?: { total?: unknown } | null;
  transactionId?: unknown;
  receipt?: { url?: unknown } | null;
};

const accountScopeSchema = z.object({
  accountPublicId: z.string().uuid(),
  storePublicId: z.string().uuid().optional(),
});

const topupStartSchema = accountScopeSchema.extend({
  idempotencyKey: z.string().uuid(),
  amount: z.number().int().safe().min(50_000).max(999_999_999),
  payMethod: z.enum(supportedPayMethods),
});

const topupPaymentSchema = accountScopeSchema.extend({
  paymentId: z.string().trim().min(8).max(64),
});

const topupHistorySchema = accountScopeSchema.extend({
  limit: z.number().int().min(1).max(100).default(20),
});

const savePayoutAccountSchema = accountScopeSchema.extend({
  bankName: z.string().trim().min(2).max(40),
  accountNumber: z.string().trim().regex(/^\d{8,20}$/, "계좌번호는 숫자 8~20자리로 입력해 주세요."),
  accountHolderName: z.string().trim().min(2).max(40),
  consentAccepted: z.literal(true),
});

function parseSupportedMethods(value: string | undefined): SupportedPayMethod[] {
  if (!value) return [];
  const requested = value.split(",").map(item => item.trim().toUpperCase()).filter(Boolean);
  return [...new Set(requested.filter((item): item is SupportedPayMethod =>
    (supportedPayMethods as readonly string[]).includes(item),
  ))];
}

/** Only a separately verified PortOne TEST channel can enable checkout on staging. */
export function getStagingPortOneConfig(env: NodeJS.ProcessEnv = process.env): PortOneConfig | null {
  if (env.NODE_ENV !== "staging" || env.PORTONE_MODE?.trim().toLowerCase() !== "test") return null;
  if (env.PORTONE_TEST_CHANNEL_VERIFIED !== "1") return null;
  const storeId = env.PORTONE_STORE_ID?.trim();
  const channelKey = env.PORTONE_CHANNEL_KEY?.trim();
  const apiSecret = env.PORTONE_API_SECRET?.trim();
  const methods = parseSupportedMethods(env.PORTONE_SUPPORTED_METHODS);
  if (!storeId || !channelKey || !apiSecret || methods.length === 0) return null;
  return { storeId, channelKey, apiSecret, supportedMethods: methods };
}

export function parseTopupPayMethod(orderId: string): SupportedPayMethod | "UNKNOWN" {
  const match = /^tkb-topup-(CARD|TRANSFER|MOBILE)-[0-9a-f-]{36}$/i.exec(orderId);
  if (!match) return "UNKNOWN";
  return match[1].toUpperCase() as SupportedPayMethod;
}

export function maskAccountHolderName(value: string): string {
  const name = value.trim();
  if (name.length <= 2) return `${name[0] ?? ""}*`;
  return `${name[0]}${"*".repeat(Math.max(1, name.length - 2))}${name[name.length - 1]}`;
}

export function classifyPortOneStatus(status: unknown): ClientPaymentStatus {
  if (status === "PAID") return "paid";
  if (status === "CANCELLED") return "cancelled";
  if (status === "FAILED") return "failed";
  return "pending";
}

function requireCheckoutConfig(): PortOneConfig {
  const config = getStagingPortOneConfig();
  if (!config) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "스테이징 테스트 결제 설정이 확인되지 않아 결제를 시작하거나 승인할 수 없습니다.",
    });
  }
  return config;
}

function assertPortOnePaymentMatches(
  payment: PortOnePayment,
  expected: { paymentId: string; amount: number; storeId: string },
): void {
  if (payment.id !== expected.paymentId) {
    throw new TRPCError({ code: "CONFLICT", message: "결제 식별 정보를 확인할 수 없습니다." });
  }
  if (payment.storeId !== expected.storeId) {
    throw new TRPCError({ code: "CONFLICT", message: "결제가 스테이징 테스트 상점과 일치하지 않습니다." });
  }
  if (payment.currency !== "KRW") {
    throw new TRPCError({ code: "CONFLICT", message: "결제 통화가 원화와 일치하지 않습니다." });
  }
  if (typeof payment.amount?.total !== "number" || payment.amount.total !== expected.amount) {
    throw new TRPCError({ code: "CONFLICT", message: "결제 금액이 주문 금액과 일치하지 않습니다." });
  }
}

async function fetchPortOnePayment(config: PortOneConfig, paymentId: string): Promise<PortOnePayment> {
  let response: Response;
  try {
    response = await fetch(`https://api.portone.io/payments/${encodeURIComponent(paymentId)}`, {
      method: "GET",
      headers: {
        Authorization: `PortOne ${config.apiSecret}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "PortOne 결제 상태를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요." });
  }
  if (!response.ok) {
    // Provider response bodies may contain personal/payment metadata; never echo them to the client or logs.
    throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "PortOne 결제 상태를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요." });
  }
  try {
    return await response.json() as PortOnePayment;
  } catch {
    throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "PortOne 결제 응답을 확인하지 못했습니다." });
  }
}

function duplicateKeyError(error: unknown): boolean {
  const candidate = error as { code?: unknown; errno?: unknown };
  return candidate?.code === "ER_DUP_ENTRY" || candidate?.errno === 1062;
}

function payoutOutput(method: typeof businessPaymentMethods.$inferSelect, details: { bankName: string; accountHolderName: string }) {
  return {
    bankName: details.bankName,
    accountNumberLastFour: method.lastFour,
    accountHolderMasked: maskAccountHolderName(details.accountHolderName),
    verificationStatus: "unverified" as const,
  };
}

export const paymentsRouter = router({
  checkoutConfig: protectedProcedure.input(accountScopeSchema).query(async ({ ctx, input }) => {
    const { db, account } = await requireAccountManager(ctx.user.id, input.accountPublicId);
    const config = getStagingPortOneConfig();
    if (!config) return { configured: false, storeId: null, channelKey: null, supportedMethods: [] as SupportedPayMethod[] };

    let storeCount: number;
    if (input.storePublicId) {
      const [store] = await db.select({ id: stores.id })
        .from(stores)
        .where(and(eq(stores.accountId, account.id), eq(stores.publicId, input.storePublicId), eq(stores.isActive, true)))
        .limit(1);
      if (!store) throw new TRPCError({ code: "NOT_FOUND", message: "선택한 매장을 찾을 수 없습니다." });
      storeCount = 1;
    } else {
      const activeStores = await db.select({ id: stores.id }).from(stores)
        .where(and(eq(stores.accountId, account.id), eq(stores.isActive, true)));
      storeCount = activeStores.length;
    }

    if (storeCount !== 1) {
      return { configured: false, storeId: null, channelKey: null, supportedMethods: [] as SupportedPayMethod[], reason: "store_selection_required" as const };
    }
    return {
      configured: true,
      storeId: config.storeId,
      channelKey: config.channelKey,
      supportedMethods: config.supportedMethods,
    };
  }),

  walletSummary: protectedProcedure.input(accountScopeSchema).query(async ({ ctx, input }) => {
    const { db, account } = await requireAccountManager(ctx.user.id, input.accountPublicId);
    let scopedStoreIds: number[] | undefined;
    if (input.storePublicId) {
      const [store] = await db.select({ id: stores.id }).from(stores)
        .where(and(eq(stores.accountId, account.id), eq(stores.publicId, input.storePublicId)))
        .limit(1);
      if (!store) throw new TRPCError({ code: "NOT_FOUND", message: "선택한 매장을 찾을 수 없습니다." });
      scopedStoreIds = [store.id];
    } else {
      const accountStores = await db.select({ id: stores.id }).from(stores).where(eq(stores.accountId, account.id));
      scopedStoreIds = accountStores.map(store => store.id);
    }

    if (scopedStoreIds.length === 0) return { availableBalance: 0, lockedAmount: 0 };
    const balances = await db.select({ availableBalance: businessWalletBalances.availableBalance, lockedBalance: businessWalletBalances.lockedBalance })
      .from(businessWalletBalances)
      .where(inArray(businessWalletBalances.storeId, scopedStoreIds));
    return balances.reduce((total, row) => ({
      availableBalance: total.availableBalance + row.availableBalance,
      lockedAmount: total.lockedAmount + row.lockedBalance,
    }), { availableBalance: 0, lockedAmount: 0 });
  }),

  topupHistory: protectedProcedure.input(topupHistorySchema).query(async ({ ctx, input }) => {
    const { db, account } = await requireAccountManager(ctx.user.id, input.accountPublicId);
    const conditions = [
      eq(businessPaymentTransactions.accountId, account.id),
      eq(businessPaymentTransactions.transactionType, "wallet_topup"),
    ];
    if (input.storePublicId) {
      const [store] = await db.select({ id: stores.id }).from(stores)
        .where(and(eq(stores.accountId, account.id), eq(stores.publicId, input.storePublicId)))
        .limit(1);
      if (!store) throw new TRPCError({ code: "NOT_FOUND", message: "선택한 매장을 찾을 수 없습니다." });
      conditions.push(eq(businessPaymentTransactions.storeId, store.id));
    }
    const rows = await db.select().from(businessPaymentTransactions)
      .where(and(...conditions))
      .orderBy(desc(businessPaymentTransactions.createdAt))
      .limit(input.limit);
    return rows.map(row => ({
      paymentId: row.orderId,
      amount: row.amount,
      payMethod: parseTopupPayMethod(row.orderId),
      easyPayProvider: null,
      status: row.status === "succeeded" ? "paid" : row.status === "failed" ? "failed" : "pending",
      paidAt: row.confirmedAt,
      createdAt: row.createdAt,
    }));
  }),

  payoutAccount: protectedProcedure.input(accountScopeSchema).query(async ({ ctx, input }) => {
    const { db, account } = await requireAccountManager(ctx.user.id, input.accountPublicId);
    let storeIds: number[];
    if (input.storePublicId) {
      const [store] = await db.select({ id: stores.id }).from(stores)
        .where(and(eq(stores.accountId, account.id), eq(stores.publicId, input.storePublicId)))
        .limit(1);
      if (!store) throw new TRPCError({ code: "NOT_FOUND", message: "선택한 매장을 찾을 수 없습니다." });
      storeIds = [store.id];
    } else {
      const accountStores = await db.select({ id: stores.id }).from(stores).where(eq(stores.accountId, account.id));
      storeIds = accountStores.map(store => store.id);
    }
    if (storeIds.length === 0) return null;

    const methods = await db.select().from(businessPaymentMethods)
      .where(and(
        eq(businessPaymentMethods.accountId, account.id),
        eq(businessPaymentMethods.methodKind, "partner_payout"),
        inArray(businessPaymentMethods.storeId, storeIds),
        inArray(businessPaymentMethods.status, ["pending", "active"]),
      ))
      .orderBy(desc(businessPaymentMethods.updatedAt))
      .limit(2);
    // The client currently sends accountPublicId only. Never choose an arbitrary store account.
    if (methods.length !== 1) return null;
    let details: { bankName?: unknown; accountHolderName?: unknown };
    try {
      const decoded = decryptField(methods[0].encryptedDetails);
      details = decoded ? JSON.parse(decoded) as { bankName?: unknown; accountHolderName?: unknown } : {};
    } catch {
      throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "저장된 계좌 정보를 안전하게 확인할 수 없습니다." });
    }
    if (typeof details.bankName !== "string" || typeof details.accountHolderName !== "string") {
      throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "저장된 계좌 정보 형식이 올바르지 않습니다." });
    }
    return payoutOutput(methods[0], { bankName: details.bankName, accountHolderName: details.accountHolderName });
  }),

  startTopup: protectedProcedure.input(topupStartSchema).mutation(async ({ ctx, input }) => {
    const { db, account } = await requireAccountManager(ctx.user.id, input.accountPublicId);
    const config = requireCheckoutConfig();
    if (!config.supportedMethods.includes(input.payMethod)) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "선택한 결제수단은 스테이징에서 사용할 수 없습니다." });
    }

    const findExisting = async () => {
      const [row] = await db.select().from(businessPaymentTransactions)
        .where(eq(businessPaymentTransactions.idempotencyKey, input.idempotencyKey)).limit(1);
      return row;
    };
    const validateReplay = async (row: typeof businessPaymentTransactions.$inferSelect) => {
      if (row.accountId !== account.id || row.amount !== input.amount || parseTopupPayMethod(row.orderId) !== input.payMethod) {
        throw new TRPCError({ code: "CONFLICT", message: "같은 멱등성 키로 다른 충전 요청을 처리할 수 없습니다." });
      }
      if (input.storePublicId) {
        const [requestedStore] = await db.select({ id: stores.id }).from(stores).where(and(
          eq(stores.accountId, account.id), eq(stores.publicId, input.storePublicId),
        )).limit(1);
        if (!requestedStore || row.storeId !== requestedStore.id) {
          throw new TRPCError({ code: "CONFLICT", message: "같은 멱등성 키를 다른 매장 충전 요청에 사용할 수 없습니다." });
        }
      }
      return {
        paymentId: row.orderId,
        storeId: config.storeId,
        channelKey: config.channelKey,
        orderName: "Tinkerbell 충전금 충전",
        amount: row.amount,
      };
    };

    const existing = await findExisting();
    if (existing) return validateReplay(existing);

    const [store] = input.storePublicId
      ? await db.select().from(stores).where(and(
        eq(stores.accountId, account.id), eq(stores.publicId, input.storePublicId), eq(stores.isActive, true),
      )).limit(1)
      : await db.select().from(stores).where(and(eq(stores.accountId, account.id), eq(stores.isActive, true))).limit(2);

    if (!store) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "충전할 매장을 먼저 등록해 주세요." });
    if (!input.storePublicId) {
      const accountStores = await db.select({ id: stores.id }).from(stores)
        .where(and(eq(stores.accountId, account.id), eq(stores.isActive, true))).limit(2);
      if (accountStores.length !== 1) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "여러 매장 중 충전할 매장을 선택해야 합니다. 사업자 화면의 매장 선택 연동이 필요합니다." });
      }
    }
    const orderId = `tkb-topup-${input.payMethod}-${newPublicId()}`;
    try {
      await db.insert(businessPaymentTransactions).values({
        publicId: newPublicId(),
        accountId: account.id,
        storeId: store.id,
        actorUserId: ctx.user.id,
        provider: "portone",
        transactionType: "wallet_topup",
        orderId,
        idempotencyKey: input.idempotencyKey,
        amount: input.amount,
        status: "pending",
      });
    } catch (error) {
      if (!duplicateKeyError(error)) throw error;
      const raced = await findExisting();
      if (raced) return validateReplay(raced);
      throw new TRPCError({ code: "CONFLICT", message: "충전 요청이 중복되어 처리되지 않았습니다. 새 요청으로 다시 시도해 주세요." });
    }

    return {
      paymentId: orderId,
      storeId: config.storeId,
      channelKey: config.channelKey,
      orderName: "Tinkerbell 충전금 충전",
      amount: input.amount,
    };
  }),

  confirmTopup: protectedProcedure.input(topupPaymentSchema).mutation(async ({ ctx, input }) => {
    const { db, account } = await requireAccountManager(ctx.user.id, input.accountPublicId);
    const [transaction] = await db.select().from(businessPaymentTransactions).where(and(
      eq(businessPaymentTransactions.accountId, account.id),
      eq(businessPaymentTransactions.orderId, input.paymentId),
      eq(businessPaymentTransactions.transactionType, "wallet_topup"),
    )).limit(1);
    if (!transaction) throw new TRPCError({ code: "NOT_FOUND", message: "충전 요청을 찾을 수 없습니다." });
    if (input.storePublicId) {
      const [store] = await db.select({ id: stores.id }).from(stores).where(and(
        eq(stores.accountId, account.id), eq(stores.publicId, input.storePublicId), eq(stores.id, transaction.storeId),
      )).limit(1);
      if (!store) throw new TRPCError({ code: "FORBIDDEN", message: "충전 요청의 매장 범위가 일치하지 않습니다." });
    }
    if (transaction.status === "succeeded") return { amount: transaction.amount, paymentId: transaction.orderId, receiptUrl: null };
    if (transaction.status === "failed") throw new TRPCError({ code: "CONFLICT", message: "이미 실패 처리된 충전 요청입니다." });

    const config = requireCheckoutConfig();
    const payment = await fetchPortOnePayment(config, transaction.orderId);
    assertPortOnePaymentMatches(payment, { paymentId: transaction.orderId, amount: transaction.amount, storeId: config.storeId });
    if (payment.status !== "PAID") {
      if (payment.status === "FAILED" || payment.status === "CANCELLED") {
        await db.update(businessPaymentTransactions).set({ status: "failed" }).where(and(
          eq(businessPaymentTransactions.id, transaction.id), eq(businessPaymentTransactions.status, "pending"),
        ));
        await writeAuditEvent(db, ctx.user.id, account.id, transaction.storeId, "payment.topup_failed", "payment_transaction", transaction.publicId, { providerStatus: String(payment.status) });
      }
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "PortOne에서 결제 완료가 확인되지 않았습니다. 승인된 결제만 충전금에 반영됩니다." });
    }

    const receiptUrl = typeof payment.receipt?.url === "string" && payment.receipt.url.startsWith("https://")
      ? payment.receipt.url
      : null;
    await db.transaction(async tx => {
      const [locked] = await tx.select().from(businessPaymentTransactions)
        .where(and(eq(businessPaymentTransactions.id, transaction.id), eq(businessPaymentTransactions.accountId, account.id)))
        .limit(1).for("update");
      if (!locked) throw new TRPCError({ code: "NOT_FOUND", message: "충전 요청을 찾을 수 없습니다." });
      if (locked.status === "succeeded") return;
      if (locked.status !== "pending") throw new TRPCError({ code: "CONFLICT", message: "충전 요청의 상태가 변경되어 반영되지 않았습니다." });

      await tx.insert(businessWalletBalances).values({ accountId: account.id, storeId: locked.storeId, availableBalance: 0, lockedBalance: 0 })
        .onDuplicateKeyUpdate({ set: { updatedAt: new Date() } });
      const [wallet] = await tx.select().from(businessWalletBalances)
        .where(eq(businessWalletBalances.storeId, locked.storeId)).limit(1).for("update");
      if (!wallet || wallet.accountId !== account.id) throw new TRPCError({ code: "CONFLICT", message: "매장 충전금 계정 범위를 확인할 수 없습니다." });
      await tx.update(businessWalletBalances).set({
        availableBalance: sql`${businessWalletBalances.availableBalance} + ${locked.amount}`,
        updatedAt: new Date(),
      }).where(and(eq(businessWalletBalances.accountId, account.id), eq(businessWalletBalances.storeId, locked.storeId)));
      await tx.update(businessPaymentTransactions).set({
        status: "succeeded",
        confirmedAt: new Date(),
        providerTransactionId: typeof payment.transactionId === "string" ? payment.transactionId : null,
        updatedAt: new Date(),
      }).where(and(eq(businessPaymentTransactions.id, locked.id), eq(businessPaymentTransactions.status, "pending")));
      await writeAuditEvent(tx as never, ctx.user.id, account.id, locked.storeId, "payment.topup_confirmed", "payment_transaction", locked.publicId, { amount: locked.amount });
    });
    return { amount: transaction.amount, paymentId: transaction.orderId, receiptUrl };
  }),

  cancelTopup: protectedProcedure.input(topupPaymentSchema).mutation(async ({ ctx, input }) => {
    const { db, account } = await requireAccountManager(ctx.user.id, input.accountPublicId);
    const [transaction] = await db.select().from(businessPaymentTransactions).where(and(
      eq(businessPaymentTransactions.accountId, account.id),
      eq(businessPaymentTransactions.orderId, input.paymentId),
      eq(businessPaymentTransactions.transactionType, "wallet_topup"),
    )).limit(1);
    if (!transaction) throw new TRPCError({ code: "NOT_FOUND", message: "충전 요청을 찾을 수 없습니다." });
    if (input.storePublicId) {
      const [store] = await db.select({ id: stores.id }).from(stores).where(and(
        eq(stores.accountId, account.id), eq(stores.publicId, input.storePublicId), eq(stores.id, transaction.storeId),
      )).limit(1);
      if (!store) throw new TRPCError({ code: "FORBIDDEN", message: "충전 요청의 매장 범위가 일치하지 않습니다." });
    }
    if (transaction.status === "succeeded") return { status: "paid" as const };
    if (transaction.status === "failed") return { status: "failed" as const };

    const config = requireCheckoutConfig();
    const payment = await fetchPortOnePayment(config, transaction.orderId);
    assertPortOnePaymentMatches(payment, { paymentId: transaction.orderId, amount: transaction.amount, storeId: config.storeId });
    const status = classifyPortOneStatus(payment.status);
    if (status === "pending") return { status };
    if (status === "failed" || status === "cancelled") {
      await db.update(businessPaymentTransactions).set({ status: "failed", updatedAt: new Date() }).where(and(
        eq(businessPaymentTransactions.id, transaction.id), eq(businessPaymentTransactions.status, "pending"),
      ));
      await writeAuditEvent(db, ctx.user.id, account.id, transaction.storeId, "payment.topup_failed", "payment_transaction", transaction.publicId, { providerStatus: String(payment.status) });
      return { status };
    }
    // The UI calls cancelTopup after an ambiguous browser result. A provider-confirmed PAID
    // state must be reconciled and credited exactly once; this route never requests a refund.
    const [locked] = await db.select().from(businessPaymentTransactions).where(and(
      eq(businessPaymentTransactions.id, transaction.id), eq(businessPaymentTransactions.accountId, account.id),
    )).limit(1);
    if (!locked) throw new TRPCError({ code: "NOT_FOUND", message: "충전 요청을 찾을 수 없습니다." });
    await db.transaction(async tx => {
      const [current] = await tx.select().from(businessPaymentTransactions)
        .where(and(eq(businessPaymentTransactions.id, locked.id), eq(businessPaymentTransactions.accountId, account.id)))
        .limit(1).for("update");
      if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "충전 요청을 찾을 수 없습니다." });
      if (current.status === "succeeded") return;
      if (current.status !== "pending") throw new TRPCError({ code: "CONFLICT", message: "충전 요청의 상태가 변경되었습니다." });
      await tx.insert(businessWalletBalances).values({ accountId: account.id, storeId: current.storeId, availableBalance: 0, lockedBalance: 0 })
        .onDuplicateKeyUpdate({ set: { updatedAt: new Date() } });
      const [wallet] = await tx.select().from(businessWalletBalances)
        .where(eq(businessWalletBalances.storeId, current.storeId)).limit(1).for("update");
      if (!wallet || wallet.accountId !== account.id) throw new TRPCError({ code: "CONFLICT", message: "매장 충전금 계정 범위를 확인할 수 없습니다." });
      await tx.update(businessWalletBalances).set({
        availableBalance: sql`${businessWalletBalances.availableBalance} + ${current.amount}`,
        updatedAt: new Date(),
      }).where(and(eq(businessWalletBalances.accountId, account.id), eq(businessWalletBalances.storeId, current.storeId)));
      await tx.update(businessPaymentTransactions).set({
        status: "succeeded",
        confirmedAt: new Date(),
        providerTransactionId: typeof payment.transactionId === "string" ? payment.transactionId : null,
        updatedAt: new Date(),
      }).where(and(eq(businessPaymentTransactions.id, current.id), eq(businessPaymentTransactions.status, "pending")));
      await writeAuditEvent(tx as never, ctx.user.id, account.id, current.storeId, "payment.topup_confirmed", "payment_transaction", current.publicId, { amount: current.amount, reconciled: true });
    });
    return { status: "paid" as const };
  }),

  savePayoutAccount: protectedProcedure.input(savePayoutAccountSchema).mutation(async ({ ctx, input }) => {
    const { db, account } = await requireAccountManager(ctx.user.id, input.accountPublicId);
    let store: typeof stores.$inferSelect | undefined;
    if (input.storePublicId) {
      [store] = await db.select().from(stores).where(and(
        eq(stores.accountId, account.id), eq(stores.publicId, input.storePublicId), eq(stores.isActive, true),
      )).limit(1);
      if (!store) throw new TRPCError({ code: "NOT_FOUND", message: "선택한 매장을 찾을 수 없습니다." });
    } else {
      const activeStores = await db.select().from(stores)
        .where(and(eq(stores.accountId, account.id), eq(stores.isActive, true))).limit(2);
      if (activeStores.length !== 1) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "계좌를 안전하게 연결하려면 매장 선택 정보가 필요합니다." });
      }
      store = activeStores[0];
    }

    const accountNumberLastFour = input.accountNumber.slice(-4);
    let encryptedDetails: string | null;
    try {
      encryptedDetails = encryptField(JSON.stringify({
        bankName: input.bankName,
        accountNumber: input.accountNumber,
        accountHolderName: input.accountHolderName,
      }));
    } catch {
      throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "계좌 정보를 암호화할 수 없어 저장하지 않았습니다." });
    }
    if (!encryptedDetails) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "계좌 정보를 암호화할 수 없어 저장하지 않았습니다." });

    const methodPublicId = newPublicId();
    await db.transaction(async tx => {
      await tx.select({ id: stores.id }).from(stores).where(and(
        eq(stores.id, store!.id), eq(stores.accountId, account.id), eq(stores.isActive, true),
      )).limit(1).for("update");
      await tx.update(businessPaymentMethods).set({ status: "replaced", isDefault: false, updatedAt: new Date() }).where(and(
        eq(businessPaymentMethods.storeId, store!.id),
        eq(businessPaymentMethods.methodKind, "partner_payout"),
        inArray(businessPaymentMethods.status, ["pending", "active"]),
      ));
      await tx.insert(businessPaymentMethods).values({
        publicId: methodPublicId,
        accountId: account.id,
        storeId: store!.id,
        methodKind: "partner_payout",
        provider: "bank",
        status: "pending",
        isDefault: true,
        displayLabel: `${input.bankName} ···· ${accountNumberLastFour}`,
        lastFour: accountNumberLastFour,
        encryptedDetails,
        createdByUserId: ctx.user.id,
      });
      await writeAuditEvent(tx as never, ctx.user.id, account.id, store!.id, "payment.payout_account_saved", "payment_method", methodPublicId, { consentAccepted: true, verificationStatus: "unverified" });
    });

    return {
      bankName: input.bankName,
      accountNumberLastFour,
      accountHolderMasked: maskAccountHolderName(input.accountHolderName),
      verificationStatus: "unverified" as const,
    };
  }),
});
