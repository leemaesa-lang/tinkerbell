import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Activity, CalendarDays, LayoutDashboard, Monitor, RadioTower, Store, TicketPercent } from "lucide-react";

const navItems = [
  { href: "/", label: "통합 미리보기", icon: Monitor },
  { href: "/overview", label: "운영 현황", icon: LayoutDashboard },
  { href: "/integrations", label: "연동 테스트", icon: RadioTower },
  { href: "/events", label: "이벤트 큐", icon: Activity },
  { href: "/stores", label: "매장 관리", icon: Store },
  { href: "/coupons", label: "쿠폰 관리", icon: TicketPercent },
  { href: "/reservations", label: "예약 관리", icon: CalendarDays },
];

function Brand() {
  return (
    <div className="flex items-center gap-3 px-5 py-5">
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 ring-1 ring-orange-100">
        <img src="/tinkerbell-mark.svg" alt="" className="h-7 w-7 object-contain" />
      </div>
      <div className="min-w-0">
        <div className="text-[15px] font-extrabold tracking-tight text-slate-900">팅커벨 운영</div>
        <div className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Bridge Console</div>
      </div>
    </div>
  );
}

function NavLink({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof LayoutDashboard; active: boolean }) {
  return (
    <Link href={href} className={`group flex items-center gap-3 rounded-xl px-3.5 py-3 text-[13px] font-semibold transition-colors ${active ? "bg-orange-50 text-[#E85D04]" : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}>
      <Icon size={18} strokeWidth={active ? 2.4 : 1.9} className={active ? "text-[#FF6F0F]" : "text-slate-400 group-hover:text-slate-600"} />
      <span>{label}</span>
      {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#FF6F0F]" />}
    </Link>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const isPreviewWorkspace = location === "/";
  const path = location === "/" ? "/" : `/${location.split("/").filter(Boolean)[0]}`;
  const title = navItems.find(item => item.href === path)?.label ?? "운영 현황";
  const timeLabel = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "short" }).format(new Date());

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900">
      {!isPreviewWorkspace && (
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-slate-200/80 bg-white lg:flex">
          <Brand />
          <div className="mx-5 mb-4 rounded-xl border border-orange-100 bg-orange-50/80 px-3 py-2.5">
            <div className="flex items-center gap-2 text-[11px] font-bold text-[#C74F09]"><span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-50" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#FF6F0F]" /></span> CENTRAL MOCK API</div>
            <p className="mt-1 text-[10px] leading-4 text-orange-800/70">테스트 데이터 전용 · 재시작 시 초기화</p>
          </div>
          <nav className="flex-1 space-y-1 px-3">
            <div className="mb-2 px-3 pt-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">운영 메뉴</div>
            {navItems.map(item => <NavLink key={item.href} {...item} active={path === item.href} />)}
          </nav>
          <div className="m-4 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3.5">
            <div className="flex items-center gap-2 text-[11px] font-bold text-slate-600"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Mock 환경 활성</div>
            <p className="mt-1.5 text-[10px] leading-4 text-slate-400">실 결제·문자·송금은 연결하지 않습니다.</p>
          </div>
        </aside>
      )}

      <div className={isPreviewWorkspace ? "min-h-screen" : "min-h-screen lg:pl-[248px]"}>
        {!isPreviewWorkspace && (
          <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-7 lg:px-9">
            <div className="flex items-center gap-3 lg:hidden"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50"><img src="/tinkerbell-mark.svg" alt="" className="h-6 w-6 object-contain" /></div><span className="text-sm font-extrabold">팅커벨 운영</span></div>
            <div className="hidden text-[12px] font-medium text-slate-400 lg:block">운영 콘솔 <span className="mx-2 text-slate-300">/</span><span className="font-semibold text-slate-700">{title}</span></div>
            <div className="ml-auto flex items-center gap-2.5 sm:gap-4">
              <span className="hidden text-[11px] font-medium text-slate-400 sm:inline">{timeLabel}</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-100 bg-orange-50 px-2.5 py-1.5 text-[10px] font-bold tracking-wide text-[#C74F09]"><span className="h-1.5 w-1.5 rounded-full bg-[#FF6F0F]" /> MOCK ONLY</span>
            </div>
          </header>
        )}
        <main className={isPreviewWorkspace ? "w-full p-0" : "mx-auto w-full max-w-[1440px] px-4 pb-28 pt-6 sm:px-7 sm:pt-8 lg:px-9 lg:pb-12"}>{children}</main>
      </div>

      {!isPreviewWorkspace && (
        <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-slate-200 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] pt-1 backdrop-blur-xl lg:hidden">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = path === href;
            return <Link key={href} href={href} className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 py-2 text-[9px] font-semibold ${active ? "text-[#E85D04]" : "text-slate-400"}`}><Icon size={18} strokeWidth={active ? 2.4 : 1.8} /><span className="truncate">{label}</span></Link>;
          })}
        </nav>
      )}
    </div>
  );
}
