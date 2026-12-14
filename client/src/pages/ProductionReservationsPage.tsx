import { RefreshCw } from "lucide-react";
import { PageHeading, Panel, StatusPill, formatDate, formatDateTime } from "@/components/dashboard/Primitives";
import { trpc } from "@/lib/trpc";

const buttonClass = "rounded-lg border border-slate-200 px-3 py-2 text-[15px] font-bold font-bold text-slate-700 hover:border-orange-300 hover:text-orange-700 disabled:opacity-50";

export default function ProductionReservationsPage() {
  const utils = trpc.useUtils();
  const bookings = trpc.adminBusiness.bookings.list.useQuery({ limit: 300 }, { retry: false });
  const update = trpc.adminBusiness.bookings.setStatus.useMutation({ onSuccess: () => utils.adminBusiness.bookings.list.invalidate() });
  return <>
    <PageHeading title="예약 관리" action={<button className={buttonClass} onClick={() => void bookings.refetch()}><RefreshCw size={14} className="inline" /> 새로고침</button>} />
    <p className="mb-4 text-[15px] font-bold text-slate-600">예약 일정과 상태만 표시합니다. 소비자의 이름·전화번호·메모 등 연락처 정보는 이 관리자 목록에 포함하지 않습니다.</p>
    {bookings.isError && <p role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[15px] font-bold text-rose-800">실운영 예약을 불러오지 못했습니다. API·DB 연결을 확인해 주세요.</p>}
    {update.isError && <p role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[15px] font-bold text-rose-800">예약 상태 변경에 실패했습니다. 허용된 상태 전환인지 확인해 주세요.</p>}
    <Panel title="사업자 예약" subtitle={`총 ${bookings.data?.length ?? 0}건`}>
      <div className="overflow-x-auto"><table className="w-full min-w-[950px] text-left text-[15px] font-bold"><thead className="border-b text-[15px] font-bold text-slate-500"><tr>{["방문 일정", "사업장", "서비스", "인원", "상태", "등록", "관리"].map(label => <th key={label} className="px-3 py-3">{label}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{bookings.data?.map(row => <tr key={row.publicId}><td className="px-3 py-3">{formatDate(row.visitDate)} {row.visitTime}{row.endTime ? `–${row.endTime}` : ""}</td><td className="px-3 py-3"><strong>{row.storeName}</strong><div className="text-[15px] font-bold text-slate-500">{row.businessName}</div></td><td className="px-3 py-3">{row.service}</td><td className="px-3 py-3">{row.people}명</td><td className="px-3 py-3"><StatusPill status={row.status} /></td><td className="px-3 py-3 text-[15px] font-bold text-slate-500">{formatDateTime(row.createdAt)}</td><td className="px-3 py-3"><div className="flex gap-1">{row.status === "pending" && <><button className={buttonClass} disabled={update.isPending} onClick={() => update.mutate({ bookingPublicId: row.publicId, status: "approved" })}>승인</button><button className={buttonClass} disabled={update.isPending} onClick={() => update.mutate({ bookingPublicId: row.publicId, status: "declined" })}>거절</button></>}{row.status === "approved" && <><button className={buttonClass} disabled={update.isPending} onClick={() => update.mutate({ bookingPublicId: row.publicId, status: "visited" })}>방문 완료</button><button className={buttonClass} disabled={update.isPending} onClick={() => update.mutate({ bookingPublicId: row.publicId, status: "no_show" })}>노쇼</button></>}{!["pending", "approved"].includes(row.status) && "—"}</div></td></tr>)}{bookings.data?.length === 0 && <tr><td colSpan={7} className="px-3 py-8 text-center text-slate-500">예약이 없습니다.</td></tr>}</tbody></table></div>
    </Panel>
  </>;
}
