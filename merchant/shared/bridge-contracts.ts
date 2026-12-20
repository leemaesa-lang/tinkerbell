export type StoreLifecycle = "active" | "paused";
export type CouponLifecycle = "draft" | "active" | "paused" | "ended" | "closed";
export type ReservationLifecycle = "pending" | "approved" | "visited" | "no_show" | "cancelled" | "declined";
export type EventLifecycle = "queued" | "processed" | "failed";
export type BridgeProtocol = "consumer-rest" | "consumer-trpc" | "business-trpc" | "business-rest";

export interface CentralStoreRecord {
  publicId: string;
  name: string;
  category: string;
  district: string;
  address: string;
  phone: string;
  operatingStatus: "open" | "closed";
  status: StoreLifecycle;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CouponMediaPayload {
  id: string;
  kind: "image" | "video";
  name: string;
  dataUrl: string;
  posterDataUrl?: string;
  durationSeconds?: number;
}

export interface ConsumerCouponMedia {
  id: string;
  kind: "image" | "video";
  name: string;
  url: string;
  posterUrl?: string;
  durationSeconds?: number;
}

export interface CentralCouponRecord {
  publicId: string;
  storePublicId: string;
  title: string;
  description: string;
  storeName?: string;
  storeRegionLabel?: string;
  specialCutoffTime?: string | null;
  specialValidityDays?: 1 | 2;
  couponType: "special" | "discount" | "trial" | "hq_free" | "meetup";
  discountMode: "rate" | "amount" | "service";
  discountValue: number;
  originalPrice: number;
  serviceGift: string;
  startsOn: Date;
  endsOn: Date;
  quantity: number;
  distributionMultiplier: 3 | 4 | 5;
  freeDistributionStatus: "not_required" | "pending" | "sent";
  freeDistributionSentAt: Date | null;
  issuedCount: number;
  remaining: number;
  targetRegions: string[];
  targetGender: "all" | "female" | "male";
  targetAges: string[];
  radiusKm: number;
  mediaAssetPublicIds: string[];
  status: CouponLifecycle;
  createdAt: Date;
  updatedAt: Date;
}

export interface CentralTrialCampaignRecord {
  publicId: string;
  storePublicId: string;
  couponPublicId: string | null;
  title: string;
  benefit: string;
  mission: string;
  recruitmentGoal: number;
  requiredGender: "all" | "female" | "male";
  requiredAgeBands: string[];
  targetRegionCodes: string[];
  reviewChannels: string[];
  status: "draft" | "open" | "paused" | "closed";
  applicationEndsOn: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CentralClaimRecord {
  publicId: string;
  couponPublicId: string;
  storePublicId: string;
  consumerUserId: string;
  status: "available" | "redeemed" | "expired" | "returned";
  idempotencyKey: string;
  claimedAt: Date;
  redeemedAt: Date | null;
}

export interface CentralReservationRecord {
  publicId: string;
  storePublicId: string;
  userCouponId: string;
  consumerUserId: string;
  customerName: string;
  phoneMasked: string;
  service: string;
  visitDate: Date;
  visitTime: string;
  endTime: string | null;
  people: number;
  memo: string;
  status: ReservationLifecycle;
  createdAt: Date;
  updatedAt: Date;
}

export interface CentralRedemptionRecord {
  publicId: string;
  storePublicId: string;
  couponPublicId: string;
  claimPublicId: string;
  couponTitle: string;
  benefitAmount: number;
  redeemedAt: Date;
  usageFeeStatus: "not_connected";
}

export interface CentralEventRecord {
  id: string;
  type: string;
  source: BridgeProtocol | "dashboard";
  entityType: "store" | "coupon" | "trial_campaign" | "claim" | "reservation" | "redemption" | "payment" | "partner_application" | "system";
  entityId: string;
  message: string;
  status: EventLifecycle;
  createdAt: Date;
  data: Record<string, unknown>;
}

export interface ConsumerFeedCoupon {
  id: string;
  store_id: string;
  store_name: string;
  merchant_name: string;
  store_metadata: Record<string, unknown>;
  title: string;
  description: string;
  terms: string;
  campaign_kind: "standard" | "experience";
  coupon_type: "special" | "discount" | "trial" | "hq_free" | "meetup";
  metadata: Record<string, unknown>;
  discount_type: "percent" | "fixed" | "free";
  discount_value: number;
  original_price: number | null;
  discounted_price: number | null;
  quantity: number;
  issued_count: number;
  remaining_quantity: number;
  starts_at: string;
  ends_at: string;
  usage_start_date?: string;
  usage_end_date?: string;
  region_label?: string;
  special_cutoff_time?: string;
  imageUrl?: string;
  mediaUrl?: string;
  videoUrl?: string;
  mediaType?: string;
  media_items?: ConsumerCouponMedia[];
  status: string;
  issuedAt: string;
}

export interface ConsumerTrialCampaign {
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
  phone: string;
  image_url?: string;
}

export interface ConsumerWalletCoupon {
  id: string;
  coupon_id: string;
  status: "issued" | "redeemed" | "expired" | "revoked";
  effective_status: string;
  snapshot: Record<string, unknown>;
  redemption_code: string;
  claimed_at: string;
  expires_at: string;
  redeemed_at: string | null;
}
