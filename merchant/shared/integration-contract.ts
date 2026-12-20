export const CouponStatus = {
  ACTIVE: "ACTIVE",
  PAUSED: "PAUSED",
  SOLD_OUT: "SOLD_OUT",
  EXPIRED: "EXPIRED",
} as const;
export type CouponStatus = (typeof CouponStatus)[keyof typeof CouponStatus];

export const UsageType = {
  VISIT: "VISIT",
  PICKUP: "PICKUP",
  RESERVATION: "RESERVATION",
} as const;
export type UsageType = (typeof UsageType)[keyof typeof UsageType];

export const UserCouponStatus = {
  ACTIVE: "ACTIVE",
  USED: "USED",
  EXPIRED: "EXPIRED",
  RETURNED: "RETURNED",
} as const;
export type UserCouponStatus = (typeof UserCouponStatus)[keyof typeof UserCouponStatus];

export const OrderStatus = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  REJECTED: "REJECTED",
  COMPLETED: "COMPLETED",
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export const ReservationStatus = OrderStatus;
export type ReservationStatus = OrderStatus;

export type BusinessHoursDto = {
  open: string;
  close: string;
  breakStart?: string;
  breakEnd?: string;
  lastOrder?: string;
};

export type ConsumerCouponMediaDto = {
  id: string;
  kind: "image" | "video";
  name: string;
  url: string;
  posterUrl?: string;
  durationSeconds?: number;
};

export type ConsumerCouponDto = {
  couponId: string;
  merchantId: string;
  merchantName: string;
  branchName: string;
  address: string;
  storeAddress?: string;
  storeRegionCode?: string;
  storeRegionLabel?: string;
  phone: string;
  businessHours: BusinessHoursDto;
  closedDay: string;
  title: string;
  description?: string;
  originalPrice: number;
  discountPrice: number;
  discountRate: number;
  couponType?: "special" | "discount" | "trial" | "hq_free" | "meetup";
  usageType: UsageType;
  targetRadiusKm: number;
  latitude?: number;
  longitude?: number;
  targetRegionCodes: string[];
  remainingQuantity: number;
  status: CouponStatus;
  publishedAt?: string;
  usageStartDate?: string;
  usageEndDate?: string;
  specialCutoffTime?: string;
  imageUrl?: string;
  mediaUrl?: string;
  videoUrl?: string;
  mediaType?: string;
  mediaItems?: ConsumerCouponMediaDto[];
};

export type UserCouponDto = {
  id: string;
  couponId: string;
  userId: string;
  status: UserCouponStatus;
  visitDate?: string;
  pickupTime?: string;
  partySize?: number;
  coupon: ConsumerCouponDto;
  createdAt: string;
};

export type CampaignApplicationDto = {
  id: string;
  campaignId: string;
  merchantName: string;
  status: "PENDING" | "SELECTED" | "REJECTED" | "COMPLETED";
  visitDate?: string;
  visitTime?: string;
  channels: string[];
  promise?: string;
  createdAt: string;
};

export type ConsumerTrialCampaignDto = {
  id: string;
  store_id: string;
  store_name: string;
  title: string;
  benefit: string;
  mission: string;
  recruitment_goal: number;
  applicants_count: number;
  required_gender: "all" | "female" | "male";
  required_age_bands: string[];
  target_region_codes: string[];
  review_channels: string[];
  status: "open";
  application_ends_on: string | null;
  address: string;
  store_region_code?: string;
  phone: string;
  image_url?: string;
};

export type OrderDto = {
  id: string;
  userCouponId: string;
  usageType: UsageType;
  status: OrderStatus;
  requestedAt: string;
};

export type ReservationDto = OrderDto & {
  visitDate: string;
  visitTime: string;
  partySize: number;
};

export type ApiErrorCode =
  | "UNAUTHENTICATED"
  | "AUTH_REQUIRED"
  | "NOT_FOUND"
  | "SOLD_OUT"
  | "MEMBER_ONLY"
  | "MONTHLY_CLAIM_LIMIT"
  | "INVALID_PIN"
  | "INVALID_STATUS"
  | "VALIDATION_ERROR"
  | "INTERNAL_ERROR";

export type ApiErrorBody = {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
};

export type ClaimCouponRequest = {
  visitDate?: string;
  pickupTime?: string;
  partySize?: number;
  referralCode?: string;
};

export type UseUserCouponRequest = {
  pin?: string;
  qrToken?: string;
  verificationMethod?: "MERCHANT_PIN" | "QR";
  usageType: UsageType;
};

export type CreateOrderRequest = {
  userCouponId: string;
  usageType: UsageType;
};

export type CreateReservationRequest = {
  userCouponId: string;
  usageType: typeof UsageType.RESERVATION;
  visitDate: string;
  visitTime: string;
  partySize: number;
};
