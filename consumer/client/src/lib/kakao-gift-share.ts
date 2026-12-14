const KAKAO_SDK_URL = "https://t1.kakaocdn.net/kakao_js_sdk/2.8.4/kakao.min.js";
const KAKAO_SDK_INTEGRITY = "sha384-BGX7Wb16GmRFagri4bLJV2DgipVZaU2AI812GZtHtHzzDQJnfHasDXN5houxv45w";
const KAKAO_JAVASCRIPT_KEY = "d4c8750dce386e9617952040772cfb7f";
const PUBLIC_CONSUMER_ORIGIN = "https://tkb.ai.kr";
const DEFAULT_GIFT_IMAGE = `${PUBLIC_CONSUMER_ORIGIN}/icons/tinkerbell-consumer-512.png`;

export const KAKAO_GIFT_DESCRIPTION = "동네 단골 매장의 특별 할인 쿠폰이 도착했습니다. 지금 홈 화면에 추가하고 사용해 보세요!";
export const KAKAO_GIFT_RECEIVE_PARAM = "gift_coupon_id";

export interface KakaoGiftCoupon {
  id: string | number;
  bridgeCouponId?: string | null;
  store: string;
  title: string;
  discount?: string | null;
  image?: string | null;
  images?: string[] | null;
  mediaUrl?: string | null;
  storeImageUrl?: string | null;
  foodImageUrl?: string | null;
  thumb?: string | null;
}

export interface KakaoGiftLink {
  mobileWebUrl: string;
  webUrl: string;
}

export interface KakaoGiftFeedPayload {
  objectType: "feed";
  content: {
    title: string;
    description: string;
    imageUrl: string;
    link: KakaoGiftLink;
  };
  buttons: Array<{
    title: "선물 쿠폰 받기";
    link: KakaoGiftLink;
  }>;
}

interface KakaoSdkLike {
  init: (javascriptKey: string) => void;
  isInitialized: () => boolean;
  Share?: {
    sendDefault: (payload: KakaoGiftFeedPayload) => void | Promise<void>;
  };
}

declare global {
  interface Window {
    Kakao?: KakaoSdkLike;
  }
}

let sdkLoadPromise: Promise<KakaoSdkLike> | null = null;

function loadKakaoSdk(): Promise<KakaoSdkLike> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.reject(new Error("Kakao SDK는 브라우저에서만 사용할 수 있습니다."));
  }
  if (window.Kakao) return Promise.resolve(window.Kakao);
  if (sdkLoadPromise) return sdkLoadPromise;

  sdkLoadPromise = new Promise<KakaoSdkLike>((resolve, reject) => {
    const script = document.createElement("script");
    script.id = "tinkerbell-kakao-js-sdk";
    script.src = KAKAO_SDK_URL;
    script.integrity = KAKAO_SDK_INTEGRITY;
    script.crossOrigin = "anonymous";
    script.async = true;
    script.onload = () => {
      if (window.Kakao) resolve(window.Kakao);
      else reject(new Error("카카오 JavaScript SDK가 로드되었지만 Kakao 객체가 없습니다."));
    };
    script.onerror = () => reject(new Error("카카오 JavaScript SDK를 불러오지 못했습니다."));
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    sdkLoadPromise = null;
    throw error;
  });

  return sdkLoadPromise;
}

export async function initializeKakaoGiftShareSdk(): Promise<boolean> {
  try {
    const kakao = await loadKakaoSdk();
    if (!kakao.isInitialized()) kakao.init(KAKAO_JAVASCRIPT_KEY);
    return kakao.isInitialized();
  } catch {
    return false;
  }
}

export function buildKakaoGiftUrl(coupon: Pick<KakaoGiftCoupon, "id" | "bridgeCouponId">, origin = PUBLIC_CONSUMER_ORIGIN): string {
  const couponId = String(coupon.bridgeCouponId ?? coupon.id).trim();
  if (!couponId) throw new Error("실제 쿠폰 식별 정보가 없어 선물 링크를 만들 수 없습니다.");

  const url = new URL("/", origin);
  url.searchParams.set(KAKAO_GIFT_RECEIVE_PARAM, couponId);
  url.searchParams.set("gift", "1");
  return url.toString();
}

export function getGiftCouponIdFromSearch(search: string): string | null {
  const couponId = new URLSearchParams(search).get(KAKAO_GIFT_RECEIVE_PARAM)?.trim();
  return couponId || null;
}

export function matchesGiftCoupon(coupon: Pick<KakaoGiftCoupon, "id" | "bridgeCouponId">, giftCouponId: string): boolean {
  return String(coupon.bridgeCouponId ?? coupon.id) === giftCouponId
    || String(coupon.id) === giftCouponId
    || String(coupon.bridgeCouponId ?? "") === giftCouponId;
}

function toAbsoluteHttpsUrl(value: string | null | undefined, origin: string): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim(), origin);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function buildKakaoGiftFeedPayload(
  coupon: KakaoGiftCoupon,
  giftUrl: string,
  imageCandidates: Array<string | null | undefined> = [],
  publicOrigin = PUBLIC_CONSUMER_ORIGIN,
): KakaoGiftFeedPayload {
  const link: KakaoGiftLink = { mobileWebUrl: giftUrl, webUrl: giftUrl };
  const candidates = [
    ...imageCandidates,
    coupon.image,
    ...(coupon.images ?? []),
    coupon.mediaUrl,
    coupon.storeImageUrl,
    coupon.foodImageUrl,
    coupon.thumb,
  ];
  const imageUrl = candidates
    .map((candidate) => toAbsoluteHttpsUrl(candidate, publicOrigin))
    .find((candidate): candidate is string => Boolean(candidate)) ?? DEFAULT_GIFT_IMAGE;
  const storeName = coupon.store.trim() || "팅커벨 제휴 매장";
  const couponTitle = coupon.title.trim() || "특별 할인 쿠폰";
  const discount = coupon.discount?.trim();
  const benefit = discount && !couponTitle.includes(discount) ? `${couponTitle} · ${discount}` : couponTitle;

  return {
    objectType: "feed",
    content: {
      title: `[선물] ${storeName} ${benefit}`,
      description: KAKAO_GIFT_DESCRIPTION,
      imageUrl,
      link,
    },
    buttons: [{ title: "선물 쿠폰 받기", link }],
  };
}

export function sendKakaoGiftFeed(payload: KakaoGiftFeedPayload): void | Promise<void> {
  const kakao = typeof window === "undefined" ? undefined : window.Kakao;
  if (!kakao?.isInitialized() || !kakao.Share?.sendDefault) {
    throw new Error("카카오톡 공유 SDK가 준비되지 않았습니다.");
  }
  return kakao.Share.sendDefault(payload);
}

export async function copyGiftLinkToClipboard(value: string): Promise<boolean> {
  if (typeof navigator === "undefined" || typeof document === "undefined") return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // WebViews and non-secure contexts may block Clipboard API access.
  }

  try {
    const input = document.createElement("textarea");
    input.value = value;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.opacity = "0";
    document.body.appendChild(input);
    input.select();
    const copied = document.execCommand("copy");
    input.remove();
    return copied;
  } catch {
    return false;
  }
}
