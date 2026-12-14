import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = readFileSync(new URL("./PhoneOnboardingGate.tsx", import.meta.url), "utf8");

describe("Consumer phone onboarding", () => {
  it("starts the development demo preview directly at Home", () => {
    expect(source).toContain('const previewOnly = isConsumerPreviewDemo() && !isStagingHost;');
    expect(source).toContain('useState<"phone" | "profile" | "home">(() => previewOnly ? "home" : "phone")');
    expect(source).toContain('if (previewOnly && previewStage === "home")');
  });

  it("requires normal provider verification on staging and fails closed without config", () => {
    expect(source).not.toContain("StagingPhoneModePicker");
    expect(source).not.toContain("enterStagingMode");
    expect(source).toContain("VITE_PORTONE_STORE_ID");
    expect(source).toContain("VITE_PORTONE_IDENTITY_CHANNEL_KEY");
    expect(source).toContain("if (!PORTONE_IDENTITY_CONFIGURED)");
    expect(source).toContain("PortOne·NHN KCP");
    expect(source).toContain("PortOne 및 NHN KCP");
    expect(source).toContain('if (!snapshot?.authenticated) return <PhoneVerificationScreen initialError={returnError} />;');
    expect(source).toContain('if (!snapshot.profileComplete)');
  });
});
