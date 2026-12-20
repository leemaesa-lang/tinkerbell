import { useMemo, useState } from "react";
import { Plus, Search, TicketPercent, X } from "lucide-react";
import { toast } from "sonner";
import { MockNotice, PageHeading, Panel, StatusPill, formatDate, formatCount } from "@/components/dashboard/Primitives";
import { trpc } from "@/lib/trpc";

const STORE_ID = "550e8400-e29b-41d4-a716-446655440001";
const today = () => new Date().toISOString().slice(0, 10);

export default function CouponsPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("10");
  const [quantity, setQuantity] = useState("50");
  const utils = trpc.useUtils();
  const coupons = trpc.ops.coupons.useQuery(undefined, { refetchInterval: 7000 });
  const create = trpc.business.coupons.create.useMutation();
  const setBusinessStatus = trpc.business.coupons.setStatus.useMutation();
  const setAdminStatus = trpc.ops.setCouponStatus.useMutation();
  const markFreeDistributionSent = trpc.ops.markFreeDistributionSent.useMutation();
  const rows = useMemo(() => (coupons.data ?? []).filter(row => `${row.title} ${row.publicId}`.toLowerCase().includes(search.toLowerCase()) && (filter === "all" || row.status === filter)), [coupons.data, search, filter]);
  const freeDistributionQueue = useMemo(() => (coupons.data ?? []).filter(row => row.couponType === "hq_free" && row.freeDistributionStatus === "pending"), [coupons.data]);

  const toggleStatus = async (couponId: string, status: string) => {
    const next = status === "active" ? "paused" : "active";
    try {
      await setAdminStatus.mutateAsync({ couponPublicId: couponId, status: next });
      await Promise.all([utils.ops.coupons.invalidate(), utils.ops.overview.invalidate()]);
      toast.success(next === "active" ? "쿠폰을 활성화했습니다." : "쿠폰을 중지했습니다.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "쿠폰 상태 변경 실패"); }
  };

  const dispatchFreeCoupon = async (couponId: string) => {
    try {
      await markFreeDistributionSent.mutateAsync({ couponPublicId: couponId });
      await Promise.all([utils.ops.coupons.invalidate(), utils.ops.overview.invalidate(), utils.ops.events.invalidate()]);
      toast.success("관리자 Mock 발송 처리 완료 · 소비자 쿠폰 피드에 공개했습니다.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "무료 발송 처리 실패"); }
  };

  const createCoupon = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim()) return;
    const startsOn = today();
    const endsOn = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    try {
      const created = await create.mutateAsync({ storePublicId: STORE_ID, idempotencyKey: crypto.randomUUID(), title: title.trim(), description: "대시보드에서 생성한 Mock 쿠폰입니다.", couponType: "discount", discountMode: "rate", discountValue: Number(amount), originalPrice: 5000, startsOn, endsOn, quantity: Number(quantity), distributionMultiplier: 3, targetRegions: ["역삼1동"], targetGender: "all", targetAges: [], radiusKm: 5, mediaAssetPublicIds: [] });
      await setBusinessStatus.mutateAsync({ storePublicId: STORE_ID, couponPublicId: created.publicId, status: "active" });
      await Promise.all([utils.ops.coupons.invalidate(), utils.ops.overview.invalidate(), utils.ops.events.invalidate()]);
      toast.success("쿠폰이 Mock 저장소에 등록되었습니다.");
      setTitle(""); setCreateOpen(false);
    } catch (error) { toast.error(error instanceof Error ? error.message : "쿠폰 생성 실패"); }
  };

  return <>
    <PageHeading eyebrow="COUPON OPERATIONS" title="쿠폰 관리" description="사업자에서 발행한 쿠폰과 소비자 수령·사용량이 같은 중앙 레코드로 표시됩니다." action={<button onClick={() => setCreateOpen(true)} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#FF6F0F] px-3.5 text-[11px] font-bold text-white shadow-sm shadow-orange-200 hover:bg-[#E85D04]"><Plus size={14} /> 쿠폰 생성</button>} />
    <MockNotice>대시보드에서 발행한 쿠폰은 사업자 tRPC와 소비자 REST 피드에서 함께 확인할 수 있습니다. 실제 광고 발송이나 결제는 진행하지 않습니다.</MockNotice>
    <Panel title="관리자 무료 발송 대기열" subtitle={`${freeDistributionQueue.length}건 대기 · 관리자 처리 전에는 소비자에게 보이지 않습니다`}>
      {freeDistributionQueue.length === 0 ? <div className="py-8 text-center text-[11px] text-slate-400">승인 대기 중인 무료 발송 쿠폰이 없습니다.</div> : <div className="divide-y divide-slate-100">{freeDistributionQueue.map(row => <article key={row.publicId} className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"><div><div className="text-[11px] font-bold text-slate-800">{row.title}</div><div className="mt-1 text-[9px] text-slate-500">매장 {row.storePublicId.slice(0, 12)}… · 재고 {formatCount(row.remaining)}개 · 전달 목표 {formatCount(row.quantity * row.distributionMultiplier)}건</div><div className="mt-1 text-[9px] font-semibold text-amber-700">사업자 발행 · 관리자 확인 필요</div></div><button type="button" onClick={() => void dispatchFreeCoupon(row.publicId)} disabled={markFreeDistributionSent.isPending || row.status !== "active"} className="h-9 shrink-0 rounded-lg bg-emerald-600 px-3.5 text-[10px] font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">{markFreeDistributionSent.isPending ? "처리 중…" : "관리자 Mock 발송 승인"}</button></article>)}</div>}
      <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-[9px] leading-5 text-amber-800">이 버튼은 관리자 승인 상태와 소비자 피드 노출만 시뮬레이션합니다. 실제 푸시·문자·광고 발송은 수행하지 않습니다.</p>
    </Panel>
    <Panel title="쿠폰 목록" subtitle={`${rows.length}개 표시 · 발행 수량은 Mock 데이터`} action={<div className="flex flex-col gap-2 sm:flex-row"><label className="relative"><Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="쿠폰 검색" className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-[10px] outline-none focus:border-orange-300 sm:w-40" /></label><select value={filter} onChange={event => setFilter(event.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-[10px] font-semibold text-slate-600 outline-none focus:border-orange-300"><option value="all">전체 상태</option><option value="active">활성</option><option value="paused">중지</option><option value="draft">초안</option><option value="ended">종료</option><option value="closed">마감</option></select></div>}>
      {coupons.isPending ? <div className="py-16 text-center text-[12px] text-slate-400">쿠폰을 불러오는 중입니다.</div> : rows.length === 0 ? <div className="py-16 text-center"><TicketPercent size={24} className="mx-auto text-slate-300" /><p className="mt-3 text-[12px] font-semibold text-slate-500">쿠폰이 없습니다.</p></div> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] border-collapse text-left"><thead><tr className="border-b border-slate-100 text-[9px] font-bold uppercase tracking-wide text-slate-400"><th className="px-3 py-3">쿠폰</th><th className="px-3 py-3">상태</th><th className="px-3 py-3">수령 / 발행 목표</th><th className="px-3 py-3">잔여 사용량</th><th className="px-3 py-3">유효 기간</th><th className="px-3 py-3 text-right">동작</th></tr></thead><tbody>{rows.map(row => <tr key={row.publicId} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60"><td className="px-3 py-3.5"><div className="text-[11px] font-bold text-slate-800">{row.title}</div><div className="mt-1 font-mono text-[9px] text-slate-400">{row.publicId.slice(0, 18)}…</div></td><td className="px-3 py-3.5"><StatusPill status={row.status} /></td><td className="px-3 py-3.5"><div className="text-[10px] font-bold text-slate-700">{formatCount(row.issuedCount)} <span className="font-normal text-slate-400">/ {formatCount(row.quantity * row.distributionMultiplier)}</span></div><div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#FF6F0F]" style={{ width: `${Math.min(100, row.issuedCount / Math.max(1, row.quantity * row.distributionMultiplier) * 100)}%` }} /></div></td><td className="px-3 py-3.5 text-[10px] font-semibold text-slate-600">{formatCount(row.remaining)}개</td><td className="px-3 py-3.5 text-[9px] text-slate-500">{formatDate(row.startsOn)} – {formatDate(row.endsOn)}</td><td className="px-3 py-3.5 text-right">{["active", "paused", "draft"].includes(row.status) && <button onClick={() => void toggleStatus(row.publicId, row.status)} disabled={setAdminStatus.isPending} className={`h-8 rounded-lg px-2.5 text-[9px] font-bold disabled:opacity-50 ${row.status === "active" ? "border border-slate-200 bg-white text-slate-500 hover:bg-slate-50" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}>{row.status === "active" ? "일시 중지" : row.status === "paused" ? "재개" : "발행"}</button>}</td></tr>)}</tbody></table></div>}
    </Panel>

    {createOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setCreateOpen(false); }}><form onSubmit={createCoupon} className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6"><div className="flex items-start justify-between"><div><div className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#E85D04]">Mock coupon</div><h2 className="mt-1 text-[18px] font-extrabold">쿠폰 생성</h2><p className="mt-1 text-[10px] text-slate-400">샘플 매장에 테스트 쿠폰을 추가합니다.</p></div><button type="button" onClick={() => setCreateOpen(false)} aria-label="닫기" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={16} /></button></div><label className="mt-5 block text-[10px] font-bold text-slate-600">쿠폰 제목<input required value={title} onChange={event => setTitle(event.target.value)} placeholder="예: 아메리카노 10% 할인" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-[12px] outline-none focus:border-orange-300" /></label><div className="mt-3 grid grid-cols-2 gap-3"><label className="text-[10px] font-bold text-slate-600">할인율 (%)<input type="number" min="1" max="100" value={amount} onChange={event => setAmount(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-[12px] outline-none focus:border-orange-300" /></label><label className="text-[10px] font-bold text-slate-600">수량<input type="number" min="1" value={quantity} onChange={event => setQuantity(event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-[12px] outline-none focus:border-orange-300" /></label></div><div className="mt-4 rounded-lg bg-amber-50 px-3 py-2.5 text-[10px] leading-5 text-amber-800">Mock 상태의 쿠폰만 추가됩니다. 실제 소비자 발송, PG 결제, 정산은 연결되지 않습니다.</div><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setCreateOpen(false)} className="h-9 rounded-lg border border-slate-200 px-3.5 text-[10px] font-bold text-slate-500">취소</button><button type="submit" disabled={create.isPending || setBusinessStatus.isPending} className="h-9 rounded-lg bg-[#FF6F0F] px-4 text-[10px] font-bold text-white hover:bg-[#E85D04] disabled:opacity-50">{create.isPending || setBusinessStatus.isPending ? "등록 중…" : "Mock 쿠폰 등록"}</button></div></form></div>}
  </>;
}
