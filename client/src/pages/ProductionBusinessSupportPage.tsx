import { useState } from "react";
import { PageHeading, Panel, StatusPill, formatDateTime } from "@/components/dashboard/Primitives";
import { trpc } from "@/lib/trpc";

const buttonClass = "rounded-lg border border-slate-200 px-3 py-2 text-[15px] font-bold font-bold text-slate-700 hover:border-orange-300 hover:text-orange-700 disabled:opacity-50";
type SupportDetails = { publicId: string; subject: string; body: string };

export default function ProductionBusinessSupportPage() {
  const utils = trpc.useUtils();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openedDetails, setOpenedDetails] = useState<SupportDetails | null>(null);
  const tickets = trpc.adminBusiness.support.list.useQuery({ limit: 300 }, { retry: false });
  const update = trpc.adminBusiness.support.setStatus.useMutation({ onSuccess: () => utils.adminBusiness.support.list.invalidate() });
  const viewDetails = trpc.adminBusiness.support.viewDetails.useMutation({ onSuccess: setOpenedDetails });
  const selected = tickets.data?.find(ticket => ticket.publicId === selectedId) ?? tickets.data?.[0];
  const details = selected && openedDetails?.publicId === selected.publicId ? openedDetails : null;
  return <>
    <PageHeading title="사업자 문의" />
    {tickets.isError && <p role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[15px] font-bold text-rose-800">실운영 문의를 불러오지 못했습니다. API·DB 연결을 확인해 주세요.</p>}
    {update.isError && <p role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[15px] font-bold text-rose-800">문의 상태 변경에 실패했습니다.</p>}
    {viewDetails.isError && <p role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[15px] font-bold text-rose-800">문의 원문 열람에 실패했습니다. 권한과 연결 상태를 확인해 주세요.</p>}
    <div className="grid gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]">
      <Panel title="문의 목록" subtitle={`총 ${tickets.data?.length ?? 0}건`}>
        <div className="space-y-2">{tickets.data?.map(ticket => <button type="button" key={ticket.publicId} onClick={() => { setSelectedId(ticket.publicId); setOpenedDetails(null); }} className={`w-full rounded-xl border p-3 text-left ${selected?.publicId === ticket.publicId ? "border-orange-300 bg-orange-50/60" : "border-slate-200 hover:border-slate-300"}`}><span className="flex items-center justify-between gap-2"><strong className="truncate text-[15px] font-bold">{ticket.subject}</strong><StatusPill status={ticket.status} /></span><span className="mt-1 block text-[15px] font-bold text-slate-500">{ticket.businessName}{ticket.storeName ? ` · ${ticket.storeName}` : ""}</span><span className="mt-1 block text-[15px] font-bold text-slate-400">{ticket.category} · {formatDateTime(ticket.createdAt)}</span></button>)}{tickets.data?.length === 0 && <p className="py-8 text-center text-[15px] font-bold text-slate-500">사업자 문의가 없습니다.</p>}</div>
      </Panel>
      <Panel title="문의 내용">
        {selected ? <article><h2 className="text-lg font-bold text-slate-900">{details?.subject ?? "문의 내용은 기본 숨김 처리됩니다."}</h2><p className="mt-1 text-[15px] font-bold text-slate-500">{selected.businessName}{selected.storeName ? ` · ${selected.storeName}` : ""} · {selected.category} · {formatDateTime(selected.createdAt)}</p>{details ? <div className="mt-4 min-h-32 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-[15px] font-bold leading-6 text-slate-700">{details.body}</div> : <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-[15px] font-bold font-bold leading-6 text-amber-900">개인정보 보호를 위해 문의 원문은 기본적으로 숨겨져 있습니다. 필요한 경우 열람하면 감사 기록이 남습니다.</div>}<div className="mt-4 flex flex-wrap gap-2">{details ? <button className={buttonClass} onClick={() => setOpenedDetails(null)}>원문 숨기기</button> : <button className={buttonClass} disabled={viewDetails.isPending} onClick={() => viewDetails.mutate({ ticketPublicId: selected.publicId })}>문의 원문 열람</button>}<button className={buttonClass} disabled={update.isPending || selected.status === "in_progress"} onClick={() => update.mutate({ ticketPublicId: selected.publicId, status: "in_progress" })}>처리 중</button><button className={buttonClass} disabled={update.isPending || selected.status === "resolved"} onClick={() => update.mutate({ ticketPublicId: selected.publicId, status: "resolved" })}>처리 완료</button></div><p className="mt-3 text-[15px] font-bold font-bold text-slate-600">상태 변경과 원문 열람은 감사 이력에 기록됩니다. 답변 기능은 현재 DB/API에 연결되어 있지 않습니다.</p></article> : <p className="py-10 text-center text-[15px] font-bold text-slate-500">문의 항목을 선택해 주세요.</p>}
      </Panel>
    </div>
  </>;
}
