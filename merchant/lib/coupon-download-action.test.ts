import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("coupon download action", () => {
  it("keeps experience history as the destination when opening the coupon wallet", () => {
    expect(source).toContain('if (initialStatusRequest > 0 && historyRequest === 0) setStatus("사용 완료/만료")');
    expect(source).toContain('const openCampaignHistory = () => { setNav("coupons"); setHistoryRequest((current) => current + 1); }');
  });
  const source = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
  const css = readFileSync(resolve(process.cwd(), "client/src/index.css"), "utf8");
  it("downloads immediately and changes the label when already issued", () => {
    expect(source).toContain("const downloadCoupon = (coupon: Coupon, onSuccess?: () => void) => claimCoupon");
    expect(source).toContain('"쿠폰받기"');
    expect(source).toContain('"✔ 보유중"');
    expect(source).toContain('onIssue={() => handleCouponDownload(liveCoupon)}');
    expect(source).toContain('const openMembershipGate = () => { setHeaderToast(""); setMembershipOpen(true); }');
    expect(source).toContain('if (couponRequiresMembership(coupon, userTier === "PREMIUM", isMinor))');
    expect(source).toContain('openMembershipGate(); return;');
    expect(source).toContain('const openCouponRedemption = (coupon: Coupon) =>');
    expect(source).toContain('onRedeem={() => openCouponRedemption(selected)}');
    expect(source).toContain('정회원 가입이 필요해요');
    expect(source).toContain('이 쿠폰은 정회원 전용 혜택입니다.');
    expect(source).toContain('const handleCouponDownload = (coupon: Coupon) =>');
    expect(source).toContain('const handleCouponDownload = (coupon: Coupon) => issueCoupon(coupon);');
    expect(source).toContain('onSuccess?.(claimed.id);');
    expect(source).toContain('source={selectedSource}');
    expect(source).toContain('openWalletReservation(record)');
    expect(source).toContain('const submitDashboardReservation = trpc.integration.submitReservation.useMutation()');
    expect(source).toContain('coupon-detail-download');
    expect(source).toContain('isOwned: true');
    expect(source).toContain('item.isOwned ? null');
    expect(source).toContain('onClick={onClose} aria-label="미디어 뷰어 닫기"');
    expect(source).toContain('const closeCouponMediaViewer = () => { setMediaViewer(null); setSelected(null); if (selectedSource === "wallet") setNav("coupons"); }');
    expect(source).toContain('setSelected(null); setSelectedSource("wallet"); setMediaViewer(couponMediaViewerItem(coupon, { actionLabel: "쿠폰 상세 보기", isOwned: true');
    expect(source).toContain('error.code === "MEMBER_ONLY"');
    expect(source).toContain('setVisitCoupon(null); openMembershipGate(); return;');
    expect(source).toContain('onIssue={() => handleCouponDownload(liveCoupon)}');
    expect(source).toContain('const isVipOnlyCoupon = (coupon: Coupon) =>');
    expect(source).toContain('discountAmountFor(coupon) >= 10000');
    expect(source).toContain('coupon.price >= 10000');
    expect(source).toContain('const memberOnly = isVipOnlyCoupon(coupon);');
    expect(source).toContain('createPortal(<CouponMembershipGateSheet');
    expect(source).toContain('쿠폰 마감일:');

    expect(css).toContain('.app-frame .coupon-gate-overlay{z-index:60}');
  });
  it("hides claimed coupons from the home feed while keeping them in the wallet", () => {
    expect(source).toContain("const claimedCouponIds = new Set(issuedCoupons.map((record) => record.coupon.id));");
    expect(source).toContain("list = list.filter((coupon) => !claimedCouponIds.has(coupon.id) || recentlyClaimedCouponIds.includes(coupon.id));");
    expect(source).toContain(", issuedCoupons, recentlyClaimedCouponIds]);");
    expect(source).toContain('"쿠폰이 쿠폰함에 보관되었습니다!"');
    expect(source).toContain("<CouponWallet issuedCoupons={issuedCoupons}");
  });
  it("keys the outer feed row so React can reconcile each coupon item", () => {
    expect(source).toContain('return <div key={coupon.id} className={`coupon-feed-item');
    expect(source).not.toContain('return <div className={`coupon-feed-item ${recentlyClaimedCouponIds.includes(coupon.id) ? "is-claiming" : ""}`}><CouponCard key={coupon.id}');
  });
  it("uses one calm neutral compact action", () => {
    expect(css).toContain(".app-frame .coupon-card .coupon-download-action{display:inline-flex");
    expect(css).toContain("background:#f3f4f6!important");
    expect(css).toContain("color:#1f2937!important");
    expect(css).toContain("border:1px solid #e5e7eb!important");
    expect(css).toContain("@media (max-width:600px)");
    expect(css).toContain("visibility:visible!important");
  });
  it("keeps the store detail page informational without duplicate wallet actions", () => {
    const detailStart = source.indexOf("function DetailSheet");
    const detailEnd = source.indexOf("function CouponAlreadyUsedSheet", detailStart);
    const detail = source.slice(detailStart, detailEnd);
    expect(detail).not.toContain("coupon-detail-wallet-actions");
    expect(detail).not.toContain("> 방문 예약</button>");
    expect(detail).not.toContain("> 매장 확인</button>");
    expect(detail).toContain("coupon-detail-download");
  });
});

describe("membership gate registration navigation", () => {
  const source = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
  it("closes the gate and opens the settings membership page", () => {
    expect(source).toContain('setMembershipOpen(false); setNav("my"); setMembershipRouteRequest(true);');
    expect(source).toContain('openMembershipOnMount={membershipRouteRequest}');
    expect(source).toContain('setPage("membership"); setSettingsOpen(true);');
    expect(source).toContain('정회원 가입하기');
  });
});

describe("membership subscription activation", () => {
  const source = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
  it("activates premium membership only after payment registration", () => {
    expect(source).toContain('setSubscriptionPaymentOpen(true)');
    expect(source).toContain('setUserTier("PREMIUM");');
    expect(source).toContain('window.localStorage.setItem("dangam_user_tier", "PREMIUM");');
    expect(source).toContain('amount: 10000');
    expect(source).toContain('method,');
  });
});

describe("membership agreement copy", () => {
  const source = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
  it("requires only agreement to the membership terms", () => {
    expect(source).toContain("[필수]</b> 멤버십 유의사항에 동의합니다.");
    expect(source).not.toContain("[필수]</b> 매월 자동결제 및 멤버십 유의사항에 동의합니다.");
  });
});

describe("membership payment gate", () => {
  const source = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
  it("opens payment management before activating membership", () => {
    expect(source).toContain('onStartMembership={() => setSubscriptionPaymentOpen(true)}');
    expect(source).toContain('method === "CARD" || method === "AUTO_DEBIT"');
    expect(source).toContain('카드 결제가 완료되어 정회원이 활성화되었습니다.');
    expect(source).toContain('무통장 입금 확인 신청이 접수되었습니다.');
  });
});
