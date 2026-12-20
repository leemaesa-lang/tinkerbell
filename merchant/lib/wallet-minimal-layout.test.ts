import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("minimal coupon wallet layout", () => {
  const source = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
  const css = readFileSync(resolve(process.cwd(), "client/src/index.css"), "utf8");

  it("removes wallet title bloat and uses compact Korean filter labels", () => {
    expect(source).not.toContain("MY COUPON WALLET");
    expect(source).toContain('className="wallet-tabs wallet-minimal-tabs"');
    expect(source).toContain('const tabs: typeof status[] = ["사용 가능", "찜 매장", "체험단 내역", "사용 완료/만료"]');
    expect(source).toContain('"사용 완료"');
    expect(source).toContain('"체험단"');
    expect(source).toContain('<Check size={15} /> 사용 내역');
    expect(source).toContain('if (initialStatusRequest > 0 && historyRequest === 0) setStatus("사용 완료/만료")');
    expect(source).not.toContain('"대기·확정"');
    expect(source).not.toContain('aria-hidden="true">👑 </span>');
    expect(source).toContain('actionLabel = "매장 확인"');
    expect(source).not.toContain('actionLabel="사장님 확인"');
    expect(source).not.toContain('actionLabel="사용 확인"');
    expect(source).not.toContain('<b className={`wallet-status-badge ${statusClass}`}>{status}</b>');
    expect(css).toContain(".app-frame .wallet-status-badge");
    expect(css).toContain("display: none !important");
  });

  it("keeps wallet filters in one horizontal, non-wrapping row", () => {
    expect(css).toContain(".app-frame .wallet-minimal-tabs{display:flex!important");
    expect(css).toContain("justify-content:flex-start!important");
    expect(css).toContain("overflow:hidden!important");
    expect(css).toContain("font-size:13px!important");
    expect(css).toContain("background:#111827!important");
    expect(css).toContain(".app-frame .wallet-minimal-tabs button.active b");
    expect(css).toContain("background: #ffffff !important");
    expect(css).toContain("color: #111827 !important");
    expect(css).toContain(".app-frame .wallet-status-badge{padding:2px 10px!important");
    expect(css).toContain("background:#f3f4f6!important;color:#4b5563!important");
    expect(css).toContain(".app-frame .wallet-status-badge.pending");
    expect(css).toContain("background: transparent !important");
    expect(css).toContain(".app-frame .wallet-detail-action{min-height:36px!important");
  });

  it("shows only the coupon expiry date in available coupon metadata", () => {
    expect(source).toContain("function couponExpiryLabel(coupon: Coupon)");
    expect(source).toContain("const reservationLabel = reserved ?");
    expect(source).toContain('const subtitle = status === \"보유\" ? couponExpiryLabel(locationCoupon)');
    expect(source).not.toContain("방문 전 전화확인");
    expect(source).not.toContain("coupon-first-come-copy");
  });
  it("shows downloaded coupons as available and moves them to completed history after use", () => {
    expect(source).toContain('const couponStorageUserId = getClientUserId();');
    expect(source).toContain('const [issuedCoupons, setIssuedCoupons] = useState<IssuedCouponRecord[]>(() => readCouponRecords(couponIssuedStorageKey));');
    expect(source).toContain('const [returnedCoupons, setReturnedCoupons] = useState<IssuedCouponRecord[]>(() => readCouponRecords(couponReturnedStorageKey));');
    expect(source).toContain('availableIssuedRecords.map((record, index) => <IssuedCouponBox');
    expect(source).toContain('setReturnedCoupons((current) => [{ ...record, status: "USED", usedAt }, ...current])');
    expect(source).toContain('setIssuedCoupons((current) => current.filter((item) => item.userCouponId !== record.userCouponId))');
  });
});


describe("recent coupon ordering", () => {
  const source = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
  it("sorts available coupons by latest issued time first", () => {
    expect(source).toContain("issuedAt?: number");
    expect(source).toContain("issuedAt: Date.now()");
    expect(source).toContain("const availableIssuedRecords = [...issuedCoupons, ...sharedWalletRecords]");
    expect(source).toContain("right.record.issuedAt ?? 0");
    expect(source).toContain("availableIssuedRecords.map");
  });
});


describe("coupon wallet scroll position", () => {
  const source = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
  it("resets the app main scroll when entering the coupon wallet", () => {
    expect(source).toContain('const resetCouponWalletScroll = () =>');
    expect(source).toContain('if (main) main.scrollTop = 0');
    expect(source).toContain('const openCoupons = () => { resetCouponWalletScroll(); setNav("coupons")');
    expect(source).toContain('if (nav === "coupons") resetCouponWalletScroll()');
  });
});
