import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, LockKeyhole, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import type { CentralAdminConsumerMemberView, CentralAdminMemberAccountStatus, CentralAdminMemberAgeBand } from "../../../shared/bridge-contracts";
import { OTHER_STORE_CATEGORY, STORE_CATEGORY_OPTIONS } from "../../../shared/store-category";
import { PageHeading, Panel, formatDate, formatCount } from "@/components/dashboard/Primitives";
import { PhoneVisibilityToggle } from "@/components/dashboard/PhoneVisibilityToggle";
import { trpc } from "@/lib/trpc";
import {
  filterBusinessMembers,
  filterConsumerMembers,
  getMemberDistricts,
  getMemberNeighborhoods,
  getMemberProvinces,
  type BusinessMemberFilters,
  type ConsumerMemberFilters,
} from "./users-page-model";

type MemberTab = "consumer" | "business";
type FilterOption = { value: string; label: string };

const EMPTY_CONSUMER_FILTERS: ConsumerMemberFilters = {
  province: "", district: "", neighborhood: "", gender: "all", ageBand: "all", membershipTier: "all",
};
const EMPTY_BUSINESS_FILTERS: BusinessMemberFilters = {
  province: "", district: "", neighborhood: "", industryCategory: "all",
  representativeGender: "all", representativeAgeBand: "all", subscriptionStatus: "all",
};
const AGE_LABELS: Record<CentralAdminMemberAgeBand, string> = {
  teen: "10대(미성년자)", "20s": "20대", "30s": "30대", "40s": "40대", "50_plus": "50대 이상",
};
const AGE_OPTIONS: FilterOption[] = [
  { value: "all", label: "전체 연령대" },
  { value: "teen", label: "10대(학생)" },
  { value: "20s", label: "20대" },
  { value: "30s", label: "30대" },
  { value: "40s", label: "40대" },
  { value: "50_plus", label: "50대 이상" },
];

function FilterSelect({ label, value, onChange, options, disabled = false }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  disabled?: boolean;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-[15px] font-bold text-slate-800">{label}</span>
      <span className="relative block">
        <select
          value={value}
          disabled={disabled}
          onChange={event => onChange(event.target.value)}
          className="h-12 w-full appearance-none rounded-xl border border-slate-300 bg-white px-3.5 pr-10 text-[15px] font-bold text-slate-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
        >
          {options.map(option => <option key={`${label}-${option.value}`} value={option.value}>{option.label}</option>)}
        </select>
        <ChevronDown size={17} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
      </span>
    </label>
  );
}

function MemberPhone({ masked, visiblePhone }: {
  masked: string | null;
  visiblePhone: string | null;
}) {
  return <span className="whitespace-nowrap font-mono text-[11px] font-semibold text-slate-800">{visiblePhone ?? masked ?? "미등록"}</span>;
}

function compactDate(value: string | null | undefined): string {
  const date = value?.slice(0, 10);
  return date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date.slice(2, 4)}.${date.slice(5, 7)}.${date.slice(8, 10)}` : "—";
}

function compactMonthDay(value: string | null | undefined): string {
  const date = value?.slice(0, 10);
  return date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${Number(date.slice(5, 7))}.${date.slice(8, 10)}` : "—";
}

function AccountControlModal({ member, busy, onClose, onConfirm }: {
  member: CentralAdminConsumerMemberView;
  busy: boolean;
  onClose: () => void;
  onConfirm: (status: CentralAdminMemberAccountStatus) => void;
}) {
  const nextStatus: CentralAdminMemberAccountStatus = member.accountStatus === "active" ? "restricted" : "active";
  const nextLabel = nextStatus === "restricted" ? "이용 제한" : "제한 해제";
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={event => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="member-control-title" className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-700"><LockKeyhole size={22} /></div>
        <h2 id="member-control-title" className="text-[22px] font-extrabold text-slate-950">회원 계정 제어</h2>
        <p className="mt-2 text-[15px] font-semibold leading-6 text-slate-700">{member.nickname} 회원의 상태를 변경합니다. 현재 상태는 {member.accountStatus === "active" ? "정상" : "이용 제한"}입니다.</p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={busy} className="min-h-12 rounded-xl border border-slate-300 px-5 text-[15px] font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50">취소</button>
          <button type="button" onClick={() => onConfirm(nextStatus)} disabled={busy} className={`min-h-12 rounded-xl px-5 text-[15px] font-extrabold text-white disabled:opacity-50 ${nextStatus === "restricted" ? "bg-rose-700 hover:bg-rose-800" : "bg-emerald-700 hover:bg-emerald-800"}`}>
            {busy ? "처리 중" : nextLabel}
          </button>
        </div>
      </section>
    </div>
  );
}

export default function UsersPage() {
  const [activeTab, setActiveTab] = useState<MemberTab>("consumer");
  const [consumerFilters, setConsumerFilters] = useState<ConsumerMemberFilters>(EMPTY_CONSUMER_FILTERS);
  const [businessFilters, setBusinessFilters] = useState<BusinessMemberFilters>(EMPTY_BUSINESS_FILTERS);
  const [phoneReveal, setPhoneReveal] = useState<{ scopeKey: string; visible: boolean; phones: Record<string, string> }>({ scopeKey: "", visible: false, phones: {} });
  const phoneRevealRequestVersion = useRef(0);
  const [controlTarget, setControlTarget] = useState<CentralAdminConsumerMemberView | null>(null);
  const utils = trpc.useUtils();
  const membersQuery = trpc.ops.adminMembers.useQuery(undefined, { retry: false, refetchInterval: 30000 });
  const phoneAccessQuery = trpc.ops.adminPhoneAccess.useQuery(undefined, { retry: false, refetchInterval: 15000 });
  const revealPhonesMutation = trpc.ops.revealAdminMemberPhones.useMutation({
    onError: () => toast.error("전화번호를 표시할 수 없습니다."),
  });
  const updateStatusMutation = trpc.ops.setAdminMemberAccountStatus.useMutation({
    onSuccess: async () => {
      await utils.ops.adminMembers.invalidate();
      setControlTarget(null);
      toast.success("회원 계정 상태를 변경했습니다.");
    },
    onError: error => toast.error(error.message || "회원 상태를 변경하지 못했습니다."),
  });

  const consumers = membersQuery.data?.consumerMembers ?? [];
  const businesses = membersQuery.data?.businessMembers ?? [];
  const filteredConsumers = useMemo(() => filterConsumerMembers(consumers, consumerFilters), [consumers, consumerFilters]);
  const filteredBusinesses = useMemo(() => filterBusinessMembers(businesses, businessFilters), [businesses, businessFilters]);
  const activeMembers = activeTab === "consumer" ? filteredConsumers : filteredBusinesses;
  const canRevealPhone = !phoneAccessQuery.isError && phoneAccessQuery.data?.canReveal === true;
  const phoneScopeKey = `${activeTab}:${JSON.stringify(activeTab === "consumer" ? consumerFilters : businessFilters)}:${activeMembers.map(member => member.memberId).join(",")}`;
  const phoneScopeRef = useRef(phoneScopeKey);
  phoneScopeRef.current = phoneScopeKey;
  const phoneVisibilityChecked = phoneReveal.scopeKey === phoneScopeKey && phoneReveal.visible;
  const visiblePhones = canRevealPhone && phoneVisibilityChecked ? phoneReveal.phones : {};
  const consumerProvinces = useMemo(() => getMemberProvinces(), []);
  const consumerDistricts = useMemo(() => getMemberDistricts(consumerFilters.province), [consumerFilters.province]);
  const consumerNeighborhoods = useMemo(() => getMemberNeighborhoods(consumerFilters.province, consumerFilters.district), [consumerFilters.province, consumerFilters.district]);
  const businessProvinces = useMemo(() => getMemberProvinces(), []);
  const businessDistricts = useMemo(() => getMemberDistricts(businessFilters.province), [businessFilters.province]);
  const businessNeighborhoods = useMemo(() => getMemberNeighborhoods(businessFilters.province, businessFilters.district), [businessFilters.province, businessFilters.district]);

  useEffect(() => {
    phoneRevealRequestVersion.current += 1;
    setPhoneReveal({ scopeKey: phoneScopeKey, visible: false, phones: {} });
  }, [phoneScopeKey, canRevealPhone]);

  const setPhoneVisibility = async (checked: boolean): Promise<void> => {
    const requestVersion = ++phoneRevealRequestVersion.current;
    if (!checked) {
      setPhoneReveal({ scopeKey: phoneScopeKey, visible: false, phones: {} });
      return;
    }
    const memberIds = [...new Set(activeMembers.filter(member => member.phoneMasked).map(member => member.memberId))];
    setPhoneReveal({ scopeKey: phoneScopeKey, visible: true, phones: {} });
    if (!memberIds.length) return;
    try {
      const records = await revealPhonesMutation.mutateAsync({ memberIds });
      if (requestVersion !== phoneRevealRequestVersion.current || phoneScopeRef.current !== phoneScopeKey) return;
      setPhoneReveal({ scopeKey: phoneScopeKey, visible: true, phones: Object.fromEntries(records.map(record => [record.entityKey, record.phone])) });
    } catch {
      if (requestVersion === phoneRevealRequestVersion.current && phoneScopeRef.current === phoneScopeKey) {
        setPhoneReveal({ scopeKey: phoneScopeKey, visible: false, phones: {} });
      }
    }
  };

  const resetRegion = (tab: MemberTab) => {
    if (tab === "consumer") setConsumerFilters(current => ({ ...current, province: "", district: "", neighborhood: "" }));
    else setBusinessFilters(current => ({ ...current, province: "", district: "", neighborhood: "" }));
  };

  const setConsumerRegion = (key: "province" | "district" | "neighborhood", value: string) => {
    setConsumerFilters(current => key === "province"
      ? { ...current, province: value, district: "", neighborhood: "" }
      : key === "district" ? { ...current, district: value, neighborhood: "" } : { ...current, neighborhood: value });
  };
  const setBusinessRegion = (key: "province" | "district" | "neighborhood", value: string) => {
    setBusinessFilters(current => key === "province"
      ? { ...current, province: value, district: "", neighborhood: "" }
      : key === "district" ? { ...current, district: value, neighborhood: "" } : { ...current, neighborhood: value });
  };

  const changeStatus = (status: CentralAdminMemberAccountStatus) => {
    if (!controlTarget) return;
    updateStatusMutation.mutate({ memberId: controlTarget.memberId, accountStatus: status });
  };

  return (
    <div className="space-y-6 pb-10">
      <PageHeading title="회원 관리" />
      {membersQuery.isError && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4 text-[15px] font-bold text-rose-900">회원 목록을 불러오지 못했습니다. 다시 시도해 주세요.</div>}
      {membersQuery.isLoading && <div className="rounded-xl border border-slate-200 bg-white px-5 py-6 text-[15px] font-bold text-slate-700">회원 목록을 불러오는 중입니다.</div>}

      <div role="tablist" aria-label="회원 유형" className="flex flex-wrap gap-3">
        <button type="button" role="tab" aria-selected={activeTab === "consumer"} onClick={() => { setActiveTab("consumer"); resetRegion("consumer"); }} className={`inline-flex min-h-12 items-center gap-2 rounded-xl border px-5 text-[16px] font-extrabold transition ${activeTab === "consumer" ? "border-orange-500 bg-orange-50 text-orange-900 shadow-sm" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}>
          👥 소비자 회원 관리 <span className="rounded-full bg-white/80 px-2.5 py-1 text-[15px] font-extrabold">{formatCount(consumers.length)}</span>
        </button>
        <button type="button" role="tab" aria-selected={activeTab === "business"} onClick={() => { setActiveTab("business"); resetRegion("business"); }} className={`inline-flex min-h-12 items-center gap-2 rounded-xl border px-5 text-[16px] font-extrabold transition ${activeTab === "business" ? "border-orange-500 bg-orange-50 text-orange-900 shadow-sm" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}>
          🏢 사업자 회원 관리 <span className="rounded-full bg-white/80 px-2.5 py-1 text-[15px] font-extrabold">{formatCount(businesses.length)}</span>
        </button>
      </div>

      {activeTab === "consumer" ? (
        <div role="tabpanel" aria-label="소비자 회원 관리" className="space-y-5">
          <Panel title="소비자 회원 필터" className="overflow-visible">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
              <FilterSelect label="시/도" value={consumerFilters.province} onChange={value => setConsumerRegion("province", value)} options={[{ value: "", label: "전체 시/도" }, ...consumerProvinces.map(value => ({ value, label: value }))]} />
              <FilterSelect label="시/구/군" value={consumerFilters.district} onChange={value => setConsumerRegion("district", value)} disabled={!consumerFilters.province} options={[{ value: "", label: "전체 시/구/군" }, ...consumerDistricts.map(value => ({ value, label: value }))]} />
              <FilterSelect label="동/읍/면" value={consumerFilters.neighborhood} onChange={value => setConsumerRegion("neighborhood", value)} disabled={!consumerFilters.district} options={[{ value: "", label: "전체 동/읍/면" }, ...consumerNeighborhoods.map(value => ({ value, label: value }))]} />
              <FilterSelect label="성별" value={consumerFilters.gender} onChange={value => setConsumerFilters(current => ({ ...current, gender: value as ConsumerMemberFilters["gender"] }))} options={[{ value: "all", label: "전체 성별" }, { value: "male", label: "남성" }, { value: "female", label: "여성" }]} />
              <FilterSelect label="연령대" value={consumerFilters.ageBand} onChange={value => setConsumerFilters(current => ({ ...current, ageBand: value as ConsumerMemberFilters["ageBand"] }))} options={AGE_OPTIONS} />
              <FilterSelect label="회원 등급" value={consumerFilters.membershipTier} onChange={value => setConsumerFilters(current => ({ ...current, membershipTier: value as ConsumerMemberFilters["membershipTier"] }))} options={[{ value: "all", label: "전체 등급" }, { value: "member", label: "👑 정회원(월 구독자)" }, { value: "general", label: "일반 회원" }]} />
            </div>
          </Panel>

          <Panel title="소비자 회원 목록" action={<PhoneVisibilityToggle checked={phoneVisibilityChecked} busy={phoneAccessQuery.isPending || revealPhonesMutation.isPending} disabled={!filteredConsumers.length || membersQuery.isLoading} ariaLabel="소비자 회원 목록 전화번호 표시" onChange={checked => void setPhoneVisibility(checked)} />}>
            <div className="mb-2 text-right text-[12px] font-semibold text-slate-500">필터 {formatCount(filteredConsumers.length)}명 · 전체 {formatCount(consumers.length)}명</div>
            {filteredConsumers.length ? <div className="min-w-0 overflow-hidden">
              <table aria-label="소비자 회원 목록" className="w-full table-fixed border-collapse text-left">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-600"><tr className="border-y border-slate-200">
                  <th scope="col" className="w-[14%] whitespace-nowrap px-0.5 py-2 text-[10px] sm:px-2 sm:text-[11px] xl:w-[10%]">가입일</th>
                  <th scope="col" className="w-[30%] px-1.5 py-2 sm:px-2 xl:w-[15%] 2xl:w-[14%]">회원</th>
                  <th scope="col" className="w-[34%] px-1.5 py-2 sm:px-2 xl:w-[12%]">전화번호</th>
                  <th scope="col" className="hidden px-2 py-2 xl:table-cell xl:w-[9%]">성별/연령</th>
                  <th scope="col" className="hidden px-2 py-2 xl:table-cell xl:w-[17%] 2xl:w-[16%]">지역</th>
                  <th scope="col" className="hidden px-2 py-2 xl:table-cell xl:w-[9%] 2xl:w-[9%]">등급</th>
                  <th scope="col" className="hidden px-2 py-2 2xl:table-cell 2xl:w-[12%]">쿠폰</th>
                  <th scope="col" className="w-[22%] px-1 py-2 sm:px-2 xl:w-[28%] 2xl:w-[18%]">상태/관리</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-200 text-[12px] text-slate-800">
                  {filteredConsumers.map(member => <tr key={member.memberId} className="hover:bg-slate-50/70">
                    <td title={formatDate(member.joinedAt)} className="whitespace-nowrap px-0.5 py-2 font-mono text-[9px] text-slate-600 sm:px-2 sm:text-[11px]"><span className="sm:hidden">{compactMonthDay(member.joinedAt)}</span><span className="hidden sm:inline">{compactDate(member.joinedAt)}</span></td>
                    <td title={member.nickname} className="truncate px-1.5 py-2 font-semibold sm:px-2">{member.nickname}</td>
                    <td title={visiblePhones[member.phoneRevealEntityKey] ?? member.phoneMasked ?? "연락처 미등록"} className="overflow-hidden px-1.5 py-2 sm:px-2"><MemberPhone masked={member.phoneMasked} visiblePhone={visiblePhones[member.phoneRevealEntityKey] ?? null} /></td>
                    <td className="hidden truncate px-2 py-2 xl:table-cell">{member.gender === "female" ? "여성" : "남성"} · {AGE_LABELS[member.ageBand]}</td>
                    <td title={`${member.province} ${member.district} ${member.neighborhood}`} className="hidden truncate px-2 py-2 xl:table-cell">{member.province} {member.district} {member.neighborhood}</td>
                    <td title={member.nextBillingAt ? `다음 결제일 ${formatDate(member.nextBillingAt)}` : undefined} className="hidden truncate px-2 py-2 xl:table-cell">{member.membershipTier === "member" ? "정회원" : "일반"}</td>
                    <td className="hidden truncate px-2 py-2 2xl:table-cell">보유 {formatCount(member.heldCouponCount)} · 사용 {formatCount(member.redeemedCouponCount)}</td>
                    <td className="px-1 py-2 sm:px-2"><div className="flex min-w-0 items-center justify-between gap-1"><span className={`truncate text-[11px] font-bold ${member.accountStatus === "active" ? "text-emerald-800" : "text-rose-800"}`}>{member.accountStatus === "active" ? "정상" : "제한"}</span><button type="button" aria-label={`${member.nickname} 회원 계정 제어`} onClick={() => setControlTarget(member)} className="inline-flex h-7 shrink-0 items-center justify-center border border-slate-300 px-1.5 text-[11px] font-bold text-slate-800 hover:border-orange-300 hover:bg-orange-50"><ShieldCheck size={13} />제어</button></div></td>
                  </tr>)}
                </tbody>
              </table>
            </div> : !membersQuery.isLoading && <div className="border-y border-dashed border-slate-300 px-4 py-8 text-center text-[14px] font-semibold text-slate-600">선택한 조건에 해당하는 회원이 없습니다.</div>}
          </Panel>
        </div>
      ) : (
        <div role="tabpanel" aria-label="사업자 회원 관리" className="space-y-5">
          <Panel title="사업자 회원 필터" className="overflow-visible">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <FilterSelect label="시/도" value={businessFilters.province} onChange={value => setBusinessRegion("province", value)} options={[{ value: "", label: "전체 시/도" }, ...businessProvinces.map(value => ({ value, label: value }))]} />
              <FilterSelect label="시/구/군" value={businessFilters.district} onChange={value => setBusinessRegion("district", value)} disabled={!businessFilters.province} options={[{ value: "", label: "전체 시/구/군" }, ...businessDistricts.map(value => ({ value, label: value }))]} />
              <FilterSelect label="동/읍/면" value={businessFilters.neighborhood} onChange={value => setBusinessRegion("neighborhood", value)} disabled={!businessFilters.district} options={[{ value: "", label: "전체 동/읍/면" }, ...businessNeighborhoods.map(value => ({ value, label: value }))]} />
              <FilterSelect label="업종 / 카테고리" value={businessFilters.industryCategory} onChange={value => setBusinessFilters(current => ({ ...current, industryCategory: value as BusinessMemberFilters["industryCategory"] }))} options={[{ value: "all", label: "전체 업종" }, ...STORE_CATEGORY_OPTIONS.map(value => ({ value, label: value })), { value: OTHER_STORE_CATEGORY, label: OTHER_STORE_CATEGORY }]} />
              <FilterSelect label="대표자(회원) 성별" value={businessFilters.representativeGender} onChange={value => setBusinessFilters(current => ({ ...current, representativeGender: value as BusinessMemberFilters["representativeGender"] }))} options={[{ value: "all", label: "전체 성별" }, { value: "female", label: "여성" }, { value: "male", label: "남성" }]} />
              <FilterSelect label="대표자(회원) 연령대" value={businessFilters.representativeAgeBand} onChange={value => setBusinessFilters(current => ({ ...current, representativeAgeBand: value as BusinessMemberFilters["representativeAgeBand"] }))} options={AGE_OPTIONS} />
              <FilterSelect label="멤버십 상태" value={businessFilters.subscriptionStatus} onChange={value => setBusinessFilters(current => ({ ...current, subscriptionStatus: value as BusinessMemberFilters["subscriptionStatus"] }))} options={[{ value: "all", label: "전체 구독 상태" }, { value: "active", label: "월 구독 중" }, { value: "not_subscribed", label: "미구독" }]} />
            </div>
          </Panel>

          <Panel title="사업자 회원 목록" action={<PhoneVisibilityToggle checked={phoneVisibilityChecked} busy={phoneAccessQuery.isPending || revealPhonesMutation.isPending} disabled={!filteredBusinesses.length || membersQuery.isLoading} ariaLabel="사업자 회원 목록 전화번호 표시" onChange={checked => void setPhoneVisibility(checked)} />}>
            <div className="mb-2 text-right text-[12px] font-semibold text-slate-500">필터 {formatCount(filteredBusinesses.length)}명 · 전체 {formatCount(businesses.length)}명</div>
            {filteredBusinesses.length ? <div className="min-w-0 overflow-hidden">
              <table aria-label="사업자 회원 목록" className="w-full table-fixed border-collapse text-left">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-600"><tr className="border-y border-slate-200">
                  <th scope="col" className="w-[14%] whitespace-nowrap px-0.5 py-2 text-[10px] sm:px-2 sm:text-[11px] xl:w-[10%]">가입일</th>
                  <th scope="col" className="w-[30%] px-1.5 py-2 sm:px-2 xl:w-[16%]">대표자/매장</th>
                  <th scope="col" className="w-[34%] px-1.5 py-2 sm:px-2 xl:w-[12%]">전화번호</th>
                  <th scope="col" className="hidden px-2 py-2 xl:table-cell xl:w-[9%]">성별/연령</th>
                  <th scope="col" className="hidden px-2 py-2 xl:table-cell xl:w-[13%]">사업자번호</th>
                  <th scope="col" className="hidden px-2 py-2 xl:table-cell xl:w-[18%]">업종/지역</th>
                  <th scope="col" className="w-[22%] px-1.5 py-2 sm:px-2 xl:w-[12%]">구독</th>
                  <th scope="col" className="hidden px-2 py-2 xl:table-cell xl:w-[10%]">추천</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-200 text-[12px] text-slate-800">
                  {filteredBusinesses.map(member => <tr key={member.memberId} className="hover:bg-slate-50/70">
                    <td title={formatDate(member.joinedAt)} className="whitespace-nowrap px-0.5 py-2 font-mono text-[9px] text-slate-600 sm:px-2 sm:text-[11px]"><span className="sm:hidden">{compactMonthDay(member.joinedAt)}</span><span className="hidden sm:inline">{compactDate(member.joinedAt)}</span></td>
                    <td title={`${member.representativeName} · ${member.storeName}`} className="truncate px-1.5 py-2 font-semibold sm:px-2">{member.representativeName} · {member.storeName}</td>
                    <td title={visiblePhones[member.phoneRevealEntityKey] ?? member.phoneMasked ?? "연락처 미등록"} className="overflow-hidden px-1.5 py-2 sm:px-2"><MemberPhone masked={member.phoneMasked} visiblePhone={visiblePhones[member.phoneRevealEntityKey] ?? null} /></td>
                    <td className="hidden truncate px-2 py-2 xl:table-cell">{member.representativeGender === null ? "미등록" : member.representativeGender === "female" ? "여성" : "남성"} · {member.representativeAgeBand ? AGE_LABELS[member.representativeAgeBand] : "연령 미등록"}</td>
                    <td className="hidden truncate px-2 py-2 font-mono xl:table-cell">{member.businessRegistrationNumber}</td>
                    <td title={`${member.industryCategory} · ${member.province} ${member.district} ${member.neighborhood}`} className="hidden truncate px-2 py-2 xl:table-cell">{member.industryCategory} · {member.province} {member.district} {member.neighborhood}</td>
                    <td title={member.subscriptionStatus === "active" ? "월 구독 · 10,000원" : "미구독"} className="truncate px-1.5 py-2 sm:px-2">{member.subscriptionStatus === "active" ? "구독 중" : "미구독"}</td>
                    <td className="hidden truncate px-2 py-2 xl:table-cell">{member.partnerCode ?? "미배정"}</td>
                  </tr>)}
                </tbody>
              </table>
            </div> : !membersQuery.isLoading && <div className="border-y border-dashed border-slate-300 px-4 py-8 text-center text-[14px] font-semibold text-slate-600">선택한 조건에 해당하는 사업자가 없습니다.</div>}
          </Panel>
        </div>
      )}

      {controlTarget && <AccountControlModal member={controlTarget} busy={updateStatusMutation.isPending} onClose={() => setControlTarget(null)} onConfirm={changeStatus} />}
    </div>
  );
}
