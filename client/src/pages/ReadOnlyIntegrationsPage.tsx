import { useCallback, useEffect, useState } from "react";

type Result = { ok: boolean; httpStatus: number; error?: string; payload?: unknown };
type Coupon = Record<string, unknown>;
type MemberCounts = {
  consumerProfileCount: number;
  completedProfileCount: number;
  providerVerifiedProfileCount: number;
  profileWithoutProviderVerifiedIdentityCount: number;
};
function memberCountsFrom(result: Result | null): MemberCounts | null {
  if (!result?.ok) return null;
  const payload = asRecord(result.payload);
  const keys = ["consumerProfileCount", "completedProfileCount", "providerVerifiedProfileCount", "profileWithoutProviderVerifiedIdentityCount"] as const;
  const values = keys.map(key => payload[key]);
  if (!values.every(value => typeof value === "number" && Number.isSafeInteger(value) && value >= 0)) return null;
  return Object.fromEntries(keys.map((key, index) => [key, values[index]])) as MemberCounts;
}
const asRecord = (v: unknown): Record<string, unknown> => v && typeof v === "object" ? v as Record<string, unknown> : {};
const text = (v: unknown) => v == null || v === "" ? "—" : String(v);
const itemList = (v: unknown): Coupon[] => Array.isArray(v) ? v.filter(x => x && typeof x === "object") as Coupon[] : [];
function couponsFrom(result: Result | null, app: "consumer" | "merchant"): Coupon[] {
  if (!result?.ok) return [];
  const payload = result.payload;
  if (app === "consumer") {
    const p = asRecord(payload);
    return itemList(Array.isArray(p.data) ? p.data : p.items);
  }
  if (Array.isArray(payload)) {
    const first = asRecord(payload[0]);
    const data = asRecord(asRecord(first.result).data);
    return itemList(data.json ?? data.data);
  }
  const p = asRecord(payload);
  return itemList(p.data ?? p.items);
}
function cardState(result: Result | null, app: "consumer" | "merchant") {
  if (!result) return { title: "확인 중", detail: "API 응답 대기", count: "—", good: false };
  if (result.ok) {
    const count = couponsFrom(result, app).length;
    return { title: count === 0 ? "연결 정상 · 쿠폰 0건" : "연결 정상", detail: `HTTP ${result.httpStatus}`, count: `${count}건`, good: true };
  }
  if (result.httpStatus === 401 || result.httpStatus === 403) return { title: "인증 필요", detail: `HTTP ${result.httpStatus} · 승인된 읽기 인증 필요`, count: "조회 불가", good: false };
  return { title: "API 확인 필요", detail: `HTTP ${result.httpStatus} · ${result.error || "오류"}`, count: "조회 불가", good: false };
}
function CouponTable({ items, app }: { items: Coupon[]; app: "consumer" | "merchant" }) {
  if (!items.length) return <p className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">쿠폰이 없습니다. 실제 데이터 0건입니다.</p>;
  return <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b text-slate-500"><th className="p-2">쿠폰 ID</th><th className="p-2">업소 · 쿠폰</th><th className="p-2">가격</th><th className="p-2">사용 기간</th><th className="p-2">상태</th></tr></thead><tbody>{items.map((item, index) => {
    const id = app === "consumer" ? item.couponId || item.id : item.publicId || item.couponPublicId;
    const merchant = app === "consumer" ? item.merchantName || item.branchName : item.storePublicId;
    const title = item.title || item.couponName;
    const start = app === "consumer" ? item.usageStartDate : item.startsOn;
    const end = app === "consumer" ? item.usageEndDate : item.endsOn;
    return <tr key={text(id || index)} className="border-b"><td className="p-2">{text(id)}</td><td className="p-2">{[merchant, title].filter(Boolean).map(String).join(" · ") || "—"}</td><td className="p-2">{text(item.originalPrice)} / {text(item.discountPrice ?? item.salePrice)}</td><td className="p-2">{text(start)} – {text(end)}</td><td className="p-2">{text(item.status)}</td></tr>;
  })}</tbody></table></div>;
}
export default function ReadOnlyIntegrationsPage() {
  const [consumer, setConsumer] = useState<Result | null>(null);
  const [merchant, setMerchant] = useState<Result | null>(null);
  const [memberSummary, setMemberSummary] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkedAt, setCheckedAt] = useState("");
  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const read = async (url: string): Promise<Result> => {
        const response = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store" });
        const body = await response.json() as Result;
        return { ...body, httpStatus: body.httpStatus || response.status };
      };
      const [c, m, members] = await Promise.all([read("/api/v1/hq-readonly/consumer-coupons"), read("/api/v1/hq-readonly/merchant-coupons"), read("/api/v1/hq-readonly/consumer-member-summary")]);
      setConsumer(c); setMerchant(m); setMemberSummary(members); setCheckedAt(new Date().toLocaleString("ko-KR", { timeZone: "Asia/Seoul" }));
    } catch {
      setConsumer({ ok: false, httpStatus: 0, error: "dashboard_api_unreachable" });
      setMerchant({ ok: false, httpStatus: 0, error: "dashboard_api_unreachable" });
      setMemberSummary({ ok: false, httpStatus: 0, error: "dashboard_api_unreachable" });
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  const c = cardState(consumer, "consumer");
  const m = cardState(merchant, "merchant");
  const memberCounts = memberCountsFrom(memberSummary);
  return <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-black text-slate-900">앱 연동 현황</h1><p className="mt-1 text-sm text-slate-600">소비자·사업자 앱 공개 API의 읽기 전용 조회입니다.</p></div><button type="button" disabled={loading} onClick={() => void refresh()} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold disabled:opacity-50">{loading ? "확인 중…" : "새로고침"}</button></header>
    <div className="grid gap-4 md:grid-cols-2">{[{ title: "소비자 앱 · tkb.ai.kr", value: c }, { title: "사업자 앱 · biz.tkb.ai.kr", value: m }].map(card => <section key={card.title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-bold text-slate-800">{card.title}</h2><p className={`mt-3 font-extrabold ${card.value.good ? "text-emerald-700" : "text-amber-700"}`}>{card.value.title}</p><p className="mt-1 text-sm text-slate-500">{card.value.detail}</p><div className="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-600">쿠폰 목록 <strong className="float-right text-slate-900">{card.value.count}</strong></div></section>)}</div>
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="font-bold text-slate-800">소비자 회원 집계 · 합계만</h2>
      {memberSummary?.ok ? memberCounts ? <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["소비자 프로필 기준 회원", memberCounts.consumerProfileCount],
          ["프로필 완료", memberCounts.completedProfileCount],
          ["provider 본인확인 완료", memberCounts.providerVerifiedProfileCount],
          ["provider 본인확인 미확인 프로필", memberCounts.profileWithoutProviderVerifiedIdentityCount],
        ].map(([label, count]) => <div key={String(label)} className="rounded-lg bg-slate-50 p-4"><p className="text-sm text-slate-600">{label}</p><strong className="mt-2 block text-2xl text-slate-900">{Number(count).toLocaleString("ko-KR")}명</strong></div>)}
      </div> : <p className="mt-3 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">집계 응답 형식이 예상과 달라 표시하지 않습니다. 0건으로 대체하지 않습니다.</p>
      : memberSummary ? <p className="mt-3 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">회원 집계 오류: HTTP {memberSummary.httpStatus} · {memberSummary.error || "집계 불가"}. 오류를 0건으로 처리하지 않습니다.</p>
      : <p className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">회원 집계 확인 중…</p>}
      <p className="mt-4 text-xs leading-5 text-slate-500">기준: 소비자 프로필 테이블의 합계입니다. 프로필 완료는 완료 시각이 기록된 경우, 본인확인은 실제 provider 출처이며 verifiedAt이 있는 경우만 집계합니다. staging_test는 제외하며 이름·전화번호·회원 ID는 반환하지 않습니다.</p>
    </section>
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-bold text-slate-800">소비자 앱 쿠폰</h2>{consumer?.ok ? <CouponTable items={couponsFrom(consumer, "consumer")} app="consumer" /> : <p className="mt-3 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">{consumer ? `조회 오류: ${consumer.error || consumer.httpStatus}` : "불러오는 중"}</p>}</section>
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-bold text-slate-800">사업자 앱 쿠폰</h2>{merchant?.ok ? <CouponTable items={couponsFrom(merchant, "merchant")} app="merchant" /> : <p className="mt-3 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{merchant ? (merchant.httpStatus === 401 || merchant.httpStatus === 403 ? "사업자 API 인증이 필요합니다. 인증이 준비될 때까지 0건으로 처리하지 않습니다." : `API 조회 오류: ${merchant.error || merchant.httpStatus}`) : "불러오는 중"}</p>}</section>
    <section className="rounded-xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-600 shadow-sm"><h2 className="font-bold text-slate-800">확인 메모</h2><p className="mt-2">사업자 분류는 10개 대분류이고, 소비자 공개 시작 화면에서 확인된 필터는 3개입니다. 전체 소비자 API 분류 지원 여부는 별도 확인이 필요합니다.</p><p>실제 시간대 포함 만료 시각이 확인되지 않아 D-day를 계산하지 않습니다.</p><p>쿠폰 생성·수정·삭제 기능은 없고, 샘플·개인정보도 넣지 않습니다.</p><p className="mt-2 text-xs text-slate-400">마지막 확인: {checkedAt || "—"}</p></section>
  </div>;
}
