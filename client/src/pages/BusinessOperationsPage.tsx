import { Building2, Store, TicketPercent } from "lucide-react";
import { Link } from "wouter";
import { PageHeading, Panel, StatCard, StatusPill, formatCount, formatDateTime } from "@/components/dashboard/Primitives";
import { trpc } from "@/lib/trpc";

export default function BusinessOperationsPage() {
  const stores = trpc.ops.stores.useQuery(undefined, { refetchInterval: 10_000, retry: false });
  const coupons = trpc.ops.coupons.useQuery(undefined, { refetchInterval: 10_000, retry: false });
  const storeRows = stores.data ?? [];
  const couponRows = coupons.data ?? [];
  const activeStores = storeRows.filter(store => store.status === "active").length;
  const couponsByStore = new Map<string, number>();
  couponRows.forEach(coupon => couponsByStore.set(coupon.storePublicId, (couponsByStore.get(coupon.storePublicId) ?? 0) + 1));
  return <>
    <PageHeading title="사업자 운영" />
    <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <StatCard title="사업장" value={stores.isPending ? "—" : formatCount(storeRows.length)} detail="Preview 데이터" icon={Store} tone="orange" />
      <StatCard title="운영 중 매장" value={stores.isPending ? "—" : formatCount(activeStores)} detail="Preview 상태 기준" icon={Building2} tone="green" />
      <StatCard title="쿠폰" value={coupons.isPending ? "—" : formatCount(couponRows.length)} detail="사업자 쿠폰 Mock" icon={TicketPercent} tone="blue" />
    </div>
    <Panel title="Preview 사업장" subtitle={`총 ${formatCount(storeRows.length)}곳`}>
      <p className="mb-4 text-sm leading-6 text-slate-600">이 개발 미리보기는 합성 사업장 데이터만 사용합니다. 체험단 모집·지원자 심사·선정은 사업자와 소비자가 직접 진행하며 관리자 화면에는 노출하지 않습니다. 실운영 매장 관리는 운영 메뉴에서 처리합니다.</p>
      {stores.isError || coupons.isError ? <p role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-800">Preview 사업자 데이터를 불러오지 못했습니다.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm"><thead className="border-b text-xs text-slate-500"><tr><th className="px-3 py-3">사업장</th><th className="px-3 py-3">사업자 계정</th><th className="px-3 py-3">업종·행정동</th><th className="px-3 py-3">쿠폰 수</th><th className="px-3 py-3">상태</th><th className="px-3 py-3">등록</th></tr></thead><tbody className="divide-y divide-slate-100">{storeRows.map(store => <tr key={store.storePublicId}><td className="px-3 py-3 font-bold">{store.name}</td><td className="px-3 py-3">{store.businessAccountLabel}</td><td className="px-3 py-3">{store.category}<div className="text-xs text-slate-500">{store.district}</div></td><td className="px-3 py-3">{couponsByStore.get(store.storePublicId) ?? 0}</td><td className="px-3 py-3"><StatusPill status={store.status} /></td><td className="px-3 py-3 text-xs text-slate-500">{formatDateTime(store.createdAt)}</td></tr>)}{storeRows.length === 0 && <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-500">Preview 사업장이 없습니다.</td></tr>}</tbody></table></div>}
      <div className="mt-4 flex flex-wrap gap-2"><Link href="/stores" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:border-orange-300 hover:text-orange-700">사업장 관리</Link><Link href="/coupons" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:border-orange-300 hover:text-orange-700">쿠폰 관리</Link><Link href="/reservations" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:border-orange-300 hover:text-orange-700">예약 관리</Link></div>
    </Panel>
  </>;
}
