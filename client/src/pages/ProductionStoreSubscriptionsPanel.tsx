import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { Panel, StatusPill, formatCount, formatDate } from "@/components/dashboard/Primitives";
import { trpc } from "@/lib/trpc";

type SubscriptionStatus = "pending" | "active" | "cancelled" | "expired";
type SubscriptionDraft = {
  status: SubscriptionStatus;
  startOn: string;
  endsOn: string;
  monthlyFeeKrw: string;
};

function dateKey(value: Date | string | null | undefined) {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);
  return Number.isFinite(value.getTime()) ? value.toISOString().slice(0, 10) : "";
}

function seoulDateKey(value: Date | string | null | undefined) {
  if (!value) return "";
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  const year = parts.find(part => part.type === "year")?.value;
  const month = parts.find(part => part.type === "month")?.value;
  const day = parts.find(part => part.type === "day")?.value;
  return year && month && day ? `${year}-${month}-${day}` : "";
}

function subscriptionLabel(status: string | null) {
  if (status === "active") return "활성";
  if (status === "cancelled") return "해지";
  if (status === "expired") return "만료";
  return status === "pending" ? "확인 전" : "미등록";
}

export default function ProductionStoreSubscriptionsPanel() {
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState<Record<string, SubscriptionDraft>>({});
  const utils = trpc.useUtils();
  const subscriptions = trpc.adminBusiness.storeSubscriptions.useQuery(undefined, { refetchInterval: 30000 });
  const saveMutation = trpc.adminBusiness.setStoreSubscription.useMutation();

  const rows = useMemo(() => (subscriptions.data ?? []).filter(row =>
    `${row.businessName} ${row.storeName} ${row.category} ${row.storePublicId}`
      .toLocaleLowerCase("ko-KR")
      .includes(search.trim().toLocaleLowerCase("ko-KR"))
  ), [subscriptions.data, search]);

  function draftFor(row: NonNullable<typeof subscriptions.data>[number]): SubscriptionDraft {
    return drafts[row.storePublicId] ?? {
      status: row.status ?? "pending",
      startOn: seoulDateKey(row.currentPeriodStartedAt),
      endsOn: dateKey(row.currentPeriodEndsOn),
      monthlyFeeKrw: String(row.monthlyFeeKrw ?? 10000),
    };
  }

  function updateDraft(storePublicId: string, patch: Partial<SubscriptionDraft>) {
    const row = subscriptions.data?.find(item => item.storePublicId === storePublicId);
    if (!row) return;
    setDrafts(current => ({ ...current, [storePublicId]: { ...draftFor(row), ...patch } }));
  }

  async function save(row: NonNullable<typeof subscriptions.data>[number]) {
    const draft = draftFor(row);
    const parsedFee = draft.monthlyFeeKrw.trim() === "" ? row.monthlyFeeKrw ?? 10000 : Number(draft.monthlyFeeKrw);
    if (!Number.isFinite(parsedFee) || !Number.isInteger(parsedFee) || parsedFee < 0 || parsedFee > 1000000) {
      toast.error("월 구독료는 0원 이상 1,000,000원 이하로 입력해 주세요.");
      return;
    }
    try {
      await saveMutation.mutateAsync({
        storePublicId: row.storePublicId,
        status: draft.status,
        currentPeriodStartedOn: draft.startOn || undefined,
        currentPeriodEndsOn: draft.endsOn || undefined,
        monthlyFeeKrw: parsedFee,
      });
      await Promise.all([
        utils.adminBusiness.storeSubscriptions.invalidate(),
        utils.adminBusiness.summary.invalidate(),
      ]);
      setDrafts(current => {
        const next = { ...current };
        delete next[row.storePublicId];
        return next;
      });
      toast.success("사업자 구독 기간을 저장했습니다.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "구독 기간을 저장하지 못했습니다.");
    }
  }

  const errorCode = (subscriptions.error as { data?: { code?: string } } | null)?.data?.code;

  return (
    <Panel
      title="사업자 구독 기간"
      subtitle={`${formatCount(rows.length)}개 매장 · 결제 승인이나 청구 없이 확인된 기간만 기록`}
      action={(
        <label className="relative block text-[15px] font-bold">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
          <input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder="사업자·매장 검색"
            aria-label="사업자 또는 매장 검색"
            className="h-11 w-56 rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-[15px] font-bold outline-none focus:border-orange-400"
          />
        </label>
      )}
    >
      {subscriptions.isPending ? (
        <div className="py-12 text-center text-[15px] font-bold text-slate-700">사업자 구독 정보를 불러오는 중입니다.</div>
      ) : subscriptions.error ? (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-[15px] font-bold text-rose-900">
          {errorCode === "FORBIDDEN" ? "관리자 권한이 있는 계정으로 로그인해 주세요." : "운영 API 또는 데이터베이스에 연결할 수 없습니다."}
        </div>
      ) : rows.length === 0 ? (
        <div className="py-12 text-center text-[15px] font-bold text-slate-700">조회된 매장이 없습니다.</div>
      ) : (
        <div className="space-y-3">
          {rows.map(row => {
            const draft = draftFor(row);
            return (
              <article key={row.storePublicId} className="rounded-xl border border-slate-200 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words text-[15px] font-bold text-slate-700">{row.businessName} · {row.category}</p>
                    <h3 className="mt-1 break-words text-[18px] font-extrabold text-slate-900">{row.storeName}</h3>
                    <p className="mt-1 text-[15px] font-bold text-slate-700">
                      결제 기록: {row.lastPaymentStatus ?? "없음"}{row.lastPaidAt ? ` · ${formatDate(row.lastPaidAt)}` : ""}
                    </p>
                  </div>
                  <StatusPill status={row.status ?? "pending"} label={subscriptionLabel(row.status)} />
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-4">
                  <label className="text-[15px] font-bold text-slate-800">
                    구독 상태
                    <select value={draft.status} onChange={event => updateDraft(row.storePublicId, { status: event.target.value as SubscriptionStatus })} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-[15px] font-bold">
                      <option value="pending">확인 전</option>
                      <option value="active">활성</option>
                      <option value="cancelled">해지</option>
                      <option value="expired">만료</option>
                    </select>
                  </label>
                  <label className="text-[15px] font-bold text-slate-800">
                    시작일
                    <input type="date" value={draft.startOn} onChange={event => updateDraft(row.storePublicId, { startOn: event.target.value })} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-[15px] font-bold" />
                  </label>
                  <label className="text-[15px] font-bold text-slate-800">
                    종료일
                    <input type="date" value={draft.endsOn} onChange={event => updateDraft(row.storePublicId, { endsOn: event.target.value })} className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-[15px] font-bold" />
                  </label>
                  <label className="text-[15px] font-bold text-slate-800">
                    월 구독료
                    <div className="relative mt-2">
                      <input type="number" min={0} max={1000000} step={1000} value={draft.monthlyFeeKrw} onChange={event => updateDraft(row.storePublicId, { monthlyFeeKrw: event.target.value })} className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 pr-8 text-[15px] font-bold" />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[15px] font-bold text-slate-600">원</span>
                    </div>
                  </label>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[15px] font-bold text-slate-700">사업자 구독 종료 시 신규 노출·신규 발급만 중지되고 기존 보유 쿠폰은 만료일까지 유지됩니다.</p>
                  <button type="button" onClick={() => void save(row)} disabled={saveMutation.isPending} className="min-h-11 rounded-lg bg-slate-900 px-4 text-[15px] font-extrabold text-white disabled:opacity-50">
                    구독 기간 저장
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </Panel>
  );
}
