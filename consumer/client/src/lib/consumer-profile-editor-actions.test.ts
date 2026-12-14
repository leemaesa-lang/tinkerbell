import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const source = (relativePath: string) => readFileSync(resolve(process.cwd(), relativePath), "utf8");
const profile = source("client/src/components/ConsumerProfileEditor.tsx");
const profileCss = source("client/src/components/consumer-onboarding.css");

describe("Consumer profile edit actions", () => {
  it("keeps signup intact and places equal-width edit and save actions on one row", () => {
    expect(profile).toContain('mode === "EDIT" ? <div className="consumer-profile-actions">');
    expect(profile).toContain('className="consumer-profile-edit-button"');
    expect(profile).toContain(">수정하기</button>");
    expect(profile).toContain("consumer-profile-save-button");
    expect(profile).toContain('mode === "FIRST_RUN" ? "가입 완료"');
    expect(profileCss).toMatch(/\.consumer-profile-actions\{[^}]*display:flex[^}]*gap:10px/);
    expect(profileCss).toMatch(/\.consumer-profile-actions>button\{[^}]*flex:1 1 0/);
  });

  it("focuses nickname and enables the profile photo inputs after edit is selected", () => {
    expect(profile).toContain("setIsProfileEditing(true)");
    expect(profile).toContain("window.requestAnimationFrame(() => nicknameInputRef.current?.focus())");
    expect(profile).toContain("readOnly={!canEditProfile}");
    expect(profile).toContain("disabled={!canEditProfile}");
  });

  it("persists edit-mode Mock changes and shows a saved confirmation", () => {
    expect(profile).toContain("writeLocalProfile(localProfile)");
    expect(profile).toContain("onSaved?.(localProfile)");
    expect(profile).toContain('toast.success("프로필이 저장되었습니다.")');
  });
});
