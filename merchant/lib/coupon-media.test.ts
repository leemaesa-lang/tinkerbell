import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("server coupon media", () => {
  const home = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
  const bridge = readFileSync(resolve(process.cwd(), "client/src/lib/dangam-coupons/consumer/sharedConsumerBridge.ts"), "utf8");

  it("prefers server image and media URLs over hardcoded fallback art", () => {
    expect(bridge).toContain("source.foodImageUrl");
    expect(bridge).toContain("source.imageUrl");
    expect(home).toContain("dto.imageUrl ?? dto.mediaUrl");
    expect(home).toContain("coupon.image ?? coupon.mediaUrl ?? couponMediaImageFor");
  });

  it("passes video metadata into the media viewer and renders native playback", () => {
    expect(bridge).toContain("source.videoUrl");
    expect(bridge).toContain('mediaType = pick(source.mediaType');
    expect(home).toContain("videoUrl: coupon.videoUrl");
    expect(home).toContain("mediaItems: coupon.mediaItems");
    expect(home).toContain("const gallery = item.mediaItems?.length ? item.mediaItems : [fallbackMedia]");
    expect(home).toContain("controls autoPlay playsInline");
    expect(home).toContain('const isVideo = current.kind === "video"');
  });
});
