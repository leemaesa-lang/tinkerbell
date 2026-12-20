import { getClientUserId } from "@/lib/session-identity";
import { resolveDangamApiBaseUrl } from "@/lib/dangam-coupons/shared/createDangamApi";
import type { ApiErrorBody, ClaimCouponRequest, ConsumerCouponDto, ConsumerTrialCampaignDto, CreateOrderRequest, CreateReservationRequest, OrderDto, ReservationDto, UseUserCouponRequest, UserCouponDto } from "@shared/integration-contract";

const USER_ID = getClientUserId();
const API_BASE_URL = resolveDangamApiBaseUrl(import.meta.env.VITE_DANGAM_API_URL);
export class ConsumerApiError extends Error { constructor(message: string, public code?: string) { super(message); } }
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}/v1${path}`, { ...init, headers: { "Content-Type": "application/json", "x-user-id": USER_ID, "x-user-tier": window.localStorage.getItem("dangam_user_tier") ?? "FREE",
...(init?.headers ?? {}) } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) { const error = payload as ApiErrorBody; throw new ConsumerApiError(error.error?.message ?? "요청을 처리하지 못했습니다.", error.error?.code); }
  return (payload as { data: T }).data;
}
export const consumerApi = {
  listCoupons: (params: { regionCodes?: string[]; category?: string; usageType?: string; memberOnly?: boolean } = {}) => { const query = new URLSearchParams(); if (params.regionCodes?.length) query.set("regionCodes", params.regionCodes.join(",")); if (params.category) query.set("category", params.category); if (params.usageType) query.set("usageType", params.usageType); if (params.memberOnly !== undefined) query.set("memberOnly", String(params.memberOnly)); return request<ConsumerCouponDto[]>(`/consumer/coupons?${query}`); },
  listCampaigns: (params: { regionCodes?: string[] } = {}) => { const query = new URLSearchParams(); if (params.regionCodes?.length) query.set("regionCodes", params.regionCodes.join(",")); return request<ConsumerTrialCampaignDto[]>(`/consumer/campaigns?${query}`); },
  claimCoupon: (couponId: string, body: ClaimCouponRequest) => request<UserCouponDto>(`/consumer/coupons/${couponId}/claim`, { method: "POST", headers: { "Idempotency-Key": `${couponId}:${Date.now()}:${Math.random().toString(36).slice(2)}` }, body: JSON.stringify(body) }),
  returnCoupon: (id: string) => request<UserCouponDto>(`/consumer/user-coupons/${id}/return`, { method: "POST" }),
  useCoupon: (id: string, body: UseUserCouponRequest) => request<UserCouponDto>(`/consumer/user-coupons/${id}/use`, { method: "POST", body: JSON.stringify(body) }),
  createOrder: (body: CreateOrderRequest) => request<OrderDto>("/consumer/orders", { method: "POST", body: JSON.stringify(body) }),
  createReservation: (body: CreateReservationRequest) => request<ReservationDto>("/consumer/reservations", { method: "POST", body: JSON.stringify(body) }),
  listMyCoupons: () => request<UserCouponDto[]>("/consumer/me/coupons"),
  listMyCampaigns: () => request<unknown[]>("/consumer/me/campaigns"),
};
