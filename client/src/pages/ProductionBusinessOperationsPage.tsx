import { CalendarDays, CircleDollarSign, LifeBuoy, Store, Users } from "lucide-react";
import { Link } from "wouter";
import { PageHeading, Panel, StatCard, formatCount } from "@/components/dashboard/Primitives";
import { trpc } from "@/lib/trpc";
import ProductionStoreSubscriptionsPanel from "./ProductionStoreSubscriptionsPanel";

export default function ProductionBusinessOperationsPage() {
  const summary = trpc.adminBusiness.summary.useQuery(undefined, { retry: false, refetchInterval: 30_000 });
  const data = summary.data;
  return <>
    <PageHeading title="사업자 운영" />
    {summary.isError && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[15px] font-bold font-bold text-rose-800">사업자 운영 데이터를 불러오지 못했습니다. API·DB 연결을 확인해 주세요. 예시 데이터로 대체하지 않습니다.</div>}
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <StatCard title="사업자 계정" value={data ? formatCount(data.businessAccounts) : "—"} detail="계정 인증 상태 포함" icon={Users} tone="blue" />
      <StatCard title="사업장" value={data ? formatCount(data.stores) : "—"} detail="기본 계정별 1곳, 추가는 승인 한도" icon={Store} tone="orange" />
      <StatCard title="정상 구독" value={data ? formatCount(data.activeSubscriptions) : "—"} detail="사업장 구독 기준" icon={CircleDollarSign} tone="green" />
      <StatCard title="추가 매장 승인 대기" value={data ? formatCount(data.pendingCapacityRequests) : "—"} detail="관리자 결정 필요" icon={Store} tone="violet" />
      <StatCard title="예약 확인 대기" value={data ? formatCount(data.pendingBookings) : "—"} detail="운영 현황" icon={CalendarDays} tone="blue" />
      <StatCard title="사업자 문의" value={data ? formatCount(data.openSupportTickets) : "—"} detail="열림 또는 처리 중" icon={LifeBuoy} tone="orange" />
    </div>
    <Panel title="운영 메뉴" className="mt-5">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {[["/stores", "매장·사업자 심사·추가 매장 승인"], ["/reservations", "예약 상태 확인"], ["/support", "사업자 문의 처리"]].map(([href, label]) => <Link key={href} href={href} className="rounded-xl border border-slate-200 px-4 py-4 text-[15px] font-bold font-bold text-slate-700 hover:border-orange-300 hover:text-orange-700">{label}</Link>)}
      </div>
      <p className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-[15px] font-bold leading-6 text-slate-600">체험단 모집·지원자 심사·선정·방문 관리는 사업자와 소비자가 직접 진행합니다. 관리자 운영 API와 이 화면은 체험단 자료를 조회하거나 상태를 변경하지 않습니다.</p>
    </Panel>
    <div className="mt-5"><ProductionStoreSubscriptionsPanel /></div>
  </>;
}
