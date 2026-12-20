import { useMemo, useState } from "react";
import { Search, Store, ToggleLeft, ToggleRight } from "lucide-react";
import { toast } from "sonner";
import { MockNotice, PageHeading, Panel, StatusPill, formatDateTime } from "@/components/dashboard/Primitives";
import { trpc } from "@/lib/trpc";

export default function StoresPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const utils = trpc.useUtils();
  const stores = trpc.ops.stores.useQuery(undefined, { refetchInterval: 10000 });
  const update = trpc.ops.setStoreStatus.useMutation({ onSuccess: () => { void utils.ops.stores.invalidate(); void utils.ops.overview.invalidate(); toast.success("Mock 매장 상태를 변경했습니다."); }, onError: error => toast.error(error.message) });
  const rows = useMemo(() => (stores.data ?? []).filter(row => {
    const matchesSearch = `${row.name} ${row.category} ${row.district} ${row.address}`.toLowerCase().includes(search.toLowerCase());
    return matchesSearch && (filter === "all" || row.status === filter);
  }), [stores.data, search, filter]);

  return <>
    <PageHeading eyebrow="MERCHANT OPERATIONS" title="매장 관리" description="중앙 Mock에 등록된 매장 상태와 기본 정보를 확인합니다." action={<span className="rounded-lg bg-white px-3 py-2 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200">총 {stores.data?.length ?? 0}개</span>} />
    <MockNotice>상태 변경은 중앙 Mock 데이터만 변경합니다. 실제 사업자 계정·인증 상태에는 영향을 주지 않습니다.</MockNotice>
    <Panel title="매장 목록" subtitle="사업자 앱 tRPC에서 사용되는 매장 ID도 표시합니다." action={<div className="flex flex-col gap-2 sm:flex-row"><label className="relative"><Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="매장·지역 검색" className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-[10px] outline-none transition focus:border-orange-300 sm:w-44" /></label><select value={filter} onChange={event => setFilter(event.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-[10px] font-semibold text-slate-600 outline-none focus:border-orange-300"><option value="all">전체 상태</option><option value="active">운영 중</option><option value="paused">중지</option></select></div>}>
      {stores.isPending ? <div className="py-16 text-center text-[12px] text-slate-400">매장 데이터를 불러오는 중입니다.</div> : rows.length === 0 ? <div className="py-16 text-center"><Store size={24} className="mx-auto text-slate-300" /><p className="mt-3 text-[12px] font-semibold text-slate-500">검색 결과가 없습니다.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[720px] border-collapse text-left"><thead><tr className="border-b border-slate-100 text-[9px] font-bold uppercase tracking-wide text-slate-400"><th className="px-3 py-3">매장</th><th className="px-3 py-3">지역 · 업종</th><th className="px-3 py-3">운영 상태</th><th className="px-3 py-3">Mock ID</th><th className="px-3 py-3">마지막 변경</th><th className="px-3 py-3 text-right">동작</th></tr></thead><tbody>{rows.map(row => <tr key={row.publicId} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60"><td className="px-3 py-3.5"><div className="text-[11px] font-bold text-slate-800">{row.name}</div><div className="mt-1 text-[9px] text-slate-400">{row.address}</div></td><td className="px-3 py-3.5"><div className="text-[10px] font-semibold text-slate-600">{row.district}</div><div className="mt-1 text-[9px] text-slate-400">{row.category}</div></td><td className="px-3 py-3.5"><StatusPill status={row.status} /></td><td className="px-3 py-3.5 font-mono text-[9px] text-slate-400">{row.publicId}</td><td className="px-3 py-3.5 text-[9px] text-slate-500">{formatDateTime(row.updatedAt)}</td><td className="px-3 py-3.5 text-right"><button onClick={() => update.mutate({ storePublicId: row.publicId, status: row.status === "active" ? "paused" : "active" })} disabled={update.isPending} className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[9px] font-bold transition disabled:opacity-50 ${row.status === "active" ? "border border-slate-200 bg-white text-slate-500 hover:bg-slate-50" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}>{row.status === "active" ? <><ToggleRight size={13} />중지</> : <><ToggleLeft size={13} />운영 재개</>}</button></td></tr>)}</tbody></table></div>}
    </Panel>
  </>;
}
