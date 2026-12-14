import { describe, expect, it } from "vitest";
import { splitSafeHttpsLinks } from "./safe-chat-links";

describe("splitSafeHttpsLinks", () => {
  it("keeps surrounding text and punctuation while isolating an HTTPS link", () => {
    expect(splitSafeHttpsLinks("리뷰를 올렸어요: https://blog.example.com/post/1."))
      .toEqual([
        { text: "리뷰를 올렸어요: " },
        { text: "https://blog.example.com/post/1", href: "https://blog.example.com/post/1" },
        { text: "." },
      ]);
  });

  it("does not turn unsafe, credential-bearing, or malformed links into anchors", () => {
    for (const text of [
      "javascript:alert(1)",
      "http://blog.example.com/post/1",
      "https://user:pass@blog.example.com/post/1",
      "https://",
    ]) {
      expect(splitSafeHttpsLinks(text)).toEqual([{ text }]);
    }
  });

  it("preserves a message that has no links", () => {
    expect(splitSafeHttpsLinks("방문 후 리뷰 링크를 이 대화로 보내 주세요."))
      .toEqual([{ text: "방문 후 리뷰 링크를 이 대화로 보내 주세요." }]);
  });
});
