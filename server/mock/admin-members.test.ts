import { afterEach, describe, expect, it, vi } from "vitest";
import { CentralMockStore, centralStore } from "./central-store";
import { operationsRouter } from "./bridge-router";
import type { TrpcContext } from "../_core/context";
import type { CentralAdminBusinessMemberView, CentralAdminConsumerMemberView } from "../../shared/bridge-contracts";
import { OTHER_STORE_CATEGORY, STORE_CATEGORY_OPTIONS } from "../../shared/store-category";
import { getAdminDistricts, getAdminProvinces, getAdminRegions } from "../../packages/region-picker/src/regions";
import { filterBusinessMembers, filterConsumerMembers, getMemberDistricts, getMemberNeighborhoods, getMemberProvinces } from "../../client/src/pages/users-page-model";
import { sortNewestFirst } from "../../client/src/lib/sort-newest-first";

const makeCaller = (openId: string) => operationsRouter.createCaller({
  req: {
    get: (name: string) => name.toLowerCase() === "sec-fetch-site" ? "same-origin" : undefined,
  } as unknown as TrpcContext["req"],
  res: { setHeader: () => undefined } as unknown as TrpcContext["res"],
  user: { openId, role: "admin" } as TrpcContext["user"],
});

const makeDevelopmentPreviewCaller = (setHeader: (name: string, value: string) => void = () => undefined) => operationsRouter.createCaller({
  req: {
    get: (name: string) => name.toLowerCase() === "sec-fetch-site" ? "same-origin" : undefined,
  } as unknown as TrpcContext["req"],
  res: { setHeader } as unknown as TrpcContext["res"],
  user: null,
});

afterEach(() => vi.unstubAllEnvs());

describe("Admin member management Mock", () => {
  it("returns synthetic members with masked contacts and privacy-safe business details", () => {
    const store = new CentralMockStore();
    const view = store.listAdminMemberManagement();
    expect(view.mockOnly).toBe(true);
    expect(view.consumerMembers.length).toBeGreaterThanOrEqual(6);
    expect(view.businessMembers.length).toBeGreaterThanOrEqual(3);
    expect(view.consumerMembers.map(member => member.ageBand)).toEqual(expect.arrayContaining(["teen", "20s", "30s", "40s", "50_plus"]));
    expect(view.consumerMembers.some(member => member.gender === "female" && member.ageBand === "20s" && member.membershipTier === "member")).toBe(true);
    expect(view.consumerMembers.some(member => member.gender === "male" && member.ageBand === "30s" && member.membershipTier === "member")).toBe(true);
    expect(view.businessMembers.map(member => member.subscriptionStatus)).toEqual(expect.arrayContaining(["active", "not_subscribed"]));
    expect(view.businessMembers.every(member => STORE_CATEGORY_OPTIONS.includes(member.industryCategory as typeof STORE_CATEGORY_OPTIONS[number]) || member.industryCategory === OTHER_STORE_CATEGORY)).toBe(true);
    expect(view.businessMembers.some(member => member.representativeGender === null && member.representativeAgeBand === null)).toBe(true);
    expect(view.consumerMembers.every(member => /^010-\*{4}-\d{4}$/.test(member.phoneMasked ?? ""))).toBe(true);
    expect(view.businessMembers.every(member => /^010-\*{4}-\d{4}$/.test(member.phoneMasked ?? ""))).toBe(true);
    expect(JSON.stringify(view)).not.toContain("010-0000-");
    expect(JSON.stringify(view)).not.toMatch(/\b(?:birthDate|dateOfBirth|residentRegistrationNumber|nationalId)\b/i);
  });

  it("reveals one exact synthetic record only through the allowlisted Admin route", async () => {
    vi.stubEnv("TINKERBELL_SUPER_ADMIN_OPEN_IDS", "member-admin-allowed");
    const allowed = makeCaller("member-admin-allowed");
    const record = await allowed.revealAdminMemberPhone({ memberId: "mock-consumer-002" });
    expect(record).toMatchObject({ ownerApp: "consumer", entityKey: "mock-consumer-002", phone: "010-0000-3102" });

    const denied = makeCaller("member-admin-denied");
    await expect(denied.revealAdminMemberPhone({ memberId: "mock-consumer-002" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(allowed.revealAdminMemberPhone({ memberId: "not-a-member" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("reveals only requested consumer/business member contacts through the allowlisted batch route", async () => {
    vi.stubEnv("TINKERBELL_SUPER_ADMIN_OPEN_IDS", "member-admin-allowed");
    const allowed = makeCaller("member-admin-allowed");
    const records = await allowed.revealAdminMemberPhones({ memberIds: ["mock-consumer-002", "mock-business-001"] });
    expect(records).toHaveLength(2);
    expect(records.map(record => `${record.ownerApp}:${record.entityKey}`)).toEqual([
      "consumer:mock-consumer-002",
      "merchant:mock-business-001",
    ]);
    expect(records.map(record => record.phone)).toEqual(["010-0000-3102", "010-0000-9101"]);

    const denied = makeCaller("member-admin-denied");
    await expect(denied.revealAdminMemberPhones({ memberIds: ["mock-consumer-002"] })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("reveals only requested adult or student partner contacts through the allowlisted batch route", async () => {
    vi.stubEnv("TINKERBELL_SUPER_ADMIN_OPEN_IDS", "member-admin-allowed");
    centralStore.seedAdminDashboardValidationData();
    const allowed = makeCaller("member-admin-allowed");
    const adult = (await allowed.partnerManagement()).find(row => row.phoneRevealAvailable && (row.ownerApp === "consumer" || row.ownerApp === "merchant"));
    const student = (await allowed.studentPartnerRewards()).find(row => row.phoneRevealAvailable);
    expect(adult).toBeTruthy();
    expect(student).toBeTruthy();
    if (!adult || !student || (adult.ownerApp !== "consumer" && adult.ownerApp !== "merchant")) throw new Error("Preview phone fixtures are unavailable.");

    const records = await allowed.revealPartnerPhoneRecords({ items: [
      { kind: "adult", ownerApp: adult.ownerApp, entityKey: adult.publicId },
      { kind: "student", entityKey: student.studentPartnerPublicId },
    ] });
    expect(records).toHaveLength(2);
    expect(records.map(record => `${record.ownerApp}:${record.entityKey}`)).toContain(`${adult.ownerApp}:${adult.publicId}`);
    expect(records.map(record => `${record.ownerApp}:${record.entityKey}`)).toContain(`consumer:${student.studentPartnerPublicId}`);

    const onlyStudent = await allowed.revealPartnerPhoneRecords({ items: [{ kind: "student", entityKey: student.studentPartnerPublicId }] });
    expect(onlyStudent).toHaveLength(1);
    expect(onlyStudent[0]?.entityKey).toBe(student.studentPartnerPublicId);

    const denied = makeCaller("member-admin-denied");
    await expect(denied.revealPartnerPhoneRecords({ items: [{ kind: "student", entityKey: student.studentPartnerPublicId }] })).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("allows same-origin development Preview to reveal synthetic list phones without identity verification", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("TINKERBELL_SUPER_ADMIN_OPEN_IDS", "");
    centralStore.resetDemoData();
    centralStore.seedAdminDashboardValidationData();
    try {
      const preview = makeDevelopmentPreviewCaller();
      expect(await preview.adminPhoneAccess()).toEqual({ canReveal: true });
      const members = await preview.revealAdminMemberPhones({ memberIds: ["mock-consumer-002"] });
      expect(members).toHaveLength(1);
      expect(members[0]).toMatchObject({ ownerApp: "consumer", entityKey: "mock-consumer-002" });

      const adult = (await preview.partnerManagement()).find(row => row.phoneRevealAvailable && (row.ownerApp === "consumer" || row.ownerApp === "merchant"));
      const student = (await preview.studentPartnerRewards()).find(row => row.phoneRevealAvailable);
      expect(adult).toBeTruthy();
      expect(student).toBeTruthy();
      if (!adult || !student || (adult.ownerApp !== "consumer" && adult.ownerApp !== "merchant")) throw new Error("Preview phone fixtures are unavailable.");
      const partnerRecords = await preview.revealPartnerPhoneRecords({ items: [
        { kind: "adult", ownerApp: adult.ownerApp, entityKey: adult.publicId },
        { kind: "student", entityKey: student.studentPartnerPublicId },
      ] });
      expect(partnerRecords).toHaveLength(2);
      expect(partnerRecords.every(record => record.phone.startsWith("010-0000-"))).toBe(true);
    } finally {
      centralStore.resetDemoData();
    }
  });

  it("keeps payout account data one-off and no-store, and CSV export does not mark settlement paid", async () => {
    vi.stubEnv("NODE_ENV", "development");
    centralStore.resetDemoData();
    const asOf = new Date();
    centralStore.seedAdminDashboardValidationData(asOf);
    try {
      const setHeader = vi.fn();
      const preview = makeDevelopmentPreviewCaller(setHeader);
      const rows = await preview.partnerManagement();
      const pending = rows.find(row => row.partnerPublicId === "P-1001" && row.status === "payout_pending");
      expect(pending).toBeTruthy();
      if (!pending?.partnerPublicId) throw new Error("Preview 지급 대기 파트너를 찾을 수 없습니다.");

      const account = await preview.partnerPayoutAccount({ partnerPublicId: pending.partnerPublicId, period: pending.period });
      expect(account).toMatchObject({ bank: expect.any(String), accountHolder: expect.any(String) });
      expect(account.accountNumber).toMatch(/^\d{8,20}$/);
      expect(JSON.stringify(rows)).not.toContain(account.accountNumber);

      const batch = await preview.exportPartnerPayoutBatch({ partnerPublicIds: [pending.partnerPublicId], period: pending.period });
      expect(batch.rows).toHaveLength(1);
      expect(batch.rows[0]).toMatchObject({ accountNumber: account.accountNumber, period: pending.period, netPayoutKrw: pending.netPayoutKrw });
      expect(JSON.stringify(centralStore.listEvents(200))).not.toContain(account.accountNumber);
      expect(centralStore.listPartnerManagementRecords(asOf).find(row => row.partnerPublicId === pending.partnerPublicId)).toMatchObject({ status: "payout_pending" });
      expect(setHeader).toHaveBeenCalledWith("Cache-Control", "private, no-store");
      expect(setHeader).toHaveBeenCalledTimes(3);
    } finally {
      centralStore.resetDemoData();
    }
  });

  it("keeps synthetic Member/Partner contact routes closed in production even for an allowlisted admin", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TINKERBELL_SUPER_ADMIN_OPEN_IDS", "member-admin-approved");
    const admin = makeCaller("member-admin-approved");
    await expect(admin.adminMembers()).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(admin.partnerManagement()).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(admin.partnerPayoutAccount({ partnerPublicId: "P-1001", period: "2026-11" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(admin.exportPartnerPayoutBatch({ partnerPublicIds: ["P-1001"], period: "2026-11" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(admin.revealAdminMemberPhones({ memberIds: ["mock-consumer-002"] })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(admin.revealPartnerPhoneRecords({ items: [{ kind: "student", entityKey: "preview-student-001" }] })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("changes only a known consumer's volatile account status and restores seed status on reset", () => {
    const store = new CentralMockStore();
    expect(store.setAdminMemberAccountStatus("mock-consumer-001", "restricted")).toMatchObject({ accountStatus: "restricted" });
    expect(store.listAdminMemberManagement().consumerMembers.find(member => member.memberId === "mock-consumer-001")?.accountStatus).toBe("restricted");
    expect(() => store.setAdminMemberAccountStatus("mock-business-001", "restricted")).toThrow("합성 소비자 회원을 찾을 수 없습니다.");
    store.resetDemoData();
    expect(store.listAdminMemberManagement().consumerMembers.find(member => member.memberId === "mock-consumer-001")?.accountStatus).toBe("active");
  });

  it("fails closed in production without returning synthetic member data", () => {
    vi.stubEnv("NODE_ENV", "production");
    const store = new CentralMockStore();
    expect(() => store.listAdminMemberManagement()).toThrow("운영 환경에서는 합성 회원 목록을 사용할 수 없습니다.");
    expect(() => store.getAdminMemberPhoneRecord("mock-consumer-002")).toThrow("운영 환경에서는 합성 회원 목록을 사용할 수 없습니다.");
    expect(() => store.getAdminMemberPhoneRecords(["mock-consumer-002"])).toThrow("운영 환경에서는 합성 회원 목록을 사용할 수 없습니다.");
    expect(() => store.getPartnerApplicationPhoneRecord("consumer", "preview-partner-001")).toThrow("운영 환경에서는 합성 회원 목록을 사용할 수 없습니다.");
    expect(() => store.getStudentPartnerPhoneRecord("preview-student-001")).toThrow("운영 환경에서는 합성 회원 목록을 사용할 수 없습니다.");
  });
});

const filterConsumers: CentralAdminConsumerMemberView[] = [
  { memberId: "c1", nickname: "가명 1", joinedAt: "2026-01-01", membershipTier: "general", nextBillingAt: null, gender: "male", ageBand: "teen", phoneMasked: "010-****-1001", phoneRevealEntityKey: "c1", province: "서울특별시", district: "강남구", neighborhood: "역삼1동", heldCouponCount: 1, redeemedCouponCount: 0, accountStatus: "active" },
  { memberId: "c2", nickname: "가명 2", joinedAt: "2025-01-01", membershipTier: "member", nextBillingAt: "2026-11-01", gender: "female", ageBand: "20s", phoneMasked: "010-****-1002", phoneRevealEntityKey: "c2", province: "서울특별시", district: "강남구", neighborhood: "삼성동", heldCouponCount: 3, redeemedCouponCount: 8, accountStatus: "active" },
  { memberId: "c3", nickname: "가명 3", joinedAt: "2024-01-01", membershipTier: "member", nextBillingAt: "2026-11-01", gender: "male", ageBand: "30s", phoneMasked: "010-****-1003", phoneRevealEntityKey: "c3", province: "부산광역시", district: "해운대구", neighborhood: "우동", heldCouponCount: 2, redeemedCouponCount: 5, accountStatus: "restricted" },
];
const filterBusinesses: CentralAdminBusinessMemberView[] = [
  { memberId: "b1", joinedAt: "2024-01-01", representativeName: "가명 대표 1", storeName: "샘플 A", industryCategory: "카페·디저트", representativeGender: "female", representativeAgeBand: "30s", businessRegistrationNumber: "000-00-00001", subscriptionStatus: "active", phoneMasked: "010-****-2001", phoneRevealEntityKey: "b1", province: "서울특별시", district: "강남구", neighborhood: "역삼1동", partnerCode: "TB-ADULT-001" },
  { memberId: "b2", joinedAt: "2025-01-01", representativeName: "가명 대표 2", storeName: "샘플 B", industryCategory: "식당·맛집", representativeGender: "male", representativeAgeBand: "40s", businessRegistrationNumber: "000-00-00002", subscriptionStatus: "not_subscribed", phoneMasked: "010-****-2002", phoneRevealEntityKey: "b2", province: "경기도", district: "성남시 분당구", neighborhood: "서현동", partnerCode: null },
  { memberId: "b3", joinedAt: "2026-01-01", representativeName: "가명 대표 3", storeName: "샘플 C", industryCategory: "뷰티·미용", representativeGender: null, representativeAgeBand: null, businessRegistrationNumber: "000-00-00003", subscriptionStatus: "active", phoneMasked: "010-****-2003", phoneRevealEntityKey: "b3", province: "부산광역시", district: "해운대구", neighborhood: "우동", partnerCode: null },
];

describe("Admin member filters", () => {
  it("builds complete nationwide cascading province, district and dong/eup/myeon options from the shared source", () => {
    const provinces = getMemberProvinces();
    expect(provinces).toEqual(getAdminProvinces());
    const jeju = provinces.find(province => province.startsWith("제주"));
    expect(jeju).toBeTruthy();
    expect(provinces).toContain("제주특별자치도");
    expect(getMemberDistricts(jeju!)).toEqual(getAdminDistricts(jeju!));
    const jejuRegion = getAdminRegions(jeju!)[0]!;
    const neighborhoods = getMemberNeighborhoods(jeju!, jejuRegion.district);
    expect(neighborhoods).toEqual([...new Set(getAdminRegions(jeju!, jejuRegion.district).map(region => region.dong))]);
    expect(neighborhoods).toContain(jejuRegion.dong);
    expect(getMemberDistricts("제주특별자치도")).not.toHaveLength(0);
    expect(filterBusinessMembers(filterBusinesses, {
      province: jeju!, district: jejuRegion.district, neighborhood: jejuRegion.dong, industryCategory: "all",
      representativeGender: "all", representativeAgeBand: "all", subscriptionStatus: "all",
    })).toEqual([]);
  });

  it("keeps consumer region, gender, age and membership filters", () => {
    expect(filterConsumerMembers(filterConsumers, {
      province: "서울특별시", district: "강남구", neighborhood: "삼성동",
      gender: "female", ageBand: "20s", membershipTier: "member",
    }).map(member => member.memberId)).toEqual(["c2"]);
    expect(filterConsumerMembers(filterConsumers, {
      province: "", district: "", neighborhood: "", gender: "all", ageBand: "teen", membershipTier: "general",
    }).map(member => member.memberId)).toEqual(["c1"]);
  });

  it("filters businesses by region, category, representative-member demographics, and subscription", () => {
    expect(filterBusinessMembers(filterBusinesses, {
      province: "경기도", district: "성남시 분당구", neighborhood: "서현동", industryCategory: "식당·맛집",
      representativeGender: "male", representativeAgeBand: "40s", subscriptionStatus: "not_subscribed",
    }).map(member => member.memberId)).toEqual(["b2"]);
    expect(filterBusinessMembers(filterBusinesses, {
      province: "", district: "", neighborhood: "", industryCategory: "뷰티·미용",
      representativeGender: "all", representativeAgeBand: "all", subscriptionStatus: "all",
    }).map(member => member.memberId)).toEqual(["b3"]);
    expect(filterBusinessMembers(filterBusinesses, {
      province: "", district: "", neighborhood: "", industryCategory: "all",
      representativeGender: "female", representativeAgeBand: "30s", subscriptionStatus: "active",
    }).map(member => member.memberId)).toEqual(["b1"]);
    expect(filterBusinessMembers(filterBusinesses, {
      province: "", district: "", neighborhood: "", industryCategory: "all",
      representativeGender: "all", representativeAgeBand: "all", subscriptionStatus: "active",
    }).map(member => member.memberId)).toEqual(["b3", "b1"]);
  });

  it("shows Members and Partner lists newest-first using join/application dates", () => {
    const allConsumers = { province: "", district: "", neighborhood: "", gender: "all" as const, ageBand: "all" as const, membershipTier: "all" as const };
    const allBusinesses = { province: "", district: "", neighborhood: "", industryCategory: "all" as const, representativeGender: "all" as const, representativeAgeBand: "all" as const, subscriptionStatus: "all" as const };
    expect(filterConsumerMembers([...filterConsumers].reverse(), allConsumers).map(member => member.memberId)).toEqual(["c1", "c2", "c3"]);
    expect(filterBusinessMembers([...filterBusinesses].reverse(), allBusinesses).map(member => member.memberId)).toEqual(["b3", "b2", "b1"]);

    const applications = [
      { id: "older", createdAt: "2025-09-10T08:00:00+09:00" },
      { id: "newer", createdAt: "2026-06-10T08:00:00+09:00" },
    ];
    const students = [
      { id: "older", joinedAt: "2024-09-10T08:00:00+09:00" },
      { id: "newer", joinedAt: "2026-05-10T08:00:00+09:00" },
      { id: "unknown", joinedAt: "invalid" },
    ];
    expect(sortNewestFirst(applications, row => row.createdAt).map(row => row.id)).toEqual(["newer", "older"]);
    expect(sortNewestFirst(students, row => row.joinedAt).map(row => row.id)).toEqual(["newer", "older", "unknown"]);
    expect(students[0]?.id).toBe("older");
  });
});
