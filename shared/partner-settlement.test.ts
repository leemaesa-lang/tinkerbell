import { describe, expect, it } from "vitest";
import { buildPartnerPayoutCsv, calculatePartnerSettlement } from "./partner-settlement";

describe("partner settlement calculation", () => {
  it("sums Consumer and Merchant paid subscription sources at 2,000 KRW each", () => {
    expect(calculatePartnerSettlement({ consumerPaidSubscriptionCount: 2, merchantPaidSubscriptionCount: 1 })).toEqual({
      consumerPaidSubscriptionCount: 2,
      merchantPaidSubscriptionCount: 1,
      paidSubscriptionCount: 3,
      subscriptionRevenueKrw: 30_000,
      commissionRatePercent: 20,
      commissionKrw: 6_000,
      withholdingRatePercent: 3.3,
      withholdingKrw: 198,
      netPayoutKrw: 5_802,
    });
  });

  it("rounds the 3.3% withholding to whole KRW and never produces a negative net", () => {
    expect(calculatePartnerSettlement({ consumerPaidSubscriptionCount: 30, merchantPaidSubscriptionCount: 0 })).toMatchObject({
      commissionKrw: 60_000,
      withholdingKrw: 1_980,
      netPayoutKrw: 58_020,
    });
    expect(calculatePartnerSettlement({ consumerPaidSubscriptionCount: 0, merchantPaidSubscriptionCount: 0 }).netPayoutKrw).toBe(0);
  });

  it("rejects fractional or negative source counts", () => {
    expect(() => calculatePartnerSettlement({ consumerPaidSubscriptionCount: -1, merchantPaidSubscriptionCount: 0 })).toThrow();
    expect(() => calculatePartnerSettlement({ consumerPaidSubscriptionCount: 0.5, merchantPaidSubscriptionCount: 0 })).toThrow();
  });
});

describe("partner payout CSV", () => {
  it("quotes fields, protects spreadsheet formula cells, and uses UTF-8 BOM and CRLF", () => {
    const csv = buildPartnerPayoutCsv([{
      period: "2026-11",
      partnerName: "=IMPORTXML(\"https://example.com\")",
      referralCode: "TB-000000000001",
      bank: "은행, 본점",
      accountHolder: "홍\"길동",
      accountNumber: "123456789012",
      consumerPaidSubscriptionCount: 2,
      merchantPaidSubscriptionCount: 1,
      grossCommissionKrw: 6_000,
      withholdingKrw: 198,
      netPayoutKrw: 5_802,
    }]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("'=IMPORTXML");
    expect(csv).toContain('"은행, 본점"');
    expect(csv).toContain('"홍""길동"');
    expect(csv).toContain("\r\n");
  });
});
