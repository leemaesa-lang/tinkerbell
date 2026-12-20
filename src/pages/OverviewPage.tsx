import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, CalendarClock, CheckCircle2, CircleDollarSign, Store, TicketPercent, Users } from "lucide-react";
import { Link } from "wouter";
import { Panel, PageHeading, StatCard, StatusPill, formatDateTime, formatCount } from "@/components/dashboard/Primitives";
import { trpc } from "@/lib/trpc";

export default function OverviewPage() {
  const overview = trpc.ops.overview.useQuery(undefined, { refetchInterval: 5000 });
  const events = trpc.ops.events.useQuery({ limit: 6 }, { refetchInterval: 5000 });
  const stats = overview.data?.stats;
  const connections = overview.data?.connections;
  const rows = events.data ?? [];
  const loading = overview.isPending;

  return <>
    <PageHeading eyebrow="TINKERBELL · OPERATIONS" title="운영 현황" description="소비자 앱과 사업자 앱을 함께 보며 Mock 데이터 흐름을 확인합니다." action={<Link href="/integrations" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#FF6F0F] px-4 text-[12px] font-bold text-white shadow-sm shadow-orange-200 transition hover:bg-[#E85D04]">연동 테스트 실행 <ArrowRight size={15} /></Link>} />

    <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-6">
      <StatCard title="연결 매장" value={loading ? "—" : formatCount(stats?.activeStores ?? 0)} detail={`${formatCount(stats?.stores ?? 0)}개 등록 · Mock 데이터`} icon={Store} tone="orange" />
      <StatCard title="활성 쿠폰" value={loading ? "—" : formatCount(stats?.activeCoupons ?? 0)} detail={`전체 ${formatCount(stats?.coupons ?? 0)}개 쿠폰`} icon={TicketPercent} tone="blue" />
      <StatCard title="대기 예약" value={loading ? "—" : formatCount(stats?.pendingReservations ?? 0)} detail={`전체 ${formatCount(stats?.reservations ?? 0)}건 예약`} icon={CalendarClock} tone="violet" />
      <StatCard title="처리 대기 이벤트" value={loading ? "—" : formatCount(stats?.queuedEvents ?? 0)} detail={`${formatCount(stats?.claims ?? 0)}건 수령 · ${formatCount(stats?.redemptions ?? 0)}건 사용 기록`} icon={Activity} tone="green" />
      <StatCard title="Mock 결제 요청" value={loading ? "—" : formatCount(stats?.mockPayments ?? 0)} detail="실제 청구 없음" icon={CircleDollarSign} tone="orange" />
      <StatCard title="파트너 신청" value={loading ? "—" : formatCount(stats?.partnerApplications ?? 0)} detail="개인·계좌정보 마스킹" icon={Users} tone="blue" />
    </div>

    <div className="mb-5 grid gap-4 xl:grid-cols-[1.4fr_0.8fr]">
      <Panel title="앱 연결 상태" subtitle="프로토콜별 요청이 중앙 Mock 서버에 도달하는지 표시합니다." action={<Link href="/integrations" className="text-[10px] font-bold text-[#E85D04] hover:underline">연결 진단 <ArrowRight size={12} className="ml-1 inline" /></Link>}>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { key: "consumerRest", title: "소비자 앱", protocol: "REST API", path: "/api/v1/*", tone: "from-orange-50 to-white", icon: Users },
            { key: "consumerTrpc", title: "소비자 앱", protocol: "tRPC Mock", path: "/api/trpc/integration.*", tone: "from-amber-50 to-white", icon: CircleDollarSign },
            { key: "businessTrpc", title: "사업자 앱", protocol: "tRPC", path: "/api/trpc/business.*", tone: "from-blue-50 to-white", icon: Store },
            { key: "businessRest", title: "사업자 데이터", protocol: "REST API", path: "/api/v1/business/*", tone: "from-violet-50 to-white", icon: TicketPercent },
          ].map(item => {
            const connection = connections?.[item.key as keyof typeof connections];
            const Icon = item.icon;
            return <div key={item.key} className={`rounded-xl border border-slate-100 bg-gradient-to-br ${item.tone} p-4`}>
              <div className="flex items-start justify-between"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-600 shadow-sm"><Icon size={17} /></span><StatusPill status={connection?.status ?? "waiting"} label={connection?.lastSeen ? "요청 확인됨" : "요청 대기"} /></div>
              <div className="mt-4 text-[12px] font-bold text-slate-800">{item.title} <span className="ml-1 text-[10px] font-semibold text-slate-400">{item.protocol}</span></div>
              <div className="mt-1 font-mono text-[9px] text-slate-400">{item.path}</div>
              <div className="mt-3 flex items-center justify-between text-[10px] text-slate-500"><span>{connection?.requestCount ?? 0}회 호출</span><span>{formatDateTime(connection?.lastSeen)}</span></div>
            </div>;
          })}
        </div>
      </Panel>
      <Panel title="데이터 브리지" subtitle="양쪽 앱이 같은 Mock 레코드를 공유합니다.">
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-3"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-[#E85D04]"><Store size={16} /></span><div className="min-w-0 flex-1"><div className="text-[11px] font-bold">사업자 tRPC</div><div className="text-[9px] text-slate-400">쿠폰·예약 변경</div></div><ArrowDownRight size={15} className="text-slate-300" /></div>
          <div className="relative ml-[26px] h-4 border-l border-dashed border-slate-300" />
          <div className="flex items-center gap-3 rounded-xl border border-orange-100 bg-orange-50/50 px-3 py-3"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#E85D04]"><Activity size={16} /></span><div className="min-w-0 flex-1"><div className="text-[11px] font-bold">중앙 Mock 저장소</div><div className="text-[9px] text-slate-500">인메모리 · {stats?.queuedEvents ?? 0}개 대기 이벤트</div></div><CheckCircle2 size={16} className="text-emerald-500" /></div>
          <div className="relative ml-[26px] h-4 border-l border-dashed border-slate-300" />
          <div className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-3"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600"><Users size={16} /></span><div className="min-w-0 flex-1"><div className="text-[11px] font-bold">소비자 REST</div><div className="text-[9px] text-slate-400">쿠폰 피드·지갑·예약</div></div><ArrowUpRight size={15} className="text-slate-300" /></div>
        </div>
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[10px] text-slate-500"><CircleDollarSign size={14} className="text-slate-400" /> 실 결제·문자·정산은 실행하지 않습니다.</div>
      </Panel>
    </div>

    <div className="grid gap-4 xl:grid-cols-[1.4fr_0.8fr]">
      <Panel title="최근 이벤트" subtitle="두 앱과 운영자가 만든 마지막 이벤트" action={<Link href="/events" className="text-[10px] font-bold text-[#E85D04] hover:underline">전체 보기 <ArrowRight size={12} className="ml-1 inline" /></Link>}>
        {rows.length === 0 ? <div className="py-10 text-center text-[12px] text-slate-400">아직 이벤트가 없습니다.</div> : <div className="space-y-1">{rows.map(event => <div key={event.id} className="flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-slate-50"><span className={`h-2 w-2 shrink-0 rounded-full ${event.status === "queued" ? "bg-amber-500" : event.status === "failed" ? "bg-rose-500" : "bg-emerald-500"}`} /><div className="min-w-0 flex-1"><div className="truncate text-[11px] font-semibold text-slate-700">{event.message}</div><div className="mt-1 truncate font-mono text-[9px] text-slate-400">{event.source} · {event.type}</div></div><div className="hidden shrink-0 text-[9px] text-slate-400 sm:block">{formatDateTime(event.createdAt)}</div><StatusPill status={event.status} /></div>)}</div>}
      </Panel>
      <Panel title="서버 저장 범위" subtitle="Mock 환경의 데이터 유지 정책">
        <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-4"><div className="text-[11px] font-bold text-amber-900">휘발성 저장소</div><p className="mt-1.5 text-[10px] leading-5 text-amber-800/80">현재 업무 데이터는 서버 메모리에만 있습니다. 개발 서버나 Preview 프로세스가 재시작되면 샘플 데이터로 초기화됩니다.</p></div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]"><div className="rounded-lg bg-slate-50 p-3"><div className="text-slate-400">저장 방식</div><div className="mt-1 font-bold text-slate-700">인메모리</div></div><div className="rounded-lg bg-slate-50 p-3"><div className="text-slate-400">결제 연결</div><div className="mt-1 font-bold text-slate-700">미연결</div></div></div>
      </Panel>
    </div>
  </>;
}
