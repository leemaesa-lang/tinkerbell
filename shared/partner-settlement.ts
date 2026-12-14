export const PARTNER_SUBSCRIPTION_FEE_KRW = 10_000 as const;
export const PARTNER_COMMISSION_RATE_PERCENT = 20 as const;
export const PARTNER_COMMISSION_PER_SUBSCRIPTION_KRW = 2_000 as const;
export const PARTNER_WITHHOLDING_RATE_BASIS_POINTS = 330 as const;
export const PARTNER_WITHHOLDING_RATE_PERCENT = 3.3 as const;

type SettlementCounts = {
  consumerPaidSubscriptionCount: number;
  merchantPaidSubscriptionCount: number;
};

export type PartnerSettlementAmounts = SettlementCounts & {
  paidSubscriptionCount: number;
  subscriptionRevenueKrw: number;
  commissionRatePercent: typeof PARTNER_COMMISSION_RATE_PERCENT;
  commissionKrw: number;
  withholdingRatePercent: typeof PARTNER_WITHHOLDING_RATE_PERCENT;
  withholdingKrw: number;
  netPayoutKrw: number;
};

export type PartnerPayoutCsvRow = {
  period: string;
  partnerName: string;
  referralCode: string;
  bank: string;
  accountHolder: string;
  accountNumber: string;
  consumerPaidSubscriptionCount: number;
  merchantPaidSubscriptionCount: number;
  grossCommissionKrw: number;
  withholdingKrw: number;
  netPayoutKrw: number;
};

function validateCount(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error("구독 결제 건수는 0 이상의 안전한 정수여야 합니다.");
  }
}

export function calculatePartnerSettlement(counts: SettlementCounts): PartnerSettlementAmounts {
  validateCount(counts.consumerPaidSubscriptionCount);
  validateCount(counts.merchantPaidSubscriptionCount);
  const paidSubscriptionCount = counts.consumerPaidSubscriptionCount + counts.merchantPaidSubscriptionCount;
  if (!Number.isSafeInteger(paidSubscriptionCount)) throw new Error("정산 건수가 허용 범위를 넘었습니다.");
  const subscriptionRevenueKrw = paidSubscriptionCount * PARTNER_SUBSCRIPTION_FEE_KRW;
  const commissionKrw = paidSubscriptionCount * PARTNER_COMMISSION_PER_SUBSCRIPTION_KRW;
  const withholdingKrw = Math.round((commissionKrw * PARTNER_WITHHOLDING_RATE_BASIS_POINTS) / 10_000);
  return {
    consumerPaidSubscriptionCount: counts.consumerPaidSubscriptionCount,
    merchantPaidSubscriptionCount: counts.merchantPaidSubscriptionCount,
    paidSubscriptionCount,
    subscriptionRevenueKrw,
    commissionRatePercent: PARTNER_COMMISSION_RATE_PERCENT,
    commissionKrw,
    withholdingRatePercent: PARTNER_WITHHOLDING_RATE_PERCENT,
    withholdingKrw,
    netPayoutKrw: commissionKrw - withholdingKrw,
  };
}

function csvCell(value: string | number): string {
  let text = String(value);
  if (typeof value === "string" && /^[\s\u0000-\u001f]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function buildPartnerPayoutCsv(rows: PartnerPayoutCsvRow[]): string {
  const headers = [
    "대상월", "파트너명", "추천코드", "은행", "예금주", "계좌번호",
    "소비자 구독건수", "사업자 구독건수", "총수당(원)", "3.3% 공제(원)", "실지급액(원)",
  ];
  const lines = [headers, ...rows.map(row => [
    row.period,
    row.partnerName,
    row.referralCode,
    row.bank,
    row.accountHolder,
    row.accountNumber,
    row.consumerPaidSubscriptionCount,
    row.merchantPaidSubscriptionCount,
    row.grossCommissionKrw,
    row.withholdingKrw,
    row.netPayoutKrw,
  ])];
  return `\uFEFF${lines.map(line => line.map(csvCell).join(",")).join("\r\n")}\r\n`;
}
