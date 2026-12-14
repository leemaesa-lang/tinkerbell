import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const source = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
const css = readFileSync(resolve(process.cwd(), "client/src/index.css"), "utf8");
const form = source.slice(source.indexOf("function PartnerApplicationSheet"), source.indexOf("function SettlementAccountChangeSheet"));
const compactStyles = css.slice(css.lastIndexOf("/* Compact Consumer partner application: one-screen form with the bottom tab bar visible. */"));

describe("Consumer partner application modal", () => {
  it("starts every consent choice unchecked and never auto-selects a subscription", () => {
    expect(form).toContain("const [agreed, setAgreed] = useState(false)");
    expect(form).toContain("const [isPartnerApplication, setIsPartnerApplication] = useState(false)");
    expect(form).toContain("const [isRecurringSubscription, setIsRecurringSubscription] = useState(false)");
    expect(form).not.toContain("setIsPartnerApplication(true)");
    expect(form).not.toContain("setIsRecurringSubscription(true)");
    expect(form).toContain("[필수] 파트너 정산 규약 및 해약 시 수당 자동 해지 규정에 동의합니다.");
    expect(form).toContain("[선택] 영업 파트너 신청");
    expect(form).toContain("[선택] 정기 구독 월 10,000원 신청");
  });

  it("removes region and bankbook entry while preserving the existing submit flow", () => {
    expect(form).not.toContain("희망 지역 (선택)");
    expect(form).not.toContain("setPreferredRegion");
    expect(form).not.toContain("통장 사본 첨부 (이미지/PDF)");
    expect(form).not.toContain("bankbookFileUrl");
    expect(form).not.toContain("trpc.media.upload");
    expect(form).toContain('preferredRegion: ""');
    expect(form).toContain("onRequestSubscription(data)");
    expect(form).toContain("onComplete(data)");
  });

  it("uses the requested compact rows, keeps the CTA visible and leaves the bottom tab bar above the sheet", () => {
    expect(form).toContain('className="partner-application-person-row"');
    expect(form).toContain('placeholder="010-1234-5678"');
    expect(form).toContain('onClick={submit}>신청하기</button>');
    expect(compactStyles).toContain("grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important");
    expect(compactStyles).toContain("grid-template-columns: minmax(0, 35fr) minmax(0, 65fr) !important");
    expect(compactStyles).toContain("overflow-y: hidden !important");
    expect(compactStyles).toContain("min-height: 48px !important");
    expect(compactStyles).toContain("height: 48px !important");
    expect(compactStyles).toContain("font-size: 16px !important");
    expect(compactStyles).toContain("border-radius: 10px !important");
    expect(compactStyles).toContain("z-index: 130 !important");
    expect(compactStyles).toContain("position: absolute !important;");
    expect(compactStyles).toContain("height: 100% !important;");
    expect(compactStyles).toContain("max-height: calc(100% - 82px - env(safe-area-inset-bottom, 0px)) !important;");
  });
});
