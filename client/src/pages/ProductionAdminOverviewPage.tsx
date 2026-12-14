import { Activity, CalendarDays, CircleDollarSign, LifeBuoy, Store, Users } from "lucide-react";
import { Link } from "wouter";
import { PageHeading, Panel, StatCard, formatCount } from "@/components/dashboard/Primitives";
import { trpc } from "@/lib/trpc";
import { isStagingHostForAudience } from "../../../shared/staging-host-policy";

const links = [
  { href: "/business-operations", label: "사업자 운영" },
  { href: "/stores", label: "매장·추가 승인" },
  { href: "/reservations", label: "예약" },
  { href: "/support", label: "사업자 문의" },
];

export default function ProductionAdminOverviewPage() {
  const isStagingAdmin = typeof window !== "undefined" && isStagingHostForAudience(window.location.host, "admin");
  const summary = trpc.adminBusiness.summary.useQuery(undefined, { enabled: !isStagingAdmin, retry: false, refetchInterval: 30_000 });
  const couponSummary = trpc.adminBusiness.couponSummary.useQuery(undefined, { enabled: !isStagingAdmin, retry: false, refetchInterval: 30_000 });
  const staging = trpc.stagingFixtures.adminSummary.useQuery(undefined, { enabled: isStagingAdmin, retry: false, refetchInterval: 30_000 });
  const data = summary.data;
  return <>
    <PageHeading title={isStagingAdmin ? "운영 홈 · 스테이징 Preview" : "운영 홈"} />
    {isStagingAdmin ? <>
      <div className="mb-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-900">로그인 없이 보는 스테이징 읽기 전용 Preview입니다. 아래 지표는 합성 자료이며 실제 청구·정산·회원 데이터가 아니고 운영 시스템에 반영되지 않습니다.</div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="가맹점 · 당월 구독 매출" value={staging.data ? formatCount(staging.data.previewMetrics.monthlySubscriptionStoreCount) : "—"} detail={staging.data ? `${formatCount(staging.data.previewMetrics.monthlySubscriptionStoreCount)}곳 정상 결제 · ₩${staging.data.previewMetrics.monthlySubscriptionRevenueKrw.toLocaleString("ko-KR")} · 월 10,000원` : "Preview 샘플 지표 불러오는 중"} icon={Store} tone="orange" />
        <StatCard title="당월 파트너 정산 총액" value={staging.data ? `₩${staging.data.previewMetrics.monthlyPartnerSettlementTotalKrw.toLocaleString("ko-KR")}` : "—"} detail={staging.data ? `${formatCount(staging.data.previewMetrics.partnerSettlementPaidStoreCount)}곳 파트너 귀속 결제 × 2,000원` : "Preview 샘플 지표 불러오는 중"} icon={CircleDollarSign} tone="green" />
        <StatCard title="당월 쿠폰 사용 완료" value={staging.data ? formatCount(staging.data.previewMetrics.monthlyCouponRedemptions) : "—"} detail="스테이징 Preview 합성 집계" icon={Activity} tone="blue" />
        <StatCard title="누적 소비자 회원" value={staging.data ? formatCount(staging.data.previewMetrics.cumulativeConsumerMemberCount) : "—"} detail="가명 테스트 회원 기준" icon={Users} tone="violet" />
      </div>
    </> : <>
      {summary.isError && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[15px] font-bold text-rose-800">실운영 MariaDB 지표를 불러오지 못했습니다. API·DB 연결과 관리자 권한을 확인해 주세요. 샘플 데이터로 대체하지 않습니다.</div>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard title="사업자 계정" value={data ? formatCount(data.businessAccounts) : "—"} detail="MariaDB 등록 계정" icon={Users} tone="blue" />
        <StatCard title="사업장" value={data ? formatCount(data.stores) : "—"} detail="등록된 매장" icon={Store} tone="orange" />
        <StatCard title="정상 구독" value={data ? formatCount(data.activeSubscriptions) : "—"} detail="매장 구독 상태 active" icon={CircleDollarSign} tone="green" />
        <StatCard title="추가 매장 승인 대기" value={data ? formatCount(data.pendingCapacityRequests) : "—"} detail="기본 한도 1곳 초과 요청" icon={Activity} tone="violet" />
        <StatCard title="예약 확인 대기" value={data ? formatCount(data.pendingBookings) : "—"} detail="사업자 예약 상태 pending" icon={CalendarDays} tone="blue" />
        <StatCard title="미처리 사업자 문의" value={data ? formatCount(data.openSupportTickets) : "—"} detail="열림 또는 처리 중" icon={LifeBuoy} tone="orange" />
      </div>
      <Panel title="사업자앱 쿠폰 발급·사용 · 누적 합계" subtitle="클레임 기록과 실제 사용완료 기록을 분리 집계" className="mt-5">
        {couponSummary.isPending ? <p className="py-5 text-center text-sm font-semibold text-slate-500">관리자 권한으로 쿠폰 합계를 조회하고 있습니다…</p>
        : couponSummary.isError ? <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-800">쿠폰 발급·사용 합계를 조회하지 못했습니다. 관리자 권한, API·DB 연결을 확인해 주세요. 오류를 0건으로 대체하지 않습니다.</p>
        : couponSummary.data ? <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "누적 발급 클레임", value: couponSummary.data.totalClaimCount },
            { label: "사용 대기 · available", value: couponSummary.data.availableClaimCount },
            { label: "사용완료 상태 · redeemed", value: couponSummary.data.redeemedClaimCount },
            { label: "만료 · expired", value: couponSummary.data.expiredClaimCount },
            { label: "종료 · closed", value: couponSummary.data.closedClaimCount },
            { label: "반환 · returned", value: couponSummary.data.returnedClaimCount },
            { label: "실제 사용완료 기록", value: couponSummary.data.completedRedemptionCount },
          ].map(item => <div key={item.label} className="rounded-xl bg-slate-50 p-3"><span className="block text-sm font-semibold text-slate-500">{item.label}</span><strong className="mt-1 block text-xl text-slate-900">{formatCount(item.value)}건</strong></div>)}
        </div>
        : <p role="alert" className="rounded-lg bg-amber-50 p-4 text-sm font-bold text-amber-900">합계 응답이 없어 표시할 수 없습니다. 0건으로 대체하지 않습니다.</p>}
        <p className="mt-4 text-xs leading-5 text-slate-500">기준: business_coupon_claims 전체 상태별 행 수와 business_coupon_redemptions의 완료 기록 수입니다. 누적 합계이며 매장·쿠폰·소비자별 정보, 개인정보 및 금액은 반환하지 않습니다. 스테이징 Preview에서는 이 실운영 query를 호출하지 않습니다.</p>
      </Panel>
    </>}
    {isStagingAdmin && <Panel title="외부 스테이징 테스트 데이터" className="mt-5">
      {staging.isError ? <p role="status" className="text-sm text-rose-700">테스트 데이터 요약을 불러오지 못했습니다.</p> : <>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3"><span className="block text-xs font-semibold text-slate-500">총 기록</span><strong className="mt-1 block text-xl text-slate-900">{staging.data ? formatCount(staging.data.totalRecords) : "—"}</strong></div>
          <div className="rounded-xl bg-slate-50 p-3"><span className="block text-xs font-semibold text-slate-500">행정동</span><strong className="mt-1 block text-xl text-slate-900">{staging.data ? formatCount(staging.data.regionCount) : "—"}</strong></div>
          <div className="rounded-xl bg-slate-50 p-3"><span className="block text-xs font-semibold text-slate-500">결제 시나리오</span><strong className="mt-1 block text-xl text-slate-900">{staging.data ? formatCount(staging.data.paymentScenarioCount) : "—"}</strong></div>
          <div className="rounded-xl bg-slate-50 p-3"><span className="block text-xs font-semibold text-slate-500">최근 묶음</span><strong className="mt-1 block truncate text-xl text-slate-900">{staging.data?.batches[0]?.version ?? "—"}</strong></div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {(staging.data?.breakdown ?? []).map(row => <span key={row.type} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700">{row.type}: {formatCount(row.total)}</span>)}
        </div>
      </>}
    </Panel>}
    <Panel title={isStagingAdmin ? "읽기 전용 안내" : "사업자 운영 바로가기"} className="mt-5">
      {isStagingAdmin
        ? <p className="text-sm font-semibold leading-6 text-slate-600">스테이징에서는 이 운영 홈의 요약 정보만 확인할 수 있습니다. 변경·정산·회원 관리 메뉴는 로그인/권한 검사가 적용됩니다.</p>
        : <div className="flex flex-wrap gap-2">{links.map(item => <Link key={item.href} href={item.href} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[15px] font-bold font-bold text-slate-700 hover:border-orange-300 hover:text-orange-700">{item.label}</Link>)}</div>}
    </Panel>
  </>;
}
