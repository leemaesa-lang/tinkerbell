import { useMemo, useState, type FormEvent } from "react";
import { Check, Eye, EyeOff, Image as ImageIcon, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import type { CentralAdultCouponReviewItem, CentralAdminPhoneRecord, CentralCouponAgeRestrictionReason } from "../../../../shared/bridge-contracts";
import { formatCount, formatDate, Panel, StatusPill } from "@/components/dashboard/Primitives";
import { trpc } from "@/lib/trpc";

const STOP_REASONS = [
  "성인 업종 쿠폰 내용에 부적절한 요소가 확인되었습니다",
  "미성년자 유해 요소 또는 문구가 확인되었습니다",
  "쿠폰 혜택·이용 조건을 확인할 수 없습니다",
  "기타",
] as const;

function benefitLabel(coupon: CentralAdultCouponReviewItem["coupon"]): string {
  if (coupon.discountMode === "service") return coupon.serviceGift?.trim() || "서비스 제공";
  if (coupon.discountMode === "amount") return `${formatCount(coupon.discountValue)}원 할인`;
  const amount = coupon.originalPrice > 0 ? Math.round(coupon.originalPrice * coupon.discountValue / 100) : 0;
  return amount > 0 ? `${coupon.discountValue}% 할인 · 약 ${formatCount(amount)}원 할인` : `${coupon.discountValue}% 할인`;
}

function discountLabel(coupon: CentralAdultCouponReviewItem["coupon"]): string {
  if (coupon.discountMode === "rate") return `${coupon.discountValue}%`;
  if (coupon.discountMode === "amount") return `${formatCount(coupon.discountValue)}원`;
  return "서비스";
}

function submittedAt(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "일시 정보 없음" : new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function restrictionLabel(reason: CentralCouponAgeRestrictionReason): string {
  const labels: Record<CentralCouponAgeRestrictionReason, string> = {
    adult_store_category: "사업장 성인 업종",
    coupon_adult_only: "쿠폰 성인 전용",
    coupon_minor_restricted: "사업자 미성년자 제외",
    trial_campaign_minor_restricted: "체험단 미성년자 제한",
  };
  return labels[reason];
}

export function AdultCouponApprovalQueue({
  items,
  isPending,
  isError,
  pendingCount,
}: {
  items: CentralAdultCouponReviewItem[];
  isPending: boolean;
  isError: boolean;
  pendingCount: number;
}) {
  const utils = trpc.useUtils();
  const storesQuery = trpc.ops.stores.useQuery(undefined, { refetchInterval: 15000 });
  const phoneAccess = trpc.ops.adminPhoneAccess.useQuery(undefined, { retry: false });
  const revealPhones = trpc.ops.revealPreviewPhoneRecords.useMutation();
  const resolvePostReview = trpc.ops.resolveAdultCouponPostReview.useMutation();
  const [revealedPhones, setRevealedPhones] = useState<Record<string, string>>({});
  const [revealUnavailable, setRevealUnavailable] = useState<Record<string, true>>({});
  const [stopping, setStopping] = useState<CentralAdultCouponReviewItem["coupon"] | null>(null);
  const [stopCategory, setStopCategory] = useState<(typeof STOP_REASONS)[number]>(STOP_REASONS[0]);
  const [stopDetail, setStopDetail] = useState("");
  const storesById = useMemo(() => new Map((storesQuery.data ?? []).map(store => [store.storePublicId, store] as const)), [storesQuery.data]);

  const refresh = async () => {
    await Promise.all([
      utils.ops.adultCouponReviews.invalidate(),
      utils.ops.ageRestrictedCoupons.invalidate(),
      utils.ops.coupons.invalidate(),
      utils.ops.generalCoupons.invalidate(),
      utils.ops.stores.invalidate(),
      utils.ops.overview.invalidate(),
      utils.ops.events.invalidate(),
    ]);
  };

  const togglePhone = async (storePublicId: string) => {
    if (revealedPhones[storePublicId]) {
      setRevealedPhones(current => { const next = { ...current }; delete next[storePublicId]; return next; });
      return;
    }
    try {
      const records: CentralAdminPhoneRecord[] = await revealPhones.mutateAsync();
      const record = records.find(item => item.entityKey === storePublicId && item.ownerApp === "merchant");
      if (!record) {
        setRevealUnavailable(current => ({ ...current, [storePublicId]: true }));
        toast.error("등록된 연락처 원문이 없습니다. 마스킹 값만 확인할 수 있습니다.");
        return;
      }
      setRevealedPhones(current => ({ ...current, [storePublicId]: record.phone }));
      setRevealUnavailable(current => { const next = { ...current }; delete next[storePublicId]; return next; });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "연락처 보기 권한을 확인하지 못했습니다.");
    }
  };

  const clearReview = async (couponPublicId: string) => {
    try {
      await resolvePostReview.mutateAsync({ couponPublicId, decision: "cleared" });
      await refresh();
      toast.success("사후 검토를 완료했습니다.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "사후 검토 처리에 실패했습니다.");
    }
  };

  const submitStop = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!stopping) return;
    const detail = stopDetail.trim();
    if (stopCategory === "기타" && !detail) {
      toast.error("기타 사유를 입력해 주세요.");
      return;
    }
    const reason = `${stopCategory}${detail ? `: ${detail}` : ""}`.slice(0, 300);
    try {
      await resolvePostReview.mutateAsync({ couponPublicId: stopping.publicId, decision: "stopped", reason });
      await refresh();
      toast.success("쿠폰 노출과 기존 쿠폰 사용을 중지하고 보유 소비자에게 안내했습니다.");
      setStopping(null);
      setStopDetail("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "쿠폰 중지 처리에 실패했습니다.");
    }
  };

  const reviewActions = (item: CentralAdultCouponReviewItem) => {
    const { coupon, postLiveReview } = item;
    const canReview = coupon.couponType !== "trial" && postLiveReview?.status === "pending";
    if (!canReview) {
      const label = coupon.couponType === "trial" ? "체험단 운영 · 읽기 전용"
        : postLiveReview?.status === "cleared" ? "사후 검토 완료"
        : postLiveReview?.status === "stopped" ? "관리자 중지"
        : "연령 제한 적용";
      return <span className="text-[13px] font-bold text-slate-600">{label}</span>;
    }
    return <div className="flex flex-wrap items-center gap-2 xl:flex-col xl:items-end">
      <button type="button" onClick={() => void clearReview(coupon.publicId)} disabled={resolvePostReview.isPending} className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-[14px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50"><Check size={15} />검토 완료</button>
      <button type="button" onClick={() => { setStopping(coupon); setStopCategory(STOP_REASONS[0]); setStopDetail(""); }} disabled={resolvePostReview.isPending} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 text-[14px] font-bold text-rose-800 hover:bg-rose-50 disabled:opacity-50"><X size={15} />중지</button>
    </div>;
  };

  return <>
    <Panel title="19세 전용 쿠폰 심사" subtitle={`${items.length}건 분류 · 사후 검토 대기 ${pendingCount}건`}>
      {isPending ? <div className="px-4 py-12 text-center text-[15px] font-semibold text-slate-600">19세 제한 쿠폰을 불러오는 중입니다.</div>
        : isError ? <div role="alert" className="px-4 py-12 text-center text-[15px] font-semibold text-rose-700">쿠폰 분류 정보를 확인할 수 없어 목록을 표시하지 않습니다.</div>
          : storesQuery.isPending ? <div className="px-4 py-12 text-center text-[15px] font-semibold text-slate-600">매장 정보를 불러오는 중입니다.</div>
          : items.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 px-4 py-14 text-center"><ShieldCheck size={30} className="mx-auto text-slate-400" /><p className="mt-3 text-[16px] font-bold text-slate-800">19세 제한 대상으로 분류된 쿠폰이 없습니다.</p></div>
          : <>
            <div className="space-y-3 p-3 xl:hidden">
              {items.map(({ coupon, thumbnailUrl, restrictionReasons, postLiveReview }) => {
                const store = storesById.get(coupon.storePublicId);
                const canReveal = phoneAccess.data?.canReveal === true;
                const revealSourceAvailable = store?.contactStatus === "super_admin_only" && Boolean(store.maskedPhone);
                const visiblePhone = revealedPhones[coupon.storePublicId];
                const phoneLabel = visiblePhone || store?.maskedPhone || "미연동";
                return <article key={coupon.publicId} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="break-words text-[16px] font-extrabold text-slate-900">{coupon.title}</h3><p className="mt-1 break-words text-[14px] font-bold text-slate-700">{coupon.storeName || store?.name || "매장 미연동"}</p><p className="mt-1 text-[13px] font-semibold text-slate-600">대표자: {store?.representativeName || "미연동"}</p></div><StatusPill status={coupon.status} /></div>
                  <div className="mt-3 flex flex-wrap gap-1.5">{restrictionReasons.map(reason => <span key={reason} className="rounded-full bg-rose-50 px-2.5 py-1 text-[12px] font-bold text-rose-800">{restrictionLabel(reason)}</span>)}</div>
                  <div className="mt-3 flex items-start gap-3">{thumbnailUrl ? <img src={thumbnailUrl} alt={`${coupon.title} 쿠폰 썸네일`} className="h-16 w-20 shrink-0 rounded-lg border border-slate-200 object-cover" /> : <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-500"><ImageIcon size={19} /><span className="sr-only">썸네일 미등록</span></div>}<div className="min-w-0 text-[13px] font-semibold text-slate-700"><div className="break-words font-extrabold text-slate-900">{benefitLabel(coupon)}</div><div className="mt-1">할인 기준: {discountLabel(coupon)}{coupon.originalPrice > 0 ? ` · 정상가 ${formatCount(coupon.originalPrice)}원` : ""}</div><div className="mt-1">업종: {store?.storeSubcategoryLabel || store?.category || "미연동"}</div></div></div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3"><div className="min-w-0"><div className="font-mono text-[13px] font-bold text-slate-800">{phoneLabel}</div><button type="button" aria-label={`${coupon.storeName || "매장"} 연락처 ${visiblePhone ? "숨기기" : "보기"}`} disabled={!canReveal || !revealSourceAvailable || revealPhones.isPending} onClick={() => void togglePhone(coupon.storePublicId)} className="mt-1 text-[12px] font-bold text-orange-800 underline disabled:cursor-not-allowed disabled:opacity-50">{visiblePhone ? "번호 숨기기" : "번호 보기"}</button></div><div className="text-right text-[12px] font-semibold text-slate-600">등록 {submittedAt(coupon.createdAt)}</div></div>
                  {postLiveReview ? <p className={`mt-2 text-[12px] font-bold ${postLiveReview.overdue ? "text-rose-700" : "text-slate-600"}`}>사후 검토 기한 {submittedAt(postLiveReview.dueAt)}{postLiveReview.overdue ? " · 지연" : ""}</p> : null}
                  <div className="mt-3 flex justify-end">{reviewActions({ coupon, thumbnailUrl, restrictionReasons, postLiveReview })}</div>
                </article>;
              })}
            </div>
            <div className="hidden xl:block">
              <table className="w-full table-fixed border-collapse text-left">
                <colgroup><col className="w-[16%]" /><col className="w-[10%]" /><col className="w-[20%]" /><col className="w-[8%]" /><col className="w-[8%]" /><col className="w-[18%]" /><col className="w-[10%]" /><col className="w-[10%]" /></colgroup>
                <thead><tr className="border-b-2 border-slate-200 bg-slate-50 text-[13px] font-extrabold text-slate-800"><th className="px-2 py-3">매장 · 대표자</th><th className="px-2 py-3">상태</th><th className="px-2 py-3">쿠폰 · 혜택</th><th className="px-2 py-3">할인</th><th className="px-2 py-3">썸네일</th><th className="px-2 py-3">연령 제한 근거 · 업종</th><th className="px-2 py-3">등록일시</th><th className="px-2 py-3 text-right">관리자 검수</th></tr></thead>
                <tbody>{items.map(({ coupon, thumbnailUrl, restrictionReasons, postLiveReview }, index) => {
                  const store = storesById.get(coupon.storePublicId);
                  const canReveal = phoneAccess.data?.canReveal === true;
                  const revealSourceAvailable = store?.contactStatus === "super_admin_only" && Boolean(store.maskedPhone);
                  const visiblePhone = revealedPhones[coupon.storePublicId];
                  const phoneLabel = visiblePhone || store?.maskedPhone || "미연동";
                  return <tr key={coupon.publicId} className={`border-b border-slate-200 align-top text-[13px] font-semibold text-slate-800 hover:bg-orange-50/30 ${index % 2 === 0 ? "bg-white" : "bg-slate-50/70"}`}>
                    <td className="break-words px-2 py-3"><div className="font-extrabold text-slate-900">{coupon.storeName || store?.name || "매장 미연동"}</div><div className="mt-1 text-[12px] text-slate-600">대표자: {store?.representativeName || "미연동"}</div><div className="mt-1 text-[11px] text-slate-500">{store?.address || "주소 미연동"}</div><div className="mt-2 font-mono text-[12px] font-bold">{phoneLabel}</div><button type="button" disabled={!canReveal || !revealSourceAvailable || revealPhones.isPending} onClick={() => void togglePhone(coupon.storePublicId)} className="mt-1 text-[11px] font-bold text-orange-800 underline disabled:cursor-not-allowed disabled:opacity-50">{visiblePhone ? "번호 숨기기" : "번호 보기"}</button></td>
                    <td className="px-2 py-3"><StatusPill status={coupon.status} />{coupon.couponType === "trial" ? <div className="mt-1 text-[11px] font-bold text-indigo-700">체험단</div> : null}</td>
                    <td className="break-words px-2 py-3"><div className="font-extrabold text-slate-900">{coupon.title}</div><div className="mt-1 text-[12px] text-slate-700">{benefitLabel(coupon)}</div></td>
                    <td className="break-words px-2 py-3">{discountLabel(coupon)}{coupon.originalPrice > 0 ? <div className="mt-1 text-[11px] text-slate-500">정상가 {formatCount(coupon.originalPrice)}원</div> : null}</td>
                    <td className="px-2 py-3">{thumbnailUrl ? <img src={thumbnailUrl} alt={`${coupon.title} 쿠폰 썸네일`} className="h-12 w-16 rounded-lg border border-slate-200 object-cover" /> : <div className="flex h-12 w-16 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-500"><ImageIcon size={16} /><span className="sr-only">썸네일 미등록</span></div>}</td>
                    <td className="break-words px-2 py-3"><div className="flex flex-wrap gap-1">{restrictionReasons.map(reason => <span key={reason} className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-800">{restrictionLabel(reason)}</span>)}</div><div className="mt-1 text-[12px] text-slate-600">{store?.storeSubcategoryLabel || store?.category || "업종 미연동"}</div></td>
                    <td className="break-words px-2 py-3 text-[12px]">{submittedAt(coupon.createdAt)}{postLiveReview ? <div className={postLiveReview.overdue ? "mt-1 text-rose-700" : "mt-1 text-slate-600"}>검토 기한 {submittedAt(postLiveReview.dueAt)}{postLiveReview.overdue ? " · 지연" : ""}</div> : null}</td>
                    <td className="px-2 py-3 text-right">{reviewActions({ coupon, thumbnailUrl, restrictionReasons, postLiveReview })}</td>
                  </tr>;
                })}</tbody>
              </table>
            </div>
          </>}
    </Panel>

    {stopping ? <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setStopping(null); }}><form onSubmit={event => void submitStop(event)} role="dialog" aria-modal="true" aria-labelledby="adult-coupon-stop-title" className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl">
      <div className="flex items-start justify-between gap-4"><div><p className="text-[14px] font-extrabold uppercase tracking-wide text-rose-700">성인 전용 쿠폰 사후 검토</p><h2 id="adult-coupon-stop-title" className="mt-1 text-[22px] font-extrabold text-slate-950">노출·사용 중지</h2><p className="mt-2 text-[15px] font-semibold text-slate-700">{stopping.title} · {stopping.storeName || "매장 미연동"}</p></div><button type="button" onClick={() => setStopping(null)} aria-label="중지 모달 닫기" className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"><X size={18} /></button></div>
      <label className="mt-5 block text-[15px] font-bold text-slate-800">중지 사유<select value={stopCategory} onChange={event => setStopCategory(event.target.value as (typeof STOP_REASONS)[number])} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-[15px] font-semibold text-slate-800">{STOP_REASONS.map(reason => <option key={reason} value={reason}>{reason}</option>)}</select></label>
      <label className="mt-4 block text-[15px] font-bold text-slate-800">상세 설명{stopCategory === "기타" ? " (필수)" : " (선택)"}<textarea value={stopDetail} onChange={event => setStopDetail(event.target.value)} maxLength={240} rows={4} placeholder="관리자 내부 검토 메모" className="mt-2 w-full resize-y rounded-lg border border-slate-300 p-3 text-[15px] font-medium text-slate-800 outline-none focus:border-rose-400" /></label><p className="mt-1 text-right text-[13px] font-semibold text-slate-600">{stopDetail.length}/240자</p>
      <div className="mt-5 flex justify-end gap-3"><button type="button" onClick={() => setStopping(null)} className="h-11 rounded-lg border border-slate-300 px-4 text-[15px] font-bold text-slate-700 hover:bg-slate-50">취소</button><button type="submit" disabled={resolvePostReview.isPending || (stopCategory === "기타" && !stopDetail.trim())} className="h-11 rounded-lg bg-rose-700 px-5 text-[15px] font-bold text-white hover:bg-rose-800 disabled:opacity-50">{resolvePostReview.isPending ? "중지 처리 중" : "중지 확정"}</button></div>
    </form></div> : null}
  </>;
}
