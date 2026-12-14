import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { PageHeading, Panel, StatusPill, formatCount, formatDateTime } from "@/components/dashboard/Primitives";
import { trpc } from "@/lib/trpc";

const buttonClass = "rounded-lg border border-slate-200 px-3 py-2 text-base font-bold text-slate-700 hover:border-orange-300 hover:text-orange-700 disabled:cursor-not-allowed disabled:opacity-50";

export default function ProductionBusinessStoresPage() {
  const utils = trpc.useUtils();
  const [notice, setNotice] = useState("");
  const [capacityDetails, setCapacityDetails] = useState<{ requestPublicId: string; reason: string; reviewNote: string | null } | null>(null);
  const accounts = trpc.adminBusiness.accounts.list.useQuery({ limit: 300 }, { retry: false });
  const stores = trpc.adminBusiness.stores.list.useQuery({ limit: 300 }, { retry: false });
  const storeSummary = trpc.adminBusiness.storeSummary.useQuery(undefined, { retry: false, refetchInterval: 30_000 });
  const requests = trpc.adminBusiness.stores.capacityRequests.useQuery({ status: "pending", limit: 200 }, { retry: false });
  const viewCapacityDetails = trpc.adminBusiness.stores.viewDetails.useMutation({ onSuccess: setCapacityDetails });
  const reviewAccount = trpc.adminBusiness.accounts.reviewVerification.useMutation({ onSuccess: async () => { setNotice("사업자 인증 상태를 갱신했습니다."); await Promise.all([utils.adminBusiness.accounts.list.invalidate(), utils.adminBusiness.stores.list.invalidate(), utils.adminBusiness.storeSummary.invalidate()]); } });
  const reviewCapacity = trpc.adminBusiness.stores.reviewCapacityRequest.useMutation({ onSuccess: async () => { setNotice("추가 매장 승인 요청을 처리했습니다."); await Promise.all([utils.adminBusiness.stores.capacityRequests.invalidate(), utils.adminBusiness.stores.list.invalidate(), utils.adminBusiness.summary.invalidate()]); } });
  const setActive = trpc.adminBusiness.stores.setActive.useMutation({ onSuccess: async () => { setNotice("매장 운영 상태를 갱신했습니다."); await Promise.all([utils.adminBusiness.stores.list.invalidate(), utils.adminBusiness.storeSummary.invalidate()]); } });
  const loadingError = accounts.isError || stores.isError || requests.isError;
  const mutationError = reviewAccount.isError || reviewCapacity.isError || setActive.isError || viewCapacityDetails.isError;

  const decideAccount = async (accountPublicId: string, decision: "verified" | "rejected") => {
    const reason = decision === "rejected" ? window.prompt("사업자 인증 반려 사유를 입력해 주세요.")?.trim() : undefined;
    if (decision === "rejected" && !reason) return;
    try { await reviewAccount.mutateAsync({ accountPublicId, decision, reason }); }
    catch (error) { setNotice(error instanceof Error ? error.message : "사업자 인증 상태를 변경하지 못했습니다."); }
  };
  const decideCapacity = async (requestPublicId: string, decision: "approve" | "reject", requestedStoreLimit?: number) => {
    try { await reviewCapacity.mutateAsync({ requestPublicId, decision, ...(decision === "approve" ? { approvedStoreLimit: requestedStoreLimit } : {}) }); }
    catch (error) { setNotice(error instanceof Error ? error.message : "추가 매장 승인 요청을 처리하지 못했습니다."); }
  };

  return <>
    <PageHeading title="사업자·매장 관리" action={<button type="button" className={buttonClass} onClick={() => void Promise.all([accounts.refetch(), stores.refetch(), requests.refetch(), storeSummary.refetch()])}><RefreshCw size={14} className="inline" /> 새로고침</button>} />
    <p className="mb-4 text-[15px] font-bold leading-6 text-slate-600">사업자 계정은 기본 1개 매장만 운영할 수 있습니다. 추가 매장은 사업자가 신청하고 관리자가 승인한 한도 안에서만 등록됩니다.</p>
    {notice && <p role="status" className="mb-3 rounded-lg bg-slate-50 px-4 py-3 text-[15px] font-bold text-slate-700">{notice}</p>}
    {loadingError && <p role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[15px] font-bold text-rose-800">운영 데이터를 불러오지 못했습니다. API·DB 연결과 관리자 권한을 확인해 주세요. 예시 데이터로 대체하지 않습니다.</p>}
    {mutationError && <p role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[15px] font-bold text-rose-800">변경을 저장하지 못했습니다. 현재 상태를 새로 조회한 뒤 다시 시도해 주세요.</p>}

    <Panel title="사업자·매장 전체 합계" subtitle="운영 DB의 전체 행·계정 집계" className="mb-5">
      {storeSummary.isPending ? <p className="py-5 text-center text-base font-bold text-slate-500">관리자 권한으로 전체 합계를 조회하고 있습니다…</p>
      : storeSummary.isError ? <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm font-bold text-rose-800">사업자·매장 합계를 조회하지 못했습니다. 관리자 권한, API·DB 연결을 확인해 주세요. 오류를 0건으로 대체하지 않습니다.</p>
      : storeSummary.data ? <>
        <h3 className="mb-2 text-sm font-bold text-slate-700">매장 관리·운영 상태</h3>
        <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[
            { label: "전체 매장", value: storeSummary.data.totalStoreCount, unit: "곳" },
            { label: "관리 활성 · isActive", value: storeSummary.data.activeStoreCount, unit: "곳" },
            { label: "관리 비활성 · isActive", value: storeSummary.data.inactiveStoreCount, unit: "곳" },
            { label: "운영 상태 · open", value: storeSummary.data.operatingOpenCount, unit: "곳" },
            { label: "운영 상태 · break", value: storeSummary.data.operatingBreakCount, unit: "곳" },
            { label: "운영 상태 · closed", value: storeSummary.data.operatingClosedCount, unit: "곳" },
          ].map(item => <div key={item.label} className="rounded-lg bg-slate-50 p-4"><p className="text-sm text-slate-600">{item.label}</p><strong className="mt-2 block text-2xl text-slate-900">{formatCount(item.value)}{item.unit}</strong></div>)}
        </div>
        <h3 className="mb-2 text-sm font-bold text-slate-700">사업자 계정 인증상태</h3>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[
            { label: "사업자 계정 전체", value: storeSummary.data.totalBusinessAccountCount, unit: "개 계정" },
            { label: "인증 전 · unverified", value: storeSummary.data.unverifiedBusinessAccountCount, unit: "개 계정" },
            { label: "인증 대기 · pending", value: storeSummary.data.pendingBusinessAccountCount, unit: "개 계정" },
            { label: "인증 완료 · verified", value: storeSummary.data.verifiedBusinessAccountCount, unit: "개 계정" },
            { label: "반려 · rejected", value: storeSummary.data.rejectedBusinessAccountCount, unit: "개 계정" },
          ].map(item => <div key={item.label} className="rounded-lg bg-slate-50 p-4"><p className="text-sm text-slate-600">{item.label}</p><strong className="mt-2 block text-2xl text-slate-900">{formatCount(item.value)}{item.unit}</strong></div>)}
        </div>
        <p className="mt-4 text-xs leading-5 text-slate-500">기준은 business_stores 전체 행과 business_accounts 전체 계정입니다. isActive와 운영상태(open/break/closed)는 별도 집계축이며, 인증상태 합계는 매장 수가 아니라 계정 수입니다. 매장별·지역별 정보와 개인정보는 이 집계 query에서 반환하지 않습니다.</p>
      </>
      : <p role="alert" className="rounded-lg bg-amber-50 p-4 text-sm font-bold text-amber-900">합계 응답이 없어 표시할 수 없습니다. 0건으로 대체하지 않습니다.</p>}
    </Panel>

    <Panel title="추가 매장 승인 대기" subtitle={`총 ${formatCount(requests.data?.length ?? 0)}건`} className="mb-5">
      <div className="space-y-3">{requests.data?.map(request => {
        const details = capacityDetails?.requestPublicId === request.publicId ? capacityDetails : null;
        return <article key={request.publicId} className="rounded-xl border border-slate-200 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-bold text-slate-900">{request.businessName}</h3><p className="mt-1 text-base font-bold text-slate-600">현재 한도 {request.currentStoreLimit}곳 · 신청 한도 {request.requestedStoreLimit}곳</p><p className="mt-2 whitespace-pre-wrap text-base font-bold leading-6 text-slate-600">{details?.reason ?? request.reason}</p>{details?.reviewNote && <p className="mt-2 whitespace-pre-wrap text-base font-bold leading-6 text-slate-600">관리자 메모: {details.reviewNote}</p>}<p className="mt-2 text-base font-bold text-slate-500">신청 {formatDateTime(request.createdAt)}</p><button className={`${buttonClass} mt-3`} disabled={viewCapacityDetails.isPending} onClick={() => details ? setCapacityDetails(null) : viewCapacityDetails.mutate({ requestPublicId: request.publicId })}>{details ? "신청 내용 숨기기" : "신청 사유·심사 메모 열람"}</button></div><div className="flex gap-2"><button className={buttonClass} disabled={reviewCapacity.isPending} onClick={() => void decideCapacity(request.publicId, "approve", request.requestedStoreLimit)}>신청 한도 승인</button><button className={buttonClass} disabled={reviewCapacity.isPending} onClick={() => void decideCapacity(request.publicId, "reject")}>반려</button></div></div>
        </article>;
      })}{requests.data?.length === 0 && !requests.isPending && <p className="py-6 text-center text-base font-bold text-slate-500">대기 중인 추가 매장 신청이 없습니다.</p>}</div>
    </Panel>

    <Panel title="사업자 계정" subtitle={`총 ${formatCount(accounts.data?.length ?? 0)}개`} className="mb-5">
      <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-[15px] font-bold"><thead className="border-b text-[15px] font-bold text-slate-500"><tr><th className="px-3 py-3">사업자</th><th className="px-3 py-3">인증</th><th className="px-3 py-3">매장 한도</th><th className="px-3 py-3">등록 시각</th><th className="px-3 py-3">처리</th></tr></thead><tbody className="divide-y divide-slate-100">{accounts.data?.map(account => <tr key={account.publicId}><td className="px-3 py-3 font-bold">{account.businessName}</td><td className="px-3 py-3"><StatusPill status={account.verificationStatus} /></td><td className="px-3 py-3">{account.storeCount} / {account.approvedStoreLimit}곳</td><td className="px-3 py-3 text-slate-500">{formatDateTime(account.createdAt)}</td><td className="px-3 py-3">{account.verificationStatus === "pending" ? <div className="flex gap-2"><button className={buttonClass} disabled={reviewAccount.isPending} onClick={() => void decideAccount(account.publicId, "verified")}>인증 승인</button><button className={buttonClass} disabled={reviewAccount.isPending} onClick={() => void decideAccount(account.publicId, "rejected")}>반려</button></div> : "—"}</td></tr>)}{accounts.data?.length === 0 && <tr><td colSpan={5} className="px-3 py-8 text-center text-slate-500">등록된 사업자 계정이 없습니다.</td></tr>}</tbody></table></div>
    </Panel>

    <Panel title="등록 매장" subtitle={`총 ${formatCount(stores.data?.length ?? 0)}곳`}>
      <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-[15px] font-bold"><thead className="border-b text-[15px] font-bold text-slate-500"><tr><th className="px-3 py-3">매장</th><th className="px-3 py-3">사업자</th><th className="px-3 py-3">행정동</th><th className="px-3 py-3">인증</th><th className="px-3 py-3">구독</th><th className="px-3 py-3">운영</th><th className="px-3 py-3">등록</th><th className="px-3 py-3">상태</th></tr></thead><tbody className="divide-y divide-slate-100">{stores.data?.map(store => <tr key={store.publicId}><td className="px-3 py-3"><strong>{store.name}</strong><div className="text-[15px] font-bold text-slate-500">{store.category}</div></td><td className="px-3 py-3">{store.businessName}<div className="text-[15px] font-bold text-slate-500">{store.storeCount} / {store.approvedStoreLimit}곳</div></td><td className="px-3 py-3">{store.province} {store.district} {store.dong}<div className="font-mono text-[15px] font-bold text-slate-500">{store.dongCode}</div></td><td className="px-3 py-3"><StatusPill status={store.businessVerificationStatus} /></td><td className="px-3 py-3"><StatusPill status={store.subscriptionStatus ?? "waiting"} /></td><td className="px-3 py-3">{store.operatingStatus}</td><td className="px-3 py-3 text-[15px] font-bold text-slate-500">{formatDateTime(store.createdAt)}</td><td className="px-3 py-3"><button className={buttonClass} disabled={setActive.isPending} onClick={() => setActive.mutate({ storePublicId: store.publicId, isActive: !store.isActive })}>{store.isActive ? "운영 중지" : "재활성화"}</button></td></tr>)}{stores.data?.length === 0 && <tr><td colSpan={8} className="px-3 py-8 text-center text-slate-500">등록된 매장이 없습니다.</td></tr>}</tbody></table></div>
    </Panel>
  </>;
}
