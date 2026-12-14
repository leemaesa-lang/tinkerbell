import type { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Activity, Bell, Building2, CalendarDays, ClipboardCheck, CreditCard, Headset, LayoutDashboard, Menu, Monitor, PanelsTopLeft, RadioTower, RotateCcw, ShieldAlert, Store, TicketPercent, UserRound, Users, UsersRound } from "lucide-react";
import { Gift } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { resolveAdminDataMode } from "@/lib/deployment-mode";
const production = resolveAdminDataMode(import.meta.env.DEV, __TINKERBELL_PRODUCTION_API_ENABLED__) === "production";

const navItems = [
  { href: "/", label: "전체 시스템 관제 홈", icon: LayoutDashboard },
  { href: "/ops-overview", label: "오늘 할 일", icon: ClipboardCheck },
  { href: "/coupons", label: "쿠폰 관리", icon: TicketPercent },
  { href: "/charges", label: "충전 관리", icon: CreditCard },
  { href: "/refunds", label: "환불 관리", icon: RotateCcw },
  { href: "/stores", label: "사업장 관리", icon: Store },
  { href: "/users", label: "회원 관리", icon: UsersRound },
  { href: "/popup-ads", label: "팝업 광고 관리", icon: PanelsTopLeft },
  { href: "/community-ops", label: "중고 장터 및 모임 관리", icon: ShieldAlert },
  { href: "/support", label: "고객지원(문의·신고)", icon: Headset },
  { href: "/benefits", label: "혜택 지급 관리", icon: Gift },
  { href: "/partners", label: "영업 파트너 관리", icon: Users },
  { href: "/reservations", label: "예약 관리", icon: CalendarDays },
  { href: "/business-operations", label: "사업자 운영", icon: Building2 },
  { href: "/consumer-activity", label: "소비자 운영", icon: UserRound },
  { href: "/notifications", label: "알림 관리", icon: Bell },
  { href: "/events", label: "이벤트 큐", icon: Activity },
  { href: "/integrations", label: "연동 테스트", icon: RadioTower },
  { href: "/app-previews", label: "통합 미리보기", icon: Monitor },
];

const mobilePrimaryItems = [
  { href: "/", label: "홈", icon: LayoutDashboard },
  { href: "/ops-overview", label: "할 일", icon: ClipboardCheck },
  { href: "/coupons", label: "쿠폰", icon: TicketPercent },
  { href: "/users", label: "회원", icon: UsersRound },
];
const visibleNavItems = production ? navItems.filter(item => item.href !== "/coupons") : navItems;
const visibleMobilePrimaryItems = production
  ? mobilePrimaryItems.map(item => item.href === "/coupons" ? { href: "/business-operations", label: "사업자", icon: Building2 } : item)
  : mobilePrimaryItems;

function Brand() {
  return (
    <div className="flex items-center gap-3 px-5 py-5">
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 ring-1 ring-orange-100">
        <img src="/tinkerbell-mark.svg" alt="" className="h-7 w-7 object-contain" />
      </div>
      <div className="min-w-0">
        <div className="text-[16px] font-extrabold tracking-tight text-slate-900">팅커벨 운영</div>
        <div className="mt-1 text-[15px] font-bold text-slate-700">운영 관리 콘솔</div>
      </div>
    </div>
  );
}

function NavLink({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof LayoutDashboard; active: boolean }) {
  return (
    <Link href={href} className={`group flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-3.5 text-[15px] font-bold transition-colors ${active ? "bg-orange-50 text-[#E85D04]" : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"}`}>
      <Icon size={18} strokeWidth={active ? 2.4 : 1.9} className={active ? "text-[#FF6F0F]" : "text-slate-400 group-hover:text-slate-600"} />
      <span>{label}</span>
      {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#FF6F0F]" />}
    </Link>
  );
}

export default function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const cleanLocation = location.split("?")[0].replace(/\/+$/, "") || "/";
  const basePath = `/${cleanLocation.split("/").filter(Boolean)[0] ?? ""}`;
  const path = cleanLocation === "/admin" || cleanLocation === "/overview" ? "/" : cleanLocation;
  const title = visibleNavItems.find(item => item.href === path)?.label ?? visibleNavItems.find(item => item.href === basePath)?.label ?? "전체 시스템 관제 홈";
  const timeLabel = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long", day: "numeric", weekday: "short" }).format(new Date());
  const compactPreview = !production && (path === "/" || path === "/app-previews");

  return (
    <div className={`dashboard-shell ${compactPreview ? "h-[100dvh] min-h-0 overflow-x-hidden" : "min-h-screen"} bg-[#F7F8FA] text-slate-900`}>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-slate-200/80 bg-white lg:flex">
        <Brand />
        <nav aria-label="운영 메뉴" className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-3">
          <div className="mb-2 px-3 pt-2 text-[15px] font-bold text-slate-700">운영 메뉴</div>
          {visibleNavItems.map(item => <NavLink key={item.href} {...item} active={path === item.href} />)}
        </nav>
      </aside>

      <div className={`${compactPreview ? "flex h-[100dvh] min-h-0 flex-col" : "min-h-screen"} min-w-0 lg:pl-[248px]`}>
        <header className={compactPreview ? "hidden" : "sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-7 lg:px-9"}>
          <div className="flex min-w-0 items-center gap-2 lg:hidden"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50"><img src="/tinkerbell-mark.svg" alt="" className="h-6 w-6 object-contain" /></div><span className="shrink-0 text-[15px] font-extrabold">팅커벨</span><span className="max-w-[150px] truncate border-l border-slate-200 pl-2 text-[15px] font-bold text-slate-700">{title}</span></div>
          <div className="hidden text-[15px] font-semibold text-slate-700 lg:block">운영 콘솔 <span className="mx-2 text-slate-500">/</span><span className="font-bold text-slate-900">{title}</span></div>
          <div className="ml-auto flex items-center gap-2.5 sm:gap-4">
            <span className="hidden text-[15px] font-bold text-slate-700 sm:inline">{timeLabel}</span>
          </div>
        </header>
        <main className={compactPreview ? "flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto p-0" : "w-full min-w-0 px-4 pb-28 pt-6 sm:px-7 sm:pt-8 lg:px-9 lg:pb-12"}>{children}</main>
      </div>

      <nav aria-label="관리 메뉴" className={compactPreview ? "hidden" : "fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] pt-1 backdrop-blur-xl lg:hidden"}>
        {visibleMobilePrimaryItems.map(({ href, label, icon: Icon }) => {
          const active = path === href;
          return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex min-w-0 min-h-14 flex-col items-center justify-center gap-1 py-1.5 text-[15px] font-bold ${active ? "text-[#E85D04]" : "text-slate-700"}`}><Icon size={19} strokeWidth={active ? 2.4 : 1.8} /><span className="max-w-full truncate whitespace-nowrap">{label}</span></Link>;
        })}
        <Sheet>
          <SheetTrigger asChild>
            <button type="button" aria-label="전체 운영 메뉴 열기" className="flex min-w-0 min-h-14 flex-col items-center justify-center gap-1 py-1.5 text-[15px] font-bold text-slate-700"><Menu size={19} /><span className="whitespace-nowrap">전체</span></button>
          </SheetTrigger>
          <SheetContent side="bottom" aria-describedby="mobile-admin-menu-description" className="max-h-[82dvh] gap-0 overflow-hidden rounded-t-3xl bg-white p-0 pb-[env(safe-area-inset-bottom)]">
            <SheetHeader className="border-b border-slate-200 px-5 py-4 pr-14">
              <SheetTitle className="text-[18px] font-extrabold text-slate-900">전체 운영 메뉴</SheetTitle>
              <SheetDescription id="mobile-admin-menu-description" className="text-[15px] font-semibold text-slate-600">모든 관리자 화면으로 이동합니다.</SheetDescription>
            </SheetHeader>
            <div className="grid min-h-0 grid-cols-2 gap-2 overflow-y-auto p-3 pb-5">
              {visibleNavItems.map(({ href, label, icon: Icon }) => {
                const active = path === href;
                return <SheetClose asChild key={href}><Link href={href} aria-current={active ? "page" : undefined} className={`flex min-h-12 min-w-0 items-center gap-2 rounded-xl border px-3 py-2 text-[15px] font-bold ${active ? "border-orange-200 bg-orange-50 text-[#C74F09]" : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"}`}><Icon size={17} className="shrink-0" /><span className="truncate">{label}</span></Link></SheetClose>;
              })}
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </div>
  );
}
