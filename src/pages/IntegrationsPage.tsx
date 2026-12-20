import { useState } from "react";
import { Activity, ArrowDown, ArrowRight, Check, CircleAlert, Clock3, LoaderCircle, Play, RadioTower, RefreshCw, Server, Store, Users } from "lucide-react";
import { toast } from "sonner";
import { MockNotice, PageHeading, Panel, StatusPill, formatDateTime } from "@/components/dashboard/Primitives";
import { trpc } from "@/lib/trpc";

const STORE_ID = "550e8400-e29b-41d4-a716-446655440001";
type Step = { label: string; detail: string; status: "running" | "success" | "failed" };

async function readJson(response: Response) {
  const body = await response.json().catch(() => null) as { data?: unknown; error?: { message?: string } } | null;
  if (!response.ok) throw new Error(body?.error?.message ?? `HTTP ${response.status}`);
  return body?.data;
}

export default function IntegrationsPage() {
  const utils = trpc.useUtils();
  const overview = trpc.ops.overview.useQuery(undefined, { refetchInterval: 5000 });
  const createCoupon = trpc.business.coupons.create.useMutation();
  const setCouponStatus = trpc.business.coupons.setStatus.useMutation();
  const redeemCoupon = trpc.business.coupons.redeem.useMutation();
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [result, setResult] = useState<{ passed: boolean; title: string; detail: string } | null>(null);

  const runRoundTrip = async () => {
    setRunning(true);
    setResult(null);
    const executed: Step[] = [];
    const runStep = async (label: string, detail: string, action: () => Promise<void>) => {
      const index = executed.length;
      executed.push({ label, detail: "실행 중", status: "running" });
      setSteps([...executed]);
      try {
        await action();
        executed[index] = { label, detail, status: "success" };
        setSteps([...executed]);
      } catch (error) {
        const message = error instanceof Error ? error.message : "요청 처리 실패";
        executed[index] = { label, detail: message, status: "failed" };
        setSteps([...executed]);
        throw error;
      }
    };

    try {
      await runStep("소비자 REST health", "GET /api/v1/health 응답 확인", async () => {
        const response = await fetch("/api/v1/health");
        const body = await readJson(response) as { mock?: boolean } | undefined;
        if (!body?.mock) throw new Error("중앙 Mock API 응답 표시가 없습니다.");
      });

      const date = new Date();
      const startsOn = date.toISOString().slice(0, 10);
      const endsOn = new Date(date.getTime() + 7 * 86400000).toISOString().slice(0, 10);
      const idempotencyKey = crypto.randomUUID();
      let couponId = "";
      await runStep("사업자 tRPC 쿠폰 생성", "business.coupons.create → 중앙 Mock 저장소", async () => {
        const created = await createCoupon.mutateAsync({
          storePublicId: STORE_ID,
          idempotencyKey,
          title: `왕복 연동 테스트 ${new Intl.DateTimeFormat("ko-KR", { hour: "2-digit", minute: "2-digit" }).format(new Date())}`,
          description: "연동 시나리오에서 자동 생성한 Mock 쿠폰입니다.",
          couponType: "discount",
          discountMode: "rate",
          discountValue: 10,
          originalPrice: 5000,
          startsOn,
          endsOn,
          quantity: 10,
          distributionMultiplier: 3,
          targetRegions: ["역삼1동"],
          targetGender: "all",
          targetAges: [],
          radiusKm: 5,
          mediaAssetPublicIds: [],
        });
        couponId = created.publicId;
      });

      await runStep("사업자 tRPC 활성화", "business.coupons.setStatus → active", async () => {
        await setCouponStatus.mutateAsync({ storePublicId: STORE_ID, couponPublicId: couponId, status: "active" });
      });

      await runStep("소비자 REST 피드 확인", "GET /api/v1/coupons에서 같은 coupon ID 확인", async () => {
        const data = await readJson(await fetch("/api/v1/coupons?districts=%EC%97%AD%EC%82%BC1%EB%8F%99")) as Array<{ id: string }> | undefined;
        if (!data?.some(row => row.id === couponId)) throw new Error("사업자에서 만든 쿠폰이 소비자 피드에 나타나지 않았습니다.");
      });

      const claimKey = crypto.randomUUID();
      let claimId = "";
      await runStep("소비자 REST 쿠폰 수령", "POST /api/v1/coupons/:id/claims", async () => {
        const data = await readJson(await fetch(`/api/v1/coupons/${encodeURIComponent(couponId)}/claims`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Idempotency-Key": claimKey, "X-User-Id": "consumer-roundtrip-test" },
          body: JSON.stringify({}),
        })) as { id?: string } | undefined;
        if (!data?.id) throw new Error("소비자 claim 응답에 ID가 없습니다.");
        claimId = data.id;
      });

      await runStep("사업자 tRPC claim 확인", "business.coupons.claimsForStore에서 동일 claim ID 확인", async () => {
        const claims = await utils.business.coupons.claimsForStore.fetch({ storePublicId: STORE_ID, status: "available", limit: 200 });
        if (!claims.some(row => row.publicId === claimId)) throw new Error("소비자 claim이 사업자 조회에 나타나지 않았습니다.");
      });

      await runStep("사업자 tRPC 사용 완료", "business.coupons.redeem · 테스트 PIN 1234 · 실결제 없음", async () => {
        await redeemCoupon.mutateAsync({ storePublicId: STORE_ID, claimPublicId: claimId, pin: "1234", idempotencyKey: crypto.randomUUID() });
      });

      await runStep("소비자 REST 지갑 재확인", "GET /api/v1/me/coupons에서 redeemed 상태 확인", async () => {
        const data = await readJson(await fetch("/api/v1/me/coupons?userId=consumer-roundtrip-test", { headers: { "X-User-Id": "consumer-roundtrip-test" } })) as Array<{ id: string; effective_status: string }> | undefined;
        if (!data?.some(row => row.id === claimId && row.effective_status === "redeemed")) throw new Error("사업자 사용 완료가 소비자 지갑에 반영되지 않았습니다.");
      });

      await runStep("사업자 tRPC 사용 내역 확인", "business.coupons.redemptionHistory에서 같은 coupon ID 확인", async () => {
        const records = await utils.business.coupons.redemptionHistory.fetch({ storePublicId: STORE_ID });
        if (!records.some(row => row.couponPublicId === couponId)) throw new Error("사용 완료 기록이 사업자 조회에 나타나지 않았습니다.");
      });

      await utils.ops.overview.invalidate();
      await utils.ops.events.invalidate();
      setResult({ passed: true, title: "양방향 Mock 연동 확인", detail: "사업자 tRPC → 소비자 REST → 사업자 tRPC → 소비자 REST 흐름에서 동일한 쿠폰·claim·사용 기록을 확인했습니다." });
      toast.success("왕복 연동 테스트를 통과했습니다.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "연동 테스트 실패";
      setResult({ passed: false, title: "연동 테스트 실패", detail: message });
      toast.error(message);
    } finally {
      setRunning(false);
      void overview.refetch();
    }
  };

  const connections = overview.data?.connections;
  return <>
    <PageHeading eyebrow="PROTOCOL BRIDGE" title="앱 연동 상태" description="Mock API의 프로토콜 연결을 확인하고, 소비자·사업자 데이터가 같은 레코드를 왕복하는지 검증합니다." action={<button onClick={() => void runRoundTrip()} disabled={running} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#FF6F0F] px-4 text-[12px] font-bold text-white shadow-sm shadow-orange-200 transition hover:bg-[#E85D04] disabled:cursor-wait disabled:opacity-60">{running ? <LoaderCircle size={15} className="animate-spin" /> : <Play size={14} fill="currentColor" />} {running ? "테스트 중" : "왕복 테스트 실행"}</button>} />
    <MockNotice>모든 요청은 현재 대시보드의 인메모리 Mock 저장소를 사용합니다. 테스트는 샘플 쿠폰·claim을 추가하며, PG·실제 문자 발송은 실행하지 않습니다.</MockNotice>

    <div className="mb-5 grid gap-3 md:grid-cols-3">
      {[
        { key: "consumerRest", title: "소비자 앱", protocol: "REST API", endpoint: "GET /api/v1/coupons · POST /claims", icon: Users, tone: "orange" },
        { key: "businessTrpc", title: "사업자 앱", protocol: "tRPC", endpoint: "/api/trpc/business.coupons.*", icon: Store, tone: "blue" },
        { key: "businessRest", title: "사업자 데이터 계약", protocol: "REST API", endpoint: "/api/v1/business/stores/:id/*", icon: Server, tone: "violet" },
      ].map(item => {
        const row = connections?.[item.key as keyof typeof connections];
        const Icon = item.icon;
        const iconTone = item.tone === "orange" ? "bg-orange-50 text-[#E85D04]" : item.tone === "blue" ? "bg-blue-50 text-blue-600" : "bg-violet-50 text-violet-600";
        return <div key={item.key} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_4px_18px_rgba(15,23,42,0.025)]"><div className="flex items-start justify-between"><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconTone}`}><Icon size={18} /></span><StatusPill status={row?.status ?? "waiting"} label={row?.lastSeen ? "요청 수신" : "기다리는 중"} /></div><h2 className="mt-4 text-[13px] font-bold">{item.title}<span className="ml-2 text-[10px] font-medium text-slate-400">{item.protocol}</span></h2><p className="mt-1 break-all font-mono text-[9px] text-slate-400">{item.endpoint}</p><div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-[10px] text-slate-500"><span>{row?.requestCount ?? 0}회 요청</span><span>{formatDateTime(row?.lastSeen)}</span></div></div>;
      })}
    </div>

    <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
      <Panel title="왕복 시나리오" subtitle="각 단계는 실제 HTTP REST 또는 tRPC 호출로 실행됩니다.">
        <div className="space-y-0">
          {steps.length === 0 ? <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center"><div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm"><RefreshCw size={18} /></div><p className="mt-3 text-[11px] font-semibold text-slate-600">아직 테스트를 실행하지 않았습니다.</p><p className="mt-1 text-[10px] text-slate-400">한 번 실행하면 단계별 응답과 데이터 일치 여부를 확인할 수 있습니다.</p></div> : steps.map((step, index) => <div key={`${step.label}-${index}`} className="flex gap-3 pb-4 last:pb-0"><div className="flex flex-col items-center"><span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${step.status === "success" ? "bg-emerald-50 text-emerald-600" : step.status === "failed" ? "bg-rose-50 text-rose-600" : "bg-orange-50 text-[#E85D04]"}`}>{step.status === "success" ? <Check size={14} /> : step.status === "failed" ? <CircleAlert size={14} /> : <LoaderCircle size={14} className="animate-spin" />}</span>{index < steps.length - 1 && <span className="mt-1 h-full min-h-3 w-px bg-slate-200" />}</div><div className="min-w-0 flex-1 pb-1"><div className="text-[11px] font-bold text-slate-700">{step.label}</div><div className={`mt-1 break-words text-[10px] leading-5 ${step.status === "failed" ? "text-rose-600" : "text-slate-400"}`}>{step.detail}</div></div></div>)}
        </div>
        {result && <div className={`mt-5 rounded-xl border p-4 ${result.passed ? "border-emerald-100 bg-emerald-50/70" : "border-rose-100 bg-rose-50/70"}`}><div className={`flex items-center gap-2 text-[12px] font-bold ${result.passed ? "text-emerald-800" : "text-rose-800"}`}>{result.passed ? <Check size={15} /> : <CircleAlert size={15} />}{result.title}</div><p className={`mt-1 text-[10px] leading-5 ${result.passed ? "text-emerald-800/75" : "text-rose-800/75"}`}>{result.detail}</p></div>}
      </Panel>
      <Panel title="공유 상태 흐름" subtitle="두 앱의 데이터가 같은 중앙 Mock store를 읽고 씁니다.">
        <div className="space-y-3">
          <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-blue-600"><Store size={17} /></span><div><div className="text-[11px] font-bold text-slate-800">사업자 tRPC</div><div className="mt-0.5 text-[9px] text-slate-500">쿠폰 생성·상태 변경·예약 조회</div></div></div></div>
          <div className="flex items-center gap-2 pl-7 text-[9px] font-semibold text-slate-400"><ArrowDown size={13} />중앙 저장소에 이벤트 기록</div>
          <div className="rounded-xl border border-orange-100 bg-orange-50/50 p-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#E85D04]"><RadioTower size={17} /></span><div><div className="text-[11px] font-bold text-slate-800">중앙 Mock 저장소</div><div className="mt-0.5 text-[9px] text-slate-500">단일 인메모리 데이터 원본 · SSE 이벤트</div></div></div></div>
          <div className="flex items-center gap-2 pl-7 text-[9px] font-semibold text-slate-400"><ArrowDown size={13} />동일한 coupon/claim 상태 조회</div>
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-600"><Users size={17} /></span><div><div className="text-[11px] font-bold text-slate-800">소비자 REST</div><div className="mt-0.5 text-[9px] text-slate-500">쿠폰 피드·지갑·예약 요청</div></div></div></div>
        </div>
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-slate-100 bg-white p-3"><Clock3 size={14} className="mt-0.5 shrink-0 text-slate-400" /><p className="text-[9px] leading-4 text-slate-500">사업자 앱 외부 배포본을 연결하려면 `VITE_CENTRAL_MOCK_URL`을 이 대시보드의 API origin으로 설정해야 합니다. 소비자 앱은 `VITE_DANGAM_API_URL`을 사용합니다.</p></div>
      </Panel>
    </div>
  </>;
}
