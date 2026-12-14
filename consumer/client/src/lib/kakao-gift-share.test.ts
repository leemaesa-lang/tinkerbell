import { describe, expect, it } from "vitest";
import {
  buildKakaoGiftFeedPayload,
  buildKakaoGiftUrl,
  getGiftCouponIdFromSearch,
  matchesGiftCoupon,
} from "./kakao-gift-share";

const coupon = {
  id: 42,
  bridgeCouponId: "merchant-coupon-public-id",
  store: "솥뚜껑파전",
  title: "파전 2,000원 할인",
  discount: "2,000원",
  image: "/media/pajeon.webp",
};

describe("Kakao coupon gift share", () => {
  it("builds a production link with a recipient coupon identifier", () => {
    const link = buildKakaoGiftUrl(coupon);
    const parsed = new URL(link);

    expect(parsed.origin).toBe("https://tkb.ai.kr");
    expect(parsed.pathname).toBe("/");
    expect(parsed.searchParams.get("gift_coupon_id")).toBe("merchant-coupon-public-id");
    expect(parsed.searchParams.get("gift")).toBe("1");
    expect(getGiftCouponIdFromSearch(parsed.search)).toBe("merchant-coupon-public-id");
  });

  it("matches either the public backend ID or the UI coupon ID", () => {
    expect(matchesGiftCoupon(coupon, "merchant-coupon-public-id")).toBe(true);
    expect(matchesGiftCoupon(coupon, "42")).toBe(true);
    expect(matchesGiftCoupon(coupon, "missing")).toBe(false);
  });

  it("creates the requested Kakao feed card with an absolute HTTPS image", () => {
    const giftUrl = buildKakaoGiftUrl(coupon);
    const payload = buildKakaoGiftFeedPayload(coupon, giftUrl, [coupon.image]);

    expect(payload.objectType).toBe("feed");
    expect(payload.content.title).toBe("[선물] 솥뚜껑파전 파전 2,000원 할인");
    expect(payload.content.description).toBe("동네 단골 매장의 특별 할인 쿠폰이 도착했습니다. 지금 홈 화면에 추가하고 사용해 보세요!");
    expect(payload.content.imageUrl).toBe("https://tkb.ai.kr/media/pajeon.webp");
    expect(payload.content.link).toEqual({ mobileWebUrl: giftUrl, webUrl: giftUrl });
    expect(payload.buttons).toEqual([{ title: "선물 쿠폰 받기", link: { mobileWebUrl: giftUrl, webUrl: giftUrl } }]);
  });

  it("uses the official app icon if a coupon has no usable HTTPS image", () => {
    const payload = buildKakaoGiftFeedPayload({ ...coupon, image: "http://insecure.example/image.jpg", mediaUrl: "data:image/png;base64,AA==" }, buildKakaoGiftUrl(coupon));

    expect(payload.content.imageUrl).toBe("https://tkb.ai.kr/icons/tinkerbell-consumer-512.png");
  });
});
