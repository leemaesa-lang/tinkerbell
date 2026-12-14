import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const home = readFileSync(new URL("../Home.tsx", import.meta.url), "utf8");
const app = readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
const rightPreview = readFileSync(new URL("../../../../client/src/pages/PreviewWorkspacePage.tsx", import.meta.url), "utf8");
const accounts = readFileSync(new URL("../../../server/business/accounts.ts", import.meta.url), "utf8");
const coupons = readFileSync(new URL("../../../server/business/coupons.ts", import.meta.url), "utf8");
const security = readFileSync(new URL("../../../server/business/security.ts", import.meta.url), "utf8");
const schema = readFileSync(new URL("../../../drizzle/schema.ts", import.meta.url), "utf8");
const registrationMigration = readFileSync(new URL("../../../../deploy/mariadb/migrations/0009_business_registration_hash.sql", import.meta.url), "utf8");

describe("Merchant live workspace contract", () => {
  it("uses account-scoped queries and only auto-enters staging on the Biz host", () => {
    expect(home).toContain("const auth = useAuth();");
    expect(home).toContain("auth.isAuthenticated");
    expect(home).toContain('window.location.hostname.endsWith(".sg2.manus.computer")');
    expect(home).toContain("enabled: auth.isAuthenticated && !demoMode");
    expect(home).toContain("trpc.business.accounts.list.useQuery");
    expect(home).toContain("trpc.business.accounts.stores.list.useQuery({ accountPublicId: effectiveLiveAccountId ?? undefined }");
    expect(home).toContain("if (!liveAccount && !isPreviewOnly) return null;");
    expect(home).toContain(".live-header .live-brand-mark{border-radius:50%;overflow:hidden}");
    expect(home).not.toContain("첫 사업자 계정을 등록해 주세요");
    expect(home).not.toContain("createFirstLiveAccount");
    expect(home).not.toContain("솥뚜껑파전");
    expect(app).toContain('export { default } from "./Home"');
  });

  it("keeps the business registration identifier unique and protected server-side", () => {
    expect(home).not.toContain("accountCreateMutation.mutateAsync({");
    expect(home).not.toContain("trpc.business.accounts.create.useMutation()");
    expect(accounts).toContain("hashBusinessRegistrationNumber(input.businessRegistrationNumber)");
    expect(accounts).toContain("businessRegistrationHash");
    expect(accounts).toContain("이미 등록된 사업자등록번호입니다");
    expect(accounts).toContain("중복 여부를 확인할 수 없어 안전한 처리를 중단했습니다.");
    expect(security).toContain("hashBusinessRegistrationNumber");
    expect(schema).toContain("uniqueIndex(\"business_accounts_registration_hash_uq\")");
    expect(registrationMigration).toContain("business_accounts_registration_hash_uq");
  });

  it("separates PIN setup from customer coupon approval input", () => {
    expect(home).toContain("livePinDraft");
    expect(home).toContain("livePinConfirmDraft");
    expect(home).toContain("liveRedemptionPinDraft");
    expect(home).toContain("pin: liveRedemptionPinDraft");
    expect(home).toContain("couponRedeemMutation.mutateAsync({");
    expect(home).toContain("setLiveRedemptionPinDraft(\"\")");
  });

  it("allows writers to read PIN status while keeping PIN setup manager-only", () => {
    const pinQueryStart = home.indexOf("const livePinStatusQuery =");
    const pinQuery = home.slice(pinQueryStart, home.indexOf(";", pinQueryStart));
    const pinSetStart = coupons.indexOf("setPin: protectedProcedure");
    const pinStatusStart = coupons.indexOf("pinStatus: protectedProcedure");
    const pinHistoryStart = coupons.indexOf("redemptionHistory:", pinStatusStart);
    const pinSetProcedure = coupons.slice(pinSetStart, pinStatusStart);
    const pinStatusProcedure = coupons.slice(pinStatusStart, pinHistoryStart);

    expect(pinQuery).toContain("liveStore?.canWriteStore");
    expect(pinSetProcedure).toContain('requireStoreAccess(ctx.user.id, input.storePublicId, "manage")');
    expect(pinStatusProcedure).toContain('requireStoreAccess(ctx.user.id, input.storePublicId, "write")');
    expect(pinStatusProcedure).toContain("return { isSet: Boolean(pin) }");
    expect(pinStatusProcedure).not.toContain("updatedAt");
  });
});

describe("Business right-side preview settings", () => {
  it("renders both settings links in the demo route used by the preview workspace", () => {
    expect(rightPreview).toContain('label: "사업자 웹", source: "merchant/client · :3002"');
    expect(rightPreview).toContain('`${origin}/?demo=1`');
    expect(home).toContain('renderSettingRow(MessageCircle, "고객센터 / 1:1 문의·불만 접수"');
    expect(home).toContain('renderSettingRow(Coins, "정기 구독 및 영업 파트너 안내"');
    expect(home).toContain('"문의와 불편 사항을 접수하고 답변을 확인해요.", () => switchTab("help")');
    expect(home).toContain('setAccountSubpage("partnership"); window.scrollTo({ top: 0, behavior: "smooth" });');
    expect(home).toContain('if (accountSubpage === "partnership") return renderPartnershipDetails();');
    expect(home).toContain("현재 결제·파트너 정산 연동이 완료되지 않아 실제 가입, 과금, 수당 산정 및 지급은 처리되지 않습니다.");
  });
});
