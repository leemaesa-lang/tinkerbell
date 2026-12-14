import { describe, expect, it } from "vitest";
import { containsBlockedTerm, isAllowedUserContent, normalizeModerationText } from "./content-policy";

describe("shared user-content policy", () => {
  it("detects baseline Korean and English prohibited terms", () => {
    expect(containsBlockedTerm("씨발" )).toBe(true);
    expect(containsBlockedTerm("f*U*C*K")).toBe(true);
  });

  it("normalizes whitespace, punctuation, compatibility and zero-width characters", () => {
    expect(containsBlockedTerm("씨 발")).toBe(true);
    expect(containsBlockedTerm("ＦＵＣＫ")).toBe(true);
    expect(containsBlockedTerm("f\u200Buck")).toBe(true);
    expect(normalizeModerationText("씨 발!")).toBe(normalizeModerationText("씨발"));
  });

  it("allows ordinary Korean text and rejects blocked user content", () => {
    expect(isAllowedUserContent("이번 주에 동네 산책 모임을 만들어요.")).toBe(true);
    expect(isAllowedUserContent("정상적인 제목과 안내 문구")).toBe(true);
    expect(isAllowedUserContent("욕설을 섞은 씨 발 표현")).toBe(false);
  });
});
