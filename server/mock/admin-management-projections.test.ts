import { afterEach, describe, expect, it } from "vitest";
import { centralStore, DEMO_STORE_ID, DEMO_USER_ID } from "./central-store";
import { operationsRouter } from "./bridge-router";
import type { TrpcContext } from "../_core/context";

const makeAdminCaller = () => operationsRouter.createCaller({
  req: { get: (name: string) => name.toLowerCase() === "sec-fetch-site" ? "same-origin" : undefined } as unknown as TrpcContext["req"],
  res: {} as TrpcContext["res"],
  user: { openId: "trial-boundary-admin", role: "admin" } as TrpcContext["user"],
});

afterEach(() => centralStore.resetDemoData());

describe("Admin Preview management projections", () => {
  it("keeps member and store phones out of default Admin DTOs", () => {
    centralStore.resetDemoData();

    const members = centralStore.listPreviewConsumerMembers();
    expect(members[0]).toMatchObject({ memberLabel: "미리보기 회원 001", genderLabel: "여성", ageBandLabel: "30–39세", regionLabel: "역삼1동" });
    expect(members.some(member => member.genderLabel === "남성")).toBe(true);
    expect(JSON.stringify(members)).not.toContain("010-0000-1001");
    expect(JSON.stringify(members)).not.toContain(DEMO_USER_ID);

    const stores = centralStore.listAdminBusinessStoreViews();
    const demoStore = stores.find((store) => store.storePublicId === DEMO_STORE_ID);
    expect(demoStore).toMatchObject({
      businessAccountLabel: "사업자 계정 001",
      contactStatus: "super_admin_only",
      maskedPhone: "02-***-0100",
      storeSubcategoryLabel: "카페",
      representativeName: null,
      ownerGenderLabel: "미연동",
      ownerAgeBandLabel: "미연동",
      ownerRegionLabel: "미연동",
    });
    expect(demoStore).not.toHaveProperty("phone");
    expect(demoStore).not.toHaveProperty("merchantAccountPublicId");
    expect(JSON.stringify(demoStore)).not.toContain("02-555-0100");

    const protectedPreviewContacts = centralStore.listPreviewAdminPhoneRecords();
    expect(protectedPreviewContacts).toContainEqual(expect.objectContaining({ ownerApp: "consumer", entityKey: "미리보기 회원 001", phone: "010-0000-1001" }));
    expect(protectedPreviewContacts).toContainEqual(expect.objectContaining({ ownerApp: "merchant", entityKey: DEMO_STORE_ID, phone: "02-555-0100" }));
  });

  it("projects synthetic representative names only from explicit Admin Preview fixtures", () => {
    centralStore.resetDemoData();
    const asOf = new Date("2026-10-26T12:00:00.000Z");
    centralStore.seedAdminDashboardValidationData(asOf);

    const stores = centralStore.listAdminBusinessStoreViews(asOf);
    expect(stores.find((store) => store.storePublicId === "seed-store-01")?.representativeName).toBe("검수용 대표자 01");
    expect(stores.find((store) => store.storePublicId === "seed-store-02")?.representativeName).toBe("검수용 대표자 02");
    expect(stores.find((store) => store.storePublicId === DEMO_STORE_ID)?.representativeName).toBeNull();
    expect(JSON.stringify(stores)).not.toContain("홍길동");
  });

  it("keeps Trial applicants, campaigns, chat events and coupon changes outside Admin", async () => {
    centralStore.resetDemoData();
    const { coupon: trialCoupon } = centralStore.createCoupon({
      storePublicId: DEMO_STORE_ID,
      idempotencyKey: "admin-trial-coupon-guard-0001",
      title: "비공개 체험단 운영 자료",
      description: "사업자와 소비자만 관리하는 테스트 모집입니다.",
      couponType: "trial",
      discountMode: "service",
      serviceGift: "체험 서비스",
      startsOn: "2026-11-01",
      endsOn: "2026-12-01",
      quantity: 2,
      targetMode: "region",
      targetScope: "dong",
      targetAreaLevel: null,
      targetDistrictCode: null,
      targetDongCodes: ["1168064000"],
      targetRegions: ["1168064000"],
      trialBenefit: "체험 혜택",
      trialMission: "방문 후 리뷰 작성",
      trialRecruitmentGoal: 2,
      trialRequiredGender: "all",
      trialRequiredAgeBands: ["all"],
      trialReviewChannels: ["Instagram"],
    });
    const campaign = centralStore.createTrialCampaign({
      storePublicId: DEMO_STORE_ID,
      idempotencyKey: "admin-trial-campaign-guard-0001",
      title: "비공개 체험단 운영 자료",
      recruitmentGoal: 2,
      requiredGender: "all",
      requiredAgeBands: ["all"],
      targetRegionCodes: ["1168064000"],
      reviewChannels: ["Instagram"],
    });
    centralStore.setTrialCampaignStatus(campaign.publicId, "open");
    const application = centralStore.createTrialApplication({
      campaignPublicId: campaign.publicId,
      consumerUserId: DEMO_USER_ID,
      nickname: "민감한 닉네임 예시",
      channels: ["Instagram"],
      preferredDate: "2026-11-10",
      preferredTime: "14:00",
      motivation: "민감할 수 있는 자유 입력 문구",
    });

    const admin = makeAdminCaller();
    const adminCoupons = await admin.coupons();
    const adminEvents = await admin.events({ limit: 500 });
    const controlTower = await admin.controlTower();
    expect(adminCoupons.some(row => row.publicId === trialCoupon.publicId)).toBe(false);
    expect(JSON.stringify(adminEvents)).not.toContain("trial_application.created");
    expect(JSON.stringify(adminEvents)).not.toContain(application.publicId);
    expect(JSON.stringify(adminEvents)).not.toContain("비공개 체험단 운영 자료");
    expect(JSON.stringify(controlTower)).not.toContain("비공개 체험단 운영 자료");
    const trialApplicationEvent = (centralStore as unknown as { events: Array<{ id: string; entityType: string; data: Record<string, unknown> }> }).events
      .find(event => event.entityType === "trial_campaign" && event.data.applicationPublicId === application.publicId);
    expect(trialApplicationEvent).toBeTruthy();
    await expect(admin.acknowledgeEvent({ eventId: trialApplicationEvent!.id })).rejects.toThrow("이벤트를 찾을 수 없습니다.");
    expect((await admin.overview()).stats.coupons).toBe(centralStore.listCoupons().filter(row => row.couponType !== "trial").length);

    const audience = {
      regionCodes: ["1168064000"],
      ageBands: ["18_29", "30_39", "40_49", "50_plus"] as Array<"18_29" | "30_39" | "40_49" | "50_plus">,
      includeMinors: false,
      verifiedIdentityOnly: true,
      membership: "all" as const,
    };
    const attempts = [
      () => admin.setCouponStatus({ couponPublicId: trialCoupon.publicId, status: "paused" }),
      () => admin.setCouponAdultOnly({ couponPublicId: trialCoupon.publicId, isAdultOnly: true }),
      () => admin.setCouponIssueQuantityLimit({ couponPublicId: trialCoupon.publicId, issueQuantityLimit: 1 }),
      () => admin.approveCouponForDistribution({ couponPublicId: trialCoupon.publicId, audience }),
      () => admin.rejectCouponDistribution({ couponPublicId: trialCoupon.publicId, reason: "관리자 검토 금지" }),
      () => admin.sendCouponNotifications({ couponPublicId: trialCoupon.publicId }),
      () => admin.setCouponHomePromotion({ couponPublicId: trialCoupon.publicId, allowed: true }),
      () => admin.markFreeDistributionSent({ couponPublicId: trialCoupon.publicId }),
      () => admin.approveAdultOnlyCoupon({ couponPublicId: trialCoupon.publicId }),
      () => admin.rejectAdultOnlyCoupon({ couponPublicId: trialCoupon.publicId, reason: "관리자 검토 금지" }),
      () => admin.issueStudentPartnerReward({ studentPartnerPublicId: "unknown-partner", milestone: "invite_3", couponPublicId: trialCoupon.publicId }),
    ];
    for (const attempt of attempts) await expect(attempt()).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("keeps consumer and merchant referral partners in separate Admin scopes", () => {
    centralStore.resetDemoData();
    centralStore.seedAdminDashboardValidationData(new Date("2026-10-26T12:00:00.000Z"));

    const partners = centralStore.listPartnerManagementRecords();
    expect(partners.find((row) => row.partnerPublicId === "P-1001")?.ownerApp).toBe("consumer");
    expect(partners.find((row) => row.partnerPublicId === "P-1002")?.ownerApp).toBe("merchant");
    const consumerPartner = partners.find((row) => row.partnerPublicId === "P-1001");
    expect(consumerPartner?.contactPhoneMasked).toBe("010-****-1001");
    expect(consumerPartner).not.toHaveProperty("phone");
  });
});
