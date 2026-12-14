import { trpc } from "@/lib/trpc";

function dateLabel(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" }).format(date);
}

export function ProductionMemberBenefitsCard({ isPreviewDemo = false }: { isPreviewDemo?: boolean }) {
  const query = trpc.membership.getStatus.useQuery(undefined, { enabled: !isPreviewDemo, retry: false, refetchInterval: 30_000 });
  if (isPreviewDemo) return null;
  if (query.isPending) return <section className="my-profile-card" aria-label="운영 혜택"><div><b>운영 혜택 확인 중</b><small>크레딧·정회원 혜택을 안전하게 조회하고 있습니다.</small></div></section>;
  if (query.isError || !query.data) return <section className="my-profile-card" role="alert" aria-label="운영 혜택 조회 오류"><div><b>운영 혜택을 불러오지 못했습니다.</b><small>잠시 후 다시 확인해 주세요. 조회 오류를 잔액 0원으로 처리하지 않습니다.</small></div></section>;

  const membership = query.data.complimentaryMembership;
  const credits = query.data.creditHistory ?? [];
  const balance = query.data.creditBalanceKrw ?? 0;
  if (!membership && balance === 0 && credits.length === 0) return null;

  return (
    <section className="my-profile-card" aria-label="본사 지급 운영 혜택">
      <div className="min-w-0 flex-1">
        <b>본사 지급 혜택</b>
        {membership && (
          <div className="mt-2 rounded-lg bg-orange-50 p-3">
            <strong className="block text-sm text-orange-900">기간형 정회원 혜택</strong>
            <small className="mt-1 block text-slate-700">{dateLabel(membership.startsAt)}부터 {dateLabel(membership.expiresAt)}까지 · 자동 결제와 분리된 혜택</small>
            <small className="mt-1 block text-slate-700">10,000원 이상 쿠폰 및 체험단 접근 권한이 적용됩니다.</small>
          </div>
        )}
        <div className="mt-2 rounded-lg bg-slate-50 p-3">
          <strong className="block text-sm text-slate-900">운영 크레딧 잔액</strong>
          <span className="mt-1 block text-lg font-extrabold text-slate-900">{new Intl.NumberFormat("ko-KR").format(balance)}원</span>
          <small className="mt-1 block text-slate-600">운영 지급 혜택이며 실제 결제·환급 또는 현금 잔액이 아닙니다.</small>
        </div>
        {credits.length > 0 && (
          <ul className="mt-3 space-y-2" aria-label="크레딧 지급 내역">
            {credits.map(entry => (
              <li key={entry.publicId} className="flex flex-wrap items-start justify-between gap-2 border-t border-slate-100 pt-2 text-sm">
                <span className="text-slate-700">{entry.reason}</span>
                <span className="font-bold text-slate-900">+{new Intl.NumberFormat("ko-KR").format(entry.amountKrw)}원</span>
                <small className="w-full text-slate-500">지급일 {dateLabel(entry.issuedAt)}</small>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
