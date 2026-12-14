import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const source = (relativePath: string) => readFileSync(resolve(process.cwd(), relativePath), "utf8");
const gate = source("client/src/components/PhoneOnboardingGate.tsx");
const profile = source("client/src/components/ConsumerProfileEditor.tsx");
const profileCss = source("client/src/components/consumer-onboarding.css");
const consumerApi = source("client/src/lib/consumer-api.ts");
const home = source("client/src/pages/Home.tsx");

describe("Consumer phone/profile entry flow", () => {
  it("opens the local demo preview directly at Home and preserves real/staging verification", () => {
    expect(gate).toContain('const previewOnly = isConsumerPreviewDemo() && !isStagingHost;');
    expect(gate).toContain('useState<"phone" | "profile" | "home">(() => previewOnly ? "home" : "phone")');
    expect(gate).toContain('if (previewOnly && previewStage === "home")');
    expect(gate).toContain('enabled: !previewOnly, retry: false, refetchOnWindowFocus: false');
    expect(gate).toContain("const previewOnly = isConsumerPreviewDemo() && !isStagingHost;");
    expect(gate).toContain('if (!snapshot?.authenticated) return <PhoneVerificationScreen initialError={returnError} />;');
    expect(gate).toContain('if (!snapshot.profileComplete)');
    expect(gate).toContain('<ConsumerProfileEditor mode="FIRST_RUN" previewOnly');
    expect(profile).not.toContain("onCancel?: () => void");
  });

  it("does not cover the Consumer demo Home with the member-benefit popup", () => {
    expect(home).toContain("if (previewDemo.active) {\n      setBenefitGuideOpen(false);\n      return;\n    }");
    expect(home).toContain('const snoozeUntil = Number(window.localStorage.getItem(BENEFIT_GUIDE_STORAGE_KEY) ?? "0");');
    expect(home).toContain("setBenefitGuideOpen(true);");
  });

  it("uses the cleaned signup labels and removes membership from profile setup", () => {
    expect(profile).toContain("추천인 코드 (선택)");
    expect(profile).toContain('placeholder="추천인 코드 입력 (선택)"');
    expect(profile).toContain('mode === "FIRST_RUN" ? "가입 완료"');
    expect(profile).not.toContain("화면 동작을 살펴볼 수 있습니다.");
    expect(profile).not.toContain("consumer-profile-membership-consent");
    expect(profile).not.toContain("MembershipCheckoutSheet");
    expect(profile).not.toContain("ConsumerPreviewMembershipCheckout");
    expect(profile).not.toContain("membershipConsent");
    expect(profileCss).not.toContain("consumer-profile-membership-consent");
    expect(profileCss).not.toContain("consumer-preview-checkout");
    expect(profileCss).toContain(".consumer-profile-card .consumer-onboarding-primary { margin-top: 10px; }");
  });

  it("removes the entire developer location Mock panel from Consumer settings and places signup errors above fields", () => {
    expect(home).not.toContain("PreviewLocationMockPanel");
    expect(home).not.toContain("위치 쿠폰 알림 Mock");
    expect(consumerApi).not.toContain("Port 3104");
    expect(profile).toContain("사용 중인 닉네임입니다");
    const errorPosition = profile.indexOf("consumer-profile-form-error");
    const fieldPosition = profile.indexOf("consumer-profile-avatar-row");
    expect(errorPosition).toBeGreaterThan(-1);
    expect(errorPosition).toBeLessThan(fieldPosition);
    expect(profileCss).toContain(".consumer-profile-form-error");
  });

  it("allows FIRST_RUN Preview signup without a location-terms box or consent gate", () => {
    expect(gate).not.toContain("기존 회원은 홈으로, 신규 회원은 프로필 설정으로 이어집니다.");
    expect(profile).not.toMatch(/locationTerms|consumer-location-terms|위치기반서비스 이용약관|terms_location|saved\.agreed_at/);
    expect(profile).not.toContain("2km");
    expect(profile).toContain("consumerApi.savePreviewConsumerProfile(normalizedNickname, normalizedReferralCode || undefined)");
    expect(profile).toContain("if (saved.profile.nickname !== normalizedNickname)");
    expect(profile.indexOf("await consumerApi.savePreviewConsumerProfile(normalizedNickname, normalizedReferralCode || undefined)")).toBeLessThan(profile.indexOf("onPreviewComplete?.({ profile })"));
    expect(consumerApi).toContain("referralCode: referralCode?.trim().toUpperCase() || undefined");
    expect(consumerApi).toContain("satisfies MockConsumerProfileSaveInput");
    expect(consumerApi).not.toContain("terms_location");
    expect(gate).toContain('begin.mutateAsync({ phoneNumberConsent: true })');
    expect(profile).not.toContain("navigator.geolocation");
    expect(profile).not.toContain("getCurrentPosition");
    expect(profile).not.toContain("regionCode");
  });

  it("requires a verified session and completed profile before rendering the production Home", () => {
    expect(gate).toContain('if (!snapshot?.authenticated) return <PhoneVerificationScreen initialError={returnError} />;');
    expect(gate).toContain('if (!snapshot.profileComplete) {');
    expect(gate).toContain('<ConsumerProfileEditor mode="FIRST_RUN" session={snapshot}');
    expect(gate).toContain("if (!profileCacheSynced) return <LoadingState");
    expect(home).not.toContain("accountAccess.requestAuthentication");
  });
});
