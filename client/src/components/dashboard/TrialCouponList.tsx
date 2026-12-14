import type { CentralCouponRecord } from "../../../../shared/bridge-contracts";
import { formatCount, formatDate, Panel, StatusPill } from "@/components/dashboard/Primitives";

function benefitLabel(coupon: CentralCouponRecord): string {
  if (coupon.discountMode === "service") return coupon.serviceGift?.trim() || "체험 서비스";
  if (coupon.discountMode === "amount") return `${formatCount(coupon.discountValue)}원 할인`;
  return `${coupon.discountValue}% 할인`;
}

function TrialCouponSummary({ coupon }: { coupon: CentralCouponRecord }) {
  return <>
    <div className="min-w-0">
      <div className="break-words text-[15px] font-extrabold text-slate-900">{coupon.title}</div>
      <div className="mt-1 break-words text-[13px] font-semibold text-slate-600">{coupon.storeName || "사업장 미연동"}</div>
    </div>
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <StatusPill status={coupon.status} />
      <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[13px] font-bold text-orange-800">{benefitLabel(coupon)}</span>
    </div>
    <div className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
      <div className="rounded-lg bg-slate-50 px-3 py-2">
        <div className="font-semibold text-slate-500">발급 / 기본 수량</div>
        <div className="mt-0.5 font-extrabold text-slate-900">{formatCount(coupon.issuedCount)} / {formatCount(coupon.quantity)}</div>
      </div>
      <div className="rounded-lg bg-slate-50 px-3 py-2">
        <div className="font-semibold text-slate-500">유효 기간</div>
        <div className="mt-0.5 font-extrabold text-slate-900">{formatDate(coupon.startsOn)} – {formatDate(coupon.endsOn)}</div>
      </div>
    </div>
  </>;
}

export function TrialCouponList({
  coupons,
  isPending,
  isError,
}: {
  coupons: CentralCouponRecord[];
  isPending: boolean;
  isError: boolean;
}) {
  return <Panel title="체험단 쿠폰" subtitle={`${coupons.length}건`}>
    {isPending ? <div className="px-4 py-12 text-center text-[15px] font-semibold text-slate-600">체험단 쿠폰을 불러오는 중입니다.</div>
      : isError ? <div className="px-4 py-12 text-center text-[15px] font-semibold text-rose-700">체험단 쿠폰 정보를 불러오지 못했습니다.</div>
        : coupons.length === 0 ? <div className="px-4 py-14 text-center text-[15px] font-semibold text-slate-600">표시할 체험단 쿠폰이 없습니다.</div>
          : <>
            <div className="space-y-3 p-3 md:hidden">
              {coupons.map(coupon => <article key={coupon.publicId} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <TrialCouponSummary coupon={coupon} />
              </article>)}
            </div>
            <div className="hidden md:block">
              <table className="w-full table-fixed border-collapse text-left text-[14px]">
                <colgroup><col className="w-[24%]" /><col className="w-[18%]" /><col className="w-[12%]" /><col className="w-[14%]" /><col className="w-[24%]" /><col className="w-[8%]" /></colgroup>
                <thead><tr className="border-b-2 border-slate-200 bg-slate-50 text-[13px] font-extrabold text-slate-700">
                  <th className="px-3 py-3">쿠폰 · 사업장</th><th className="px-3 py-3">혜택</th><th className="px-3 py-3">상태</th><th className="px-3 py-3">발급 / 기본 수량</th><th className="px-3 py-3">유효 기간</th><th className="px-3 py-3">등록일</th>
                </tr></thead>
                <tbody>{coupons.map((coupon, index) => <tr key={coupon.publicId} className={`border-b border-slate-200 align-top text-slate-800 ${index % 2 === 0 ? "bg-white" : "bg-slate-50/70"}`}>
                  <td className="px-3 py-3"><div className="break-words font-extrabold text-slate-900">{coupon.title}</div><div className="mt-1 break-words text-[13px] font-semibold text-slate-600">{coupon.storeName || "사업장 미연동"}</div></td>
                  <td className="break-words px-3 py-3 font-semibold">{benefitLabel(coupon)}</td>
                  <td className="px-3 py-3"><StatusPill status={coupon.status} /></td>
                  <td className="break-words px-3 py-3 font-bold">{formatCount(coupon.issuedCount)} / {formatCount(coupon.quantity)}</td>
                  <td className="break-words px-3 py-3 text-[13px] font-semibold">{formatDate(coupon.startsOn)} – {formatDate(coupon.endsOn)}</td>
                  <td className="break-words px-3 py-3 text-[13px] font-semibold text-slate-600">{formatDate(coupon.createdAt)}</td>
                </tr>)}</tbody>
              </table>
            </div>
          </>}
  </Panel>;
}
