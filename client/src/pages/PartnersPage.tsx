import { useEffect, useMemo, useRef, useState } from "react";
import { BadgeCheck, Check, ClipboardCopy, Download, Gift, GraduationCap, Store, Users, X } from "lucide-react";
import { toast } from "sonner";
import type { CentralPartnerManagementRecord, CentralStudentRewardMilestone } from "@shared/bridge-contracts";
import { buildPartnerPayoutCsv } from "@shared/partner-settlement";
import { formatKrw } from "@/components/dashboard/OperationsTables";
import { PageHeading, Panel, formatCount, formatDate, formatDateTime } from "@/components/dashboard/Primitives";
import { PhoneVisibilityToggle } from "@/components/dashboard/PhoneVisibilityToggle";
import { trpc } from "@/lib/trpc";
import { sortNewestFirst } from "@/lib/sort-newest-first";

type MainTab = "adult" | "student";
type AdultScope = "all" | "consumer" | "merchant";
const adultScopes: Array<{ id: AdultScope; label: string }> = [
  { id: "all", label: "전체 성인 파트너" },
  { id: "consumer", label: "소비자 유치" },
  { id: "merchant", label: "사업자 유치" },
];
const schoolLevelLabels = { elementary: "초등", middle: "중등", high: "고등" } as const;
const rewardStatusLabels = { not_eligible: "기준 미달", eligible: "지급 가능", issued: "지급 완료", revoked: "회수 완료" } as const;
const milestoneLabels: Record<CentralStudentRewardMilestone, string> = {
  invite_3: "3명 달성 · 5천원 이하",
  invite_5: "5명 달성 · 1만원 이하",
  invite_10: "10명 달성 · 5만원 이하",
  annual_500k: "연간 누적 우수자 · 50만원 대상",
};
const rejectionReasons = ["신청 정보 확인 필요", "지원 자격 확인 필요", "정산 정보 확인 필요", "기타"] as const;
const partnerStatusLabels: Record<CentralPartnerManagementRecord["status"], string> = {
  application_pending: "승인 심사 대기",
  application_rejected: "신청 반려",
  application_approved: "정식 파트너 · 정산 대상 없음",
  payout_pending: "정산 대기",
  paid: "완료 기록",
};

function PartnerPhoneValue({ maskedPhone, visiblePhone }: {
  maskedPhone: string | null;
  visiblePhone: string | null;
}) {
  return <span className="whitespace-nowrap font-mono text-[11px] font-semibold text-slate-800">{visiblePhone ?? maskedPhone ?? "미등록"}</span>;
}

function compactDate(value: string | null | undefined): string {
  const date = value?.slice(0, 10);
  return date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date.slice(2, 4)}.${date.slice(5, 7)}.${date.slice(8, 10)}` : "—";
}

function compactMonthDay(value: string | null | undefined): string {
  const date = value?.slice(0, 10);
  return date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${Number(date.slice(5, 7))}.${date.slice(8, 10)}` : "—";
}

function canExportPartnerPayout(row: CentralPartnerManagementRecord): boolean {
  return row.status === "payout_pending" && Boolean(row.partnerPublicId) && row.payoutAccountAvailable && row.netPayoutKrw > 0;
}

function downloadPayoutCsv(period: string, csv: string): void {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `tinkerbell_partner_payout_${period}.csv`;
  link.style.display = "none";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export default function PartnersPage() {
  const queryScope = new URLSearchParams(window.location.search).get("scope");
  const [mainTab, setMainTab] = useState<MainTab>(queryScope === "student" ? "student" : "adult");
  const [adultScope, setAdultScope] = useState<AdultScope>(queryScope === "consumer" || queryScope === "merchant" ? queryScope : "all");
  const [expandedRewardStudentId, setExpandedRewardStudentId] = useState<string | null>(null);
  const [selectedCouponByReward, setSelectedCouponByReward] = useState<Record<string, string>>({});
  const [phoneReveal, setPhoneReveal] = useState<{ scopeKey: string; visible: boolean; phones: Record<string, string> }>({ scopeKey: "", visible: false, phones: {} });
  const phoneRevealRequestVersion = useRef(0);
  const [rejectingRow, setRejectingRow] = useState<CentralPartnerManagementRecord | null>(null);
  const [rejectionCategory, setRejectionCategory] = useState<(typeof rejectionReasons)[number]>(rejectionReasons[0]);
  const [rejectionDetail, setRejectionDetail] = useState("");
  const [selectedPayoutRows, setSelectedPayoutRows] = useState<Set<string>>(() => new Set());
  const utils = trpc.useUtils();
  const partners = trpc.ops.partnerManagement.useQuery(undefined, { refetchInterval: 10000 });
  const studentRewards = trpc.ops.studentPartnerRewards.useQuery(undefined, { refetchInterval: 7000, retry: false });
  const studentCouponOptions = trpc.ops.studentRewardCouponOptions.useQuery(undefined, { refetchInterval: 7000, retry: false });
  const phoneAccess = trpc.ops.adminPhoneAccess.useQuery(undefined, { retry: false, refetchInterval: 15000 });
  const revealPartnerPhones = trpc.ops.revealPartnerPhoneRecords.useMutation({ onError: () => toast.error("전화번호를 표시할 수 없습니다.") });
  const approveApplication = trpc.ops.approvePreviewPartnerApplication.useMutation();
  const rejectApplication = trpc.ops.rejectPreviewPartnerApplication.useMutation();
  const copyPayoutAccount = trpc.ops.partnerPayoutAccount.useMutation();
  const exportPayoutBatch = trpc.ops.exportPartnerPayoutBatch.useMutation();
  const markSettlementPaid = trpc.ops.markPreviewPartnerSettlementPaid.useMutation();
  const issueReward = trpc.ops.issueStudentPartnerReward.useMutation();
  const revokeReward = trpc.ops.revokeStudentPartnerReward.useMutation();
  const rows = partners.data ?? [];
  const students = useMemo(() => sortNewestFirst(studentRewards.data ?? [], student => student.joinedAt), [studentRewards.data]);
  const eventCoupons = studentCouponOptions.data ?? [];
  const adultRows = useMemo(() => sortNewestFirst(
    rows.filter(row => row.ownerApp !== "unclassified" && row.partnerName !== "학생 파트너"),
    row => row.createdAt,
  ), [rows]);
  const visibleAdultRows = useMemo(() => adultScope === "all" ? adultRows : adultRows.filter(row => row.ownerApp === adultScope), [adultRows, adultScope]);
  const pendingApplications = visibleAdultRows.filter(row => row.status === "application_pending").length;
  const pendingPayout = visibleAdultRows.filter(row => row.status === "payout_pending").reduce((sum, row) => sum + row.netPayoutKrw, 0);
  const paidPayout = visibleAdultRows.filter(row => row.status === "paid").reduce((sum, row) => sum + row.netPayoutKrw, 0);
  const selectedEligibleRows = visibleAdultRows.filter(row => canExportPartnerPayout(row) && selectedPayoutRows.has(row.publicId));
  const eligibleMilestones = students.reduce((total, student) => total + student.rewards.filter(reward => reward.status === "eligible").length, 0);
  const annualBadgeCount = students.filter(student => student.annualHighPerformerBadge).length;
  const canRevealPhone = !phoneAccess.isError && phoneAccess.data?.canReveal === true;
  const mutationPending = approveApplication.isPending || rejectApplication.isPending || copyPayoutAccount.isPending || exportPayoutBatch.isPending || markSettlementPaid.isPending;
  const studentMutationPending = issueReward.isPending || revokeReward.isPending;
  const partnerPhoneItems = useMemo(() => mainTab === "adult"
    ? visibleAdultRows.filter(row => row.phoneRevealAvailable === true && (row.ownerApp === "consumer" || row.ownerApp === "merchant")).map(row => ({ kind: "adult" as const, ownerApp: row.ownerApp === "merchant" ? "merchant" as const : "consumer" as const, entityKey: row.publicId }))
    : students.filter(student => student.phoneRevealAvailable).map(student => ({ kind: "student" as const, entityKey: student.studentPartnerPublicId })), [mainTab, visibleAdultRows, students]);
  const phoneScopeKey = `${mainTab}:${mainTab === "adult" ? adultScope : "students"}:${partnerPhoneItems.map(item => item.kind === "student" ? `student:${item.entityKey}` : `adult:${item.ownerApp}:${item.entityKey}`).join(",")}`;
  const phoneScopeRef = useRef(phoneScopeKey);
  phoneScopeRef.current = phoneScopeKey;
  const phoneVisibilityChecked = phoneReveal.scopeKey === phoneScopeKey && phoneReveal.visible;
  const visiblePhones = canRevealPhone && phoneVisibilityChecked ? phoneReveal.phones : {};
  const scopeCounts = useMemo(() => ({
    all: adultRows.length,
    consumer: adultRows.filter(row => row.ownerApp === "consumer").length,
    merchant: adultRows.filter(row => row.ownerApp === "merchant").length,
  }), [adultRows]);

  useEffect(() => {
    phoneRevealRequestVersion.current += 1;
    setPhoneReveal({ scopeKey: phoneScopeKey, visible: false, phones: {} });
  }, [phoneScopeKey, canRevealPhone]);

  const refreshPartnerData = async () => Promise.all([utils.ops.partnerManagement.invalidate(), utils.ops.events.invalidate()]);
  const setPhoneVisibility = async (checked: boolean) => {
    const requestVersion = ++phoneRevealRequestVersion.current;
    if (!checked) {
      setPhoneReveal({ scopeKey: phoneScopeKey, visible: false, phones: {} });
      return;
    }
    const items = partnerPhoneItems.map(item => item.kind === "student"
      ? { kind: "student" as const, entityKey: item.entityKey }
      : { kind: "adult" as const, ownerApp: item.ownerApp, entityKey: item.entityKey });
    setPhoneReveal({ scopeKey: phoneScopeKey, visible: true, phones: {} });
    if (!items.length) return;
    try {
      const records = await revealPartnerPhones.mutateAsync({ items });
      if (requestVersion !== phoneRevealRequestVersion.current || phoneScopeRef.current !== phoneScopeKey) return;
      setPhoneReveal({ scopeKey: phoneScopeKey, visible: true, phones: Object.fromEntries(records.map(record => [`${record.ownerApp}:${record.entityKey}`, record.phone])) });
    } catch {
      if (requestVersion === phoneRevealRequestVersion.current && phoneScopeRef.current === phoneScopeKey) {
        setPhoneReveal({ scopeKey: phoneScopeKey, visible: false, phones: {} });
      }
    }
  };

  const approvePartner = async (applicationPublicId: string) => {
    try {
      const result = await approveApplication.mutateAsync({ applicationPublicId });
      await refreshPartnerData();
      toast.success(`파트너를 승인하고 ${result.referralCode ?? "TB- 추천코드"}를 발급했습니다.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "파트너 승인에 실패했습니다.");
    }
  };

  const rejectPartner = async () => {
    if (!rejectingRow) return;
    const reason = rejectionCategory === "기타" ? rejectionDetail.trim() : rejectionDetail.trim() ? `${rejectionCategory}: ${rejectionDetail.trim()}` : rejectionCategory;
    if (!reason) {
      toast.error("반려 사유를 입력해 주세요.");
      return;
    }
    try {
      await rejectApplication.mutateAsync({ applicationPublicId: rejectingRow.publicId, reason });
      setRejectingRow(null);
      setRejectionDetail("");
      await refreshPartnerData();
      toast.success("파트너 신청을 반려 처리했습니다.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "파트너 반려에 실패했습니다.");
    }
  };

  const completeMockSettlement = async (row: CentralPartnerManagementRecord) => {
    if (!row.partnerPublicId) return;
    if (!window.confirm("정산 완료 상태로 기록합니다. 실제 송금은 실행되지 않습니다. 계속하시겠습니까?")) return;
    try {
      await markSettlementPaid.mutateAsync({ partnerPublicId: row.partnerPublicId, period: row.period });
      await refreshPartnerData();
      toast.success("정산 상태를 완료로 기록했습니다.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "정산 상태를 변경하지 못했습니다.");
    }
  };

  const copySettlementAccount = async (row: CentralPartnerManagementRecord) => {
    if (!row.partnerPublicId || !canExportPartnerPayout(row)) return;
    if (!window.confirm(`${row.period} 지급 대기 파트너의 계좌번호를 클립보드에 복사합니다. 실제 송금이나 지급 완료 처리는 되지 않습니다. 계속하시겠습니까?`)) return;
    try {
      const account = await copyPayoutAccount.mutateAsync({ partnerPublicId: row.partnerPublicId, period: row.period });
      if (!navigator.clipboard?.writeText) throw new Error("이 브라우저에서는 계좌번호 복사를 사용할 수 없습니다.");
      await navigator.clipboard.writeText(account.accountNumber);
      await utils.ops.events.invalidate();
      toast.success(`${account.bank} 계좌번호를 복사했습니다.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "계좌번호를 복사하지 못했습니다.");
    } finally {
      copyPayoutAccount.reset();
    }
  };

  const exportSelectedPayouts = async () => {
    if (!selectedEligibleRows.length) return;
    const period = selectedEligibleRows[0]!.period;
    if (selectedEligibleRows.some(row => row.period !== period)) {
      toast.error("같은 대상월의 지급 대기 파트너만 한 번에 내보낼 수 있습니다.");
      return;
    }
    if (!window.confirm(`선택한 ${selectedEligibleRows.length}명의 은행·예금주·계좌번호와 정산 금액이 CSV 파일에 포함됩니다. 실제 송금이나 지급 완료 처리는 되지 않습니다. 계속하시겠습니까?`)) return;
    try {
      const batch = await exportPayoutBatch.mutateAsync({ partnerPublicIds: selectedEligibleRows.flatMap(row => row.partnerPublicId ? [row.partnerPublicId] : []), period });
      downloadPayoutCsv(batch.period, buildPartnerPayoutCsv(batch.rows));
      setSelectedPayoutRows(new Set());
      await utils.ops.events.invalidate();
      toast.success(`${batch.rows.length}명의 범용 이체용 CSV를 내려받았습니다. 실제 송금은 별도로 진행해 주세요.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "정산 CSV를 내보내지 못했습니다.");
    } finally {
      exportPayoutBatch.reset();
    }
  };

  const togglePayoutSelection = (row: CentralPartnerManagementRecord, checked: boolean) => {
    if (!canExportPartnerPayout(row)) return;
    setSelectedPayoutRows(current => {
      const next = new Set(current);
      if (checked) next.add(row.publicId);
      else next.delete(row.publicId);
      return next;
    });
  };

  const changeReward = async (studentPartnerPublicId: string, milestone: CentralStudentRewardMilestone, action: "issue" | "revoke", couponPublicId?: string) => {
    try {
      if (action === "issue") {
        if (!couponPublicId) {
          toast.error("지급할 100% 이벤트 쿠폰을 먼저 선택해 주세요.");
          return;
        }
        await issueReward.mutateAsync({ studentPartnerPublicId, milestone, couponPublicId });
      } else {
        await revokeReward.mutateAsync({ studentPartnerPublicId, milestone });
      }
      await Promise.all([utils.ops.studentPartnerRewards.invalidate(), utils.ops.studentRewardCouponOptions.invalidate(), utils.ops.coupons.invalidate(), utils.ops.events.invalidate()]);
      toast.success(action === "issue" ? "이벤트 쿠폰을 지급했습니다." : "쿠폰을 회수하고 이력을 추가했습니다.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "학생 리워드 상태 변경에 실패했습니다.");
    }
  };

  const renderAdultActions = (row: CentralPartnerManagementRecord) => <div className="flex flex-wrap gap-1">
    {row.approvalAvailable && <>
      <button type="button" disabled={mutationPending} onClick={() => void approvePartner(row.publicId)} className="inline-flex min-h-7 items-center gap-1 whitespace-nowrap border border-emerald-700 px-1.5 text-[11px] font-bold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50" aria-label="파트너 승인 및 추천코드 발급"><Check size={12} />승인</button>
      <button type="button" disabled={mutationPending} onClick={() => { setRejectingRow(row); setRejectionCategory(rejectionReasons[0]); setRejectionDetail(""); }} className="inline-flex min-h-7 items-center gap-1 whitespace-nowrap border border-rose-300 px-1.5 text-[11px] font-bold text-rose-800 hover:bg-rose-50 disabled:opacity-50"><X size={12} />반려</button>
    </>}
    {canExportPartnerPayout(row) && <button type="button" disabled={mutationPending} onClick={() => void copySettlementAccount(row)} className="inline-flex min-h-7 items-center gap-1 whitespace-nowrap border border-slate-300 px-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50" aria-label={`${row.partnerName} 계좌번호 복사`}><ClipboardCopy size={12} />계좌 복사</button>}
    {row.status === "payout_pending" && row.payoutAccountAvailable && row.netPayoutKrw > 0 && <button type="button" aria-label="정산 완료" disabled={mutationPending} onClick={() => void completeMockSettlement(row)} className="inline-flex min-h-7 items-center gap-1 whitespace-nowrap border border-orange-600 px-1.5 text-[11px] font-bold text-orange-800 hover:bg-orange-50 disabled:opacity-50"><Check size={12} className="hidden sm:inline" /><span className="sm:hidden">완료</span><span className="hidden sm:inline">정산 완료</span></button>}
  </div>;

  return <>
    <PageHeading title="영업 파트너 관리" />

    <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-slate-200 py-2 text-[12px] text-slate-600">
      {mainTab === "adult" ? <>
        <span>심사 대기 <strong className="ml-1 text-slate-900">{partners.isPending ? "—" : formatCount(pendingApplications)}</strong></span>
        <span>당월 실지급 대기 <strong className="ml-1 text-slate-900">{partners.isPending ? "—" : formatKrw(pendingPayout)}</strong></span>
        <span>당월 실지급 완료 기록 <strong className="ml-1 text-slate-900">{partners.isPending ? "—" : formatKrw(paidPayout)}</strong></span>
      </> : <>
        <span>학생 파트너 <strong className="ml-1 text-slate-900">{studentRewards.isPending ? "—" : formatCount(students.length)}명</strong></span>
        <span>지급 가능 리워드 <strong className="ml-1 text-slate-900">{formatCount(eligibleMilestones)}단계</strong></span>
        <span>연간 우수자 <strong className="ml-1 text-slate-900">{formatCount(annualBadgeCount)}명</strong></span>
      </>}
    </div>

    <Panel title="파트너 관리" className="overflow-hidden">
      <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="성인·학생 파트너 구분">
        <button type="button" role="tab" aria-selected={mainTab === "adult"} onClick={() => setMainTab("adult")} className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-[15px] font-extrabold ${mainTab === "adult" ? "bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-orange-400"}`}>
          <Users size={17} />성인 영업 파트너 관리<span className="rounded-full bg-white/15 px-2 py-0.5 text-[15px]">{formatCount(adultRows.length)}</span>
          {pendingApplications > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[15px] font-extrabold text-amber-900">{formatCount(pendingApplications)}건 대기</span>}
        </button>
        <button type="button" role="tab" aria-selected={mainTab === "student"} onClick={() => setMainTab("student")} className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-[15px] font-extrabold ${mainTab === "student" ? "bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-700 hover:border-orange-400"}`}>
          <GraduationCap size={18} />학생 파트너십 관리 (초·중·고)<span className="rounded-full bg-white/15 px-2 py-0.5 text-[15px]">{formatCount(students.length)}</span>
        </button>
      </div>

      {mainTab === "adult" ? <section role="tabpanel" aria-label="성인 영업 파트너 관리">
        <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="성인 파트너 유치 앱 범위">
          {adultScopes.map(item => <button key={item.id} type="button" role="tab" aria-selected={adultScope === item.id} onClick={() => setAdultScope(item.id)} className={`min-h-10 rounded-lg px-4 py-2 text-[15px] font-bold ${adultScope === item.id ? "bg-orange-100 text-orange-900" : "border border-slate-200 bg-white text-slate-700 hover:border-orange-300"}`}>
            {item.label}<span className="ml-2">{formatCount(scopeCounts[item.id])}</span>
          </button>)}
        </div>
        {partners.isError && <p className="mb-3 rounded-lg bg-rose-50 px-4 py-3 text-[15px] font-bold text-rose-800" role="alert">파트너 목록을 불러오지 못했습니다.</p>}
        {(approveApplication.error || rejectApplication.error || copyPayoutAccount.error || exportPayoutBatch.error || markSettlementPaid.error) && <p className="mb-3 rounded-lg bg-rose-50 px-4 py-3 text-[15px] font-bold text-rose-800" role="alert">{approveApplication.error?.message ?? rejectApplication.error?.message ?? copyPayoutAccount.error?.message ?? exportPayoutBatch.error?.message ?? markSettlementPaid.error?.message}</p>}
        {partners.isPending ? <p className="border-y border-slate-200 px-4 py-8 text-center text-[14px] font-semibold text-slate-600">파트너 데이터를 불러오는 중입니다.</p> : !visibleAdultRows.length ? <p className="border-y border-dashed border-slate-300 px-4 py-8 text-center text-[14px] font-semibold text-slate-600">선택한 범위의 성인 파트너 신청 또는 정산 내역이 없습니다.</p> : <div className="min-w-0 overflow-hidden">
          <div className="mb-2 flex min-w-0 flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap items-center gap-3"><h3 className="text-[14px] font-extrabold text-slate-900">성인 파트너 목록</h3><span className="text-[11px] text-slate-600">지급 CSV 선택 {selectedEligibleRows.length}건</span><button type="button" disabled={!selectedEligibleRows.length || mutationPending} onClick={() => void exportSelectedPayouts()} className="inline-flex min-h-8 items-center gap-1 rounded border border-orange-500 px-2 py-1 text-[11px] font-bold text-orange-800 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-50"><Download size={13} />선택 이체용 CSV</button></div><PhoneVisibilityToggle checked={phoneVisibilityChecked} busy={phoneAccess.isPending || revealPartnerPhones.isPending} disabled={!partnerPhoneItems.length} ariaLabel="성인 파트너 목록 전화번호 표시" onChange={checked => void setPhoneVisibility(checked)} /></div>
          <table aria-label="성인 파트너 목록" className="w-full table-fixed border-collapse text-left">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-600"><tr className="border-y border-slate-200">
              <th scope="col" className="w-[14%] whitespace-nowrap px-0.5 py-2 text-[10px] sm:px-2 sm:text-[11px] xl:w-[8%]">신청일</th>
              <th scope="col" className="w-[30%] px-1.5 py-2 sm:px-2 xl:w-[14%]">파트너</th>
              <th scope="col" className="w-[34%] px-1.5 py-2 sm:px-2 xl:w-[9%]">전화번호</th>
              <th scope="col" className="hidden px-2 py-2 xl:table-cell xl:w-[8%]">유치 앱</th>
              <th scope="col" className="hidden px-2 py-2 xl:table-cell xl:w-[14%]">지역/매장</th>
              <th scope="col" className="hidden px-2 py-2 xl:table-cell xl:w-[22%]">총수당 · 공제 · 실지급</th>
              <th scope="col" className="w-[22%] px-1 py-2 sm:px-2 xl:w-[13%]">상태</th>
              <th scope="col" className="hidden px-2 py-2 xl:table-cell xl:w-[12%]">관리</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-200 text-[12px] text-slate-800">
            {visibleAdultRows.map(row => {
              const appLabel = row.ownerApp === "consumer" ? "소비자" : row.ownerApp === "merchant" ? "사업자" : "미분류";
              const ownerApp = row.ownerApp === "merchant" ? "merchant" : "consumer";
              const visiblePhone = visiblePhones[`${ownerApp}:${row.publicId}`] ?? null;
              const statusTone = row.status === "application_pending" || row.status === "payout_pending" ? "text-amber-800" : row.status === "application_rejected" ? "text-rose-700" : row.status === "paid" ? "text-emerald-800" : "text-slate-700";
              const payoutSelected = selectedPayoutRows.has(row.publicId);
              return <tr key={row.publicId} className="hover:bg-slate-50/70">
                <td title={formatDateTime(row.createdAt)} className="whitespace-nowrap px-0.5 py-2 font-mono text-[9px] text-slate-600 sm:px-2 sm:text-[11px]"><span className="sm:hidden">{compactMonthDay(row.createdAt)}</span><span className="hidden sm:inline">{compactDate(row.createdAt)}</span></td>
                <td title={`${row.partnerName} · ${row.referralCode ?? "코드 대기"}`} className="truncate px-1.5 py-2 sm:px-2"><div className="flex items-start gap-1">{canExportPartnerPayout(row) && <button type="button" aria-pressed={payoutSelected} onClick={() => togglePayoutSelection(row, !payoutSelected)} aria-label={`${row.partnerName} ${row.period} 이체 CSV 대상 ${payoutSelected ? "선택 해제" : "선택"}`} title={payoutSelected ? "이체 CSV 선택 해제" : "이체 CSV 대상으로 선택"} className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 ${payoutSelected ? "border-orange-600 bg-orange-600 text-white" : "border-slate-400 bg-white text-slate-500 hover:border-orange-500"}`}>{payoutSelected && <Check size={12} aria-hidden="true" />}</button>}<div className="min-w-0"><span className="block truncate font-semibold">{row.partnerName}</span><span className="block truncate text-[10px] text-slate-500 xl:hidden">{row.referralCode ?? "코드 대기"} · {appLabel} · {row.preferredRegion || "지역 미연동"}</span><span className="hidden truncate font-mono text-[10px] text-orange-800 xl:block">{row.referralCode ?? "코드 대기"}</span></div></div></td>
                <td title={visiblePhone ?? row.contactPhoneMasked ?? "연락처 미연동"} className="overflow-hidden px-1.5 py-2 sm:px-2"><PartnerPhoneValue maskedPhone={row.contactPhoneMasked} visiblePhone={visiblePhone} /></td>
                <td className="hidden truncate px-2 py-2 xl:table-cell">{appLabel}</td>
                <td className="hidden px-2 py-2 xl:table-cell"><span className="block truncate" title={row.preferredRegion ?? "미연동"}>{row.preferredRegion || "지역 미연동"}</span>{row.stores?.length ? <details className="mt-0.5"><summary className="cursor-pointer text-[10px] font-bold text-orange-800">{formatCount(row.storeCount)}곳 · 매장 보기</summary><ul className="mt-1 space-y-1">{row.stores.map(store => <li key={store.storePublicId} className="break-words text-[11px] text-slate-600"><Store size={11} className="mr-1 inline" />{store.storeName} · 월 구독 {formatKrw(store.monthlyFeeKrw)} · {store.paid ? `20% ${formatKrw(store.commissionKrw)} 대상` : "당월 결제 없음"}</li>)}</ul></details> : <span className="block text-[10px] text-slate-500">{formatCount(row.storeCount)}곳 · 목록 미연동</span>}</td>
                <td className="hidden px-2 py-2 xl:table-cell"><span className="block truncate font-semibold">총 {formatKrw(row.commissionKrw)} · {formatCount(row.paidSubscriptionCount)}건</span><span className="block truncate text-[10px] text-slate-600">공제 {formatKrw(row.withholdingKrw)} · 실지급 {formatKrw(row.netPayoutKrw)}</span><span title={`${row.bank || "은행 미연동"} · ${row.accountNumberMasked ?? "계좌 미연동"}`} className="block truncate text-[10px] text-slate-500">{row.bank || "은행 미연동"} · {row.accountNumberMasked ?? "계좌 미연동"}</span></td>
                <td title={row.rejectionReason ?? undefined} className="px-1 py-2 sm:px-2"><span className={`block truncate text-[10px] font-bold ${statusTone}`}>{partnerStatusLabels[row.status]}</span><span className="block whitespace-normal break-words text-[9px] leading-3 text-slate-600 xl:hidden">총 {formatKrw(row.commissionKrw)}<br />공제 {formatKrw(row.withholdingKrw)}<br />실지급 {formatKrw(row.netPayoutKrw)}</span><span className="hidden truncate text-[10px] text-slate-500 xl:block">{row.period}</span><div className="mt-1 xl:hidden">{renderAdultActions(row)}</div></td>
                <td className="hidden px-2 py-2 xl:table-cell">{renderAdultActions(row)}</td>
              </tr>;
            })}
            </tbody>
          </table>
        </div>}
      </section> : <section role="tabpanel" aria-label="학생 파트너십 관리">
        {studentRewards.isError && <p className="mb-3 rounded-lg bg-rose-50 px-4 py-3 text-[15px] font-bold text-rose-800">학생 리워드 목록을 불러오지 못했습니다.</p>}
        {studentCouponOptions.isError && <p className="mb-3 rounded-lg bg-rose-50 px-4 py-3 text-[15px] font-bold text-rose-800">이벤트 쿠폰 목록을 불러오지 못했습니다.</p>}
        {(issueReward.error || revokeReward.error) && <p className="mb-3 rounded-lg bg-rose-50 px-4 py-3 text-[15px] font-bold text-rose-800">{issueReward.error?.message ?? revokeReward.error?.message}</p>}
        <div className="mb-2 flex min-w-0 items-center justify-between gap-3"><h3 className="text-[14px] font-extrabold text-slate-900">학생 파트너 목록</h3><PhoneVisibilityToggle checked={phoneVisibilityChecked} busy={phoneAccess.isPending || revealPartnerPhones.isPending} disabled={!partnerPhoneItems.length || studentRewards.isPending} ariaLabel="학생 파트너 목록 전화번호 표시" onChange={checked => void setPhoneVisibility(checked)} /></div>
        {studentRewards.isPending ? <p className="border-y border-slate-200 px-4 py-8 text-center text-[14px] font-semibold text-slate-600">학생 파트너 데이터를 불러오는 중입니다.</p> : !students.length ? <p className="border-y border-dashed border-slate-300 px-4 py-8 text-center text-[14px] font-semibold text-slate-600">학생 파트너가 없습니다.</p> : <div className="min-w-0 overflow-hidden">
          <table aria-label="학생 파트너 목록" className="w-full table-fixed border-collapse text-left">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-600"><tr className="border-y border-slate-200">
              <th scope="col" className="w-[14%] whitespace-nowrap px-0.5 py-2 text-[10px] sm:px-2 sm:text-[11px] xl:w-[10%]">가입일</th>
              <th scope="col" className="w-[28%] px-1 py-2 sm:px-2 xl:w-[20%]">학생</th>
              <th scope="col" className="w-[34%] px-1 py-2 sm:px-2 xl:w-[13%]">전화번호</th>
              <th scope="col" className="hidden px-2 py-2 xl:table-cell xl:w-[13%]">초대 코드</th>
              <th scope="col" className="hidden px-2 py-2 xl:table-cell xl:w-[11%]">당월 유치</th>
              <th scope="col" className="hidden px-2 py-2 xl:table-cell xl:w-[17%]">리워드</th>
              <th scope="col" className="w-[24%] px-1 py-2 sm:px-2 xl:w-[16%]">관리</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-200 text-[12px] text-slate-800">
              {students.flatMap(student => {
                const expanded = expandedRewardStudentId === student.studentPartnerPublicId;
                const eligibleCount = student.rewards.filter(reward => reward.status === "eligible").length;
                const issuedCount = student.rewards.filter(reward => reward.status === "issued").length;
                const studentRow = <tr key={`student:${student.studentPartnerPublicId}`} className="hover:bg-slate-50/70">
                  <td title={formatDate(student.joinedAt)} className="whitespace-nowrap px-0.5 py-2 font-mono text-[9px] text-slate-600 sm:px-2 sm:text-[10px]"><span className="sm:hidden">{compactMonthDay(student.joinedAt)}</span><span className="hidden sm:inline">{compactDate(student.joinedAt)}</span></td>
                  <td title={`${student.alias} · ${schoolLevelLabels[student.schoolLevel]}`} className="truncate px-1 py-2 sm:px-2"><span className="block truncate font-semibold">{student.alias}</span><span className="block truncate text-[10px] text-slate-500">{schoolLevelLabels[student.schoolLevel]}{student.annualHighPerformerBadge ? " · 연간 우수자" : ""}</span></td>
                  <td title={visiblePhones[`consumer:${student.studentPartnerPublicId}`] ?? student.contactPhoneMasked} className="overflow-hidden px-1 py-2 sm:px-2"><PartnerPhoneValue maskedPhone={student.contactPhoneMasked} visiblePhone={visiblePhones[`consumer:${student.studentPartnerPublicId}`] ?? null} /></td>
                  <td className="hidden truncate px-2 py-2 font-mono text-[11px] xl:table-cell">{student.referralCode}</td>
                  <td className="hidden truncate px-2 py-2 xl:table-cell">{student.referralPeriod.replace("-", "년 ")}월 · {formatCount(student.referralCount)}명</td>
                  <td className="hidden truncate px-2 py-2 xl:table-cell">지급 가능 {formatCount(eligibleCount)} · 완료 {formatCount(issuedCount)}</td>
                  <td className="px-1 py-2 sm:px-2"><button type="button" aria-expanded={expanded} onClick={() => setExpandedRewardStudentId(current => current === student.studentPartnerPublicId ? null : student.studentPartnerPublicId)} className="inline-flex min-h-7 items-center justify-center border border-slate-300 px-1.5 text-[11px] font-semibold text-slate-700 hover:border-orange-300 hover:text-orange-800">{expanded ? "닫기" : "리워드"}</button></td>
                </tr>;
                if (!expanded) return [studentRow];
                const detailRow = <tr key={`rewards:${student.studentPartnerPublicId}`}><td colSpan={7} className="bg-slate-50/50 px-2 py-2 sm:px-4"><div className="divide-y divide-slate-200">
                  {student.rewards.map(reward => {
                    const key = `${student.studentPartnerPublicId}:${reward.milestone}`;
                    const availableCoupons = eventCoupons.filter(coupon => coupon.originalPriceKrw <= reward.couponValueLimitKrw && coupon.remaining > 0);
                    const selectedCouponPublicId = selectedCouponByReward[key] ?? "";
                    const rewardTone = reward.status === "issued" ? "text-emerald-800" : reward.status === "eligible" ? "text-orange-800" : reward.status === "revoked" ? "text-slate-700" : "text-slate-600";
                    return <div key={key} className="grid min-w-0 gap-2 py-2 sm:grid-cols-[minmax(150px,1fr)_minmax(110px,0.8fr)_minmax(220px,1.4fr)] sm:items-center">
                      <div className="min-w-0"><span className="block truncate font-semibold">{milestoneLabels[reward.milestone]}</span><span className="text-[10px] text-slate-500">{formatKrw(reward.couponValueLimitKrw)} 이하 · 100% 무료</span></div>
                      <div className="min-w-0"><span className={`font-semibold ${rewardTone}`}>{rewardStatusLabels[reward.status]}</span>{reward.couponTitle && <span title={reward.couponTitle} className="ml-1 truncate text-[10px] text-slate-600">{reward.status === "revoked" ? "회수: " : "지급: "}{reward.couponTitle}</span>}</div>
                      <div className="flex min-w-0 flex-wrap items-center gap-1">{reward.status === "issued" ? <button type="button" disabled={studentMutationPending} onClick={() => void changeReward(student.studentPartnerPublicId, reward.milestone, "revoke")} className="inline-flex min-h-7 items-center gap-1 border border-rose-300 px-2 text-[11px] font-semibold text-rose-800 hover:bg-rose-50 disabled:opacity-50">쿠폰 회수</button> : reward.status === "eligible" || reward.status === "revoked" ? <><select aria-label={`${student.alias} ${milestoneLabels[reward.milestone]} 쿠폰 선택`} value={selectedCouponPublicId} onChange={event => setSelectedCouponByReward(current => ({ ...current, [key]: event.target.value }))} disabled={studentCouponOptions.isPending || availableCoupons.length === 0} className="min-h-7 min-w-0 flex-1 border border-slate-300 bg-white px-2 text-[11px] font-semibold text-slate-800 outline-none focus:border-orange-400"><option value="">이벤트 쿠폰 선택</option>{availableCoupons.map(coupon => <option key={coupon.publicId} value={coupon.publicId}>{coupon.title} · {formatKrw(coupon.originalPriceKrw)} · 잔여 {formatCount(coupon.remaining)}</option>)}</select>{availableCoupons.length === 0 && <span className="text-[10px] text-amber-900">적격 쿠폰/잔여 수량 확인 필요</span>}<button type="button" disabled={studentMutationPending || !selectedCouponPublicId} onClick={() => void changeReward(student.studentPartnerPublicId, reward.milestone, "issue", selectedCouponPublicId)} className="inline-flex min-h-7 items-center gap-1 bg-orange-600 px-2 text-[11px] font-semibold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-slate-300"><Gift size={12} />지급</button></> : <span className="text-[11px] text-slate-500">{reward.status === "not_eligible" ? "기준 도달 전" : "상태 확인 중"}</span>}</div>
                    </div>;
                  })}
                </div></td></tr>;
                return [studentRow, detailRow];
              })}
            </tbody>
          </table>
        </div>}
      </section>}
    </Panel>

    {rejectingRow && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setRejectingRow(null); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="partner-reject-title" className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4"><div><h2 id="partner-reject-title" className="text-[20px] font-extrabold text-slate-950">파트너 신청 반려</h2><p className="mt-2 text-[15px] font-semibold text-slate-700">{rejectingRow.partnerName} · 반려 사유는 신청 이력에 기록됩니다.</p></div><button type="button" aria-label="반려 창 닫기" onClick={() => setRejectingRow(null)} className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"><X size={18} /></button></div>
        <label className="mt-5 block text-[15px] font-extrabold text-slate-900">반려 사유 분류<select value={rejectionCategory} onChange={event => setRejectionCategory(event.target.value as (typeof rejectionReasons)[number])} className="mt-2 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-[15px] font-semibold text-slate-900">{rejectionReasons.map(reason => <option key={reason} value={reason}>{reason}</option>)}</select></label>
        <label className="mt-4 block text-[15px] font-extrabold text-slate-900">상세 사유<textarea value={rejectionDetail} onChange={event => setRejectionDetail(event.target.value.slice(0, 260))} rows={4} placeholder="추가 설명이 있으면 입력해 주세요." className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-[15px] font-semibold text-slate-900 outline-none focus:border-orange-400" /></label>
        <div className="mt-5 flex justify-end gap-3"><button type="button" onClick={() => setRejectingRow(null)} className="min-h-11 rounded-lg border border-slate-300 px-4 py-2 text-[15px] font-bold text-slate-800 hover:bg-slate-50">취소</button><button type="button" disabled={rejectApplication.isPending} onClick={() => void rejectPartner()} className="min-h-11 rounded-lg bg-rose-700 px-4 py-2 text-[15px] font-extrabold text-white hover:bg-rose-800 disabled:opacity-50">반려 처리</button></div>
      </section>
    </div>}
  </>;
}
