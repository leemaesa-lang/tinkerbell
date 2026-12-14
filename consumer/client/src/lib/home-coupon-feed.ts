export interface HomeCouponFeedInput<T> {
  preferRemoteCoupons?: boolean;
  centralPreviewConfigured: boolean;
  centralCoupons: T[];
  previewDemoActive: boolean;
  previewCoupons: T[];
  remoteCoupons: T[];
}

export function selectHomeCouponFeed<T>(input: HomeCouponFeedInput<T>): T[] {
  if (input.preferRemoteCoupons) return input.remoteCoupons;
  if (input.centralPreviewConfigured) return input.centralCoupons;
  if (input.previewDemoActive) return input.previewCoupons;
  return input.centralCoupons.length > 0 ? input.centralCoupons : input.remoteCoupons;
}

export function isConsumerHomeAdultContentVisible(input: {
  serverVerifiedAdult: boolean;
  isStagingHost: boolean;
  stagingMode: "consumer_adult" | "consumer_minor" | null;
}): boolean {
  return input.serverVerifiedAdult || (input.isStagingHost && input.stagingMode === "consumer_adult");
}

export function homeCouponFeedEmptyState(input: {
  centralPreviewConfigured: boolean;
  error: string | null;
  sortTab: string;
  isLoading?: boolean;
}): { title: string; description: string } {
  if (input.isLoading) {
    return {
      title: "기존 쿠폰을 불러오는 중입니다.",
      description: "잠시만 기다려 주세요.",
    };
  }

  if (input.error) {
    return input.centralPreviewConfigured
      ? {
          title: "중앙 Preview 쿠폰 피드를 불러오지 못했습니다.",
          description: "연동 상태를 확인한 뒤 다시 시도해 주세요.",
        }
      : {
          title: "쿠폰을 불러오지 못했습니다.",
          description: "연결 상태를 확인한 뒤 다시 시도해 주세요.",
        };
  }

  if (input.sortTab === "마감") {
    return {
      title: "마감 5일 이내 쿠폰이 없습니다.",
      description: "발행 중이며 5일 안에 종료되는 쿠폰만 표시합니다.",
    };
  }

  return {
    title: "아직 등록된 쿠폰이 없습니다",
    description: "다른 지역이나 업종을 둘러보세요.",
  };
}
