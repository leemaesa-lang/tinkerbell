import { useRef, useState } from "react";
import { ArrowDown, Check, CircleAlert, LoaderCircle, Play, RadioTower, RefreshCw, Server, Store, Users } from "lucide-react";
import { toast } from "sonner";
import { PageHeading, Panel, StatusPill, formatDateTime } from "@/components/dashboard/Primitives";
import { readMockResponse } from "@/lib/mock-response";
import { trpc } from "@/lib/trpc";

const TEST_REGION_CODE = "1168064000";
type Step = { label: string; detail: string; status: "running" | "success" | "failed" };
type RunResult = { passed: boolean; title: string; detail: string };

function koreaDateKey(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const value = (type: "year" | "month" | "day") => parts.find(part => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "요청 처리에 실패했습니다.";
}

export default function IntegrationsPage() {
  const utils = trpc.useUtils();
  const previewBuild = import.meta.env.DEV;
  const overview = trpc.ops.overview.useQuery(undefined, { enabled: previewBuild, refetchInterval: previewBuild ? 5000 : false, retry: false });
  const updateSupportTicket = trpc.ops.updateSupportTicket.useMutation();
  const createPopupAd = trpc.ops.createPopupAd.useMutation();
  const deletePopupAd = trpc.ops.deletePopupAd.useMutation();
  const previewArtifacts = useRef<{ popupPublicId: string | null }>({ popupPublicId: null });
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [result, setResult] = useState<RunResult | null>(null);

  const runRoundTrip = async () => {
    if (!previewBuild) return;
    if (previewArtifacts.current.popupPublicId) {
      setResult({ passed: false, title: "미리보기 임시 광고 정리 필요", detail: "이전 테스트 팝업을 삭제하지 못했습니다. 기존 팝업 정리 후 다시 실행해 주세요." });
      return;
    }
    setRunning(true);
    setResult(null);
    const executed: Step[] = [];

    const runStep = async (label: string, action: () => Promise<string | void>) => {
      const index = executed.length;
      executed.push({ label, detail: "실행 중", status: "running" });
      setSteps([...executed]);
      try {
        const detail = await action();
        executed[index] = { label, detail: detail || "확인 완료", status: "success" };
        setSteps([...executed]);
      } catch (error) {
        executed[index] = { label, detail: getErrorMessage(error), status: "failed" };
        setSteps([...executed]);
        throw error;
      }
    };

    try {
      if (!overview.isSuccess) throw new Error("미리보기 임시 연동 서버에 연결되지 않았습니다. 운영 연동 서버로 대체 실행하지 않습니다.");

      const requestMock = async <T,>(path: string, init: RequestInit = {}, session?: { header: string; token: string }): Promise<T> => {
        const headers = new Headers(init.headers);
        if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
        if (session) headers.set(session.header, session.token);
        return await readMockResponse<T>(await fetch(path, { ...init, headers }));
      };

      await runStep("중앙 미리보기 연동 서버 상태", async () => {
        const body = await requestMock<{ status?: string }>("/api/health");
        if (body.status !== "ok") throw new Error("중앙 미리보기 연동 서버 상태 확인에 실패했습니다.");
        return "중앙 미리보기 서버 응답 확인";
      });

      const issuedSessions: { merchant?: { sessionToken: string; storePublicId: string }; consumer?: { sessionToken: string } } = {};
      await runStep("사업자·소비자 미리보기 세션", async () => {
        const [merchant, consumer] = await Promise.all([
          requestMock<{ sessionToken: string; storePublicId: string }>("/api/v1/business/preview-session", { method: "POST" }),
          requestMock<{ sessionToken: string }>("/api/v1/consumer/preview-session", { method: "POST" }),
        ]);
        if (!merchant.sessionToken || !merchant.storePublicId || !consumer.sessionToken) throw new Error("미리보기 세션 정보가 완전하지 않습니다.");
        issuedSessions.merchant = merchant;
        issuedSessions.consumer = consumer;
        return "서버 발급 세션 확인";
      });

      const merchantSession = issuedSessions.merchant;
      const consumerSession = issuedSessions.consumer;
      if (!merchantSession || !consumerSession) throw new Error("미리보기 세션을 만들지 못했습니다.");
      const merchantToken = merchantSession.sessionToken;
      const storePublicId = merchantSession.storePublicId;
      const consumerToken = consumerSession.sessionToken;
      const business = <T,>(path: string, init: RequestInit = {}) => requestMock<T>(path, init, { header: "X-Preview-Merchant-Session", token: merchantToken });
      const consumer = <T,>(path: string, init: RequestInit = {}) => requestMock<T>(path, init, { header: "X-Preview-Consumer-Session", token: consumerToken });
      const startsOn = koreaDateKey(new Date());
      const endsOn = koreaDateKey(new Date(Date.now() + 7 * 86400000));
      const runTag = Date.now().toString(36);
      const couponPath = `/api/v1/business/stores/${encodeURIComponent(storePublicId)}/coupons`;
      let couponId = "";

      await runStep("사업자 쿠폰 생성·활성화", async () => {
        const created = await business<{ publicId: string }>(couponPath, {
          method: "POST",
          headers: { "Idempotency-Key": crypto.randomUUID() },
          body: JSON.stringify({
            title: `미리보기 연동 쿠폰 ${runTag}`,
            description: "대시보드 왕복 연동 확인용 합성 쿠폰입니다.",
            couponType: "discount", discountType: "percent", discountValue: 10, originalPrice: 5000,
            startsAt: startsOn, endsAt: endsOn, issueQuantity: 10, distributionMultiplier: 3,
            targetMode: "region", targetScope: "dong", targetAreaLevel: null, targetDistrictCode: null,
            targetDongCodes: [TEST_REGION_CODE], gender: "all", ageBands: [], mediaItems: [],
          }),
        });
        couponId = created.publicId;
        await business(`${couponPath}/${encodeURIComponent(couponId)}/status`, { method: "PATCH", body: JSON.stringify({ status: "active" }) });
        return "사업자 앱 연결에서 합성 쿠폰 생성 및 활성화";
      });

      let claimId = "";
      await runStep("소비자 피드에서 쿠폰 확인·수령", async () => {
        const feed = await consumer<Array<{ id: string }>>(`/api/v1/coupons?regionCodes=${encodeURIComponent(TEST_REGION_CODE)}`);
        if (!feed.some(row => row.id === couponId)) throw new Error("사업자 쿠폰이 공식 행정동 대상 소비자 피드에 없습니다.");
        const claim = await consumer<{ id?: string }>(`/api/v1/coupons/${encodeURIComponent(couponId)}/claims`, {
          method: "POST",
          headers: { "Idempotency-Key": crypto.randomUUID() },
          body: JSON.stringify({ selectedDongCode: TEST_REGION_CODE }),
        });
        if (!claim.id) throw new Error("소비자 쿠폰 받기 응답에 ID가 없습니다.");
        claimId = claim.id;
        return "사업자 쿠폰이 행정동 피드와 소비자 쿠폰 수령 내역에 반영";
      });

      await runStep("사업자 쿠폰 사용 완료", async () => {
        const consumerWallet = await consumer<Array<{ id: string; effective_status: string }>>("/api/v1/me/coupons");
        if (!consumerWallet.some(row => row.id === claimId && row.effective_status === "available")) throw new Error("새 쿠폰 수령 기록이 지갑에 대기 상태로 나타나지 않았습니다.");
        const claims = await business<Array<{ publicId: string }>>(`/api/v1/business/stores/${encodeURIComponent(storePublicId)}/coupon-claims?status=available&limit=200`);
        const claim = claims.find(row => row.publicId === claimId);
        if (!claim) throw new Error("소비자 쿠폰 수령 기록이 사업자 목록에 나타나지 않았습니다.");
        const path = `/api/v1/business/stores/${encodeURIComponent(storePublicId)}/coupon-redemptions`;
        const request: RequestInit = { method: "POST", headers: { "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify({ claimId, pin: "1234" }) };
        await business(path, request);
        const usage = await business<Array<{ claimId: string }>>(`/api/v1/business/stores/${encodeURIComponent(storePublicId)}/coupon-usages`);
        if (!usage.some(row => row.claimId === claimId)) throw new Error("사업자 사용 내역에서 사용 확인번호로 처리된 쿠폰을 찾지 못했습니다.");
        return "사업자 쿠폰 수령 기록 및 사용 확인번호 처리 확인";
      });

      await runStep("소비자 지갑·관리자 쿠폰 반영", async () => {
        const wallet = await consumer<Array<{ id: string; effective_status: string }>>("/api/v1/me/coupons");
        if (!wallet.some(row => row.id === claimId && row.effective_status === "redeemed")) throw new Error("사업자 사용 완료가 소비자 지갑에 반영되지 않았습니다.");
        const rows = await utils.ops.coupons.fetch(undefined);
        if (!rows.some(row => row.publicId === couponId)) throw new Error("관리자 쿠폰 목록에서 같은 레코드를 찾지 못했습니다.");
        return "같은 쿠폰·쿠폰 수령 상태가 소비자 지갑과 관리자 쿠폰 화면에 반영";
      });

      let consumerTicketId = "";
      let merchantTicketId = "";
      await runStep("소비자·사업자 문의 → 관리자 문의함", async () => {
        const consumerTicket = await consumer<{ ticketId: string }>("/api/v1/consumer/support/inquiries", {
          method: "POST",
          body: JSON.stringify({ type: "app_other", title: `[미리보기 연동 확인] 소비자 ${runTag}`, content: "관리자 문의함 연동 확인을 위한 합성 미리보기 문의입니다." }),
        });
        const merchantTicket = await business<{ ticketId: string }>("/api/v1/business/support/inquiries", {
          method: "POST",
          body: JSON.stringify({ type: "system_other", content: `[미리보기 연동 확인] 사업자 ${runTag} · 합성 문의입니다.`, contactPhone: "01012345678" }),
        });
        consumerTicketId = consumerTicket.ticketId;
        merchantTicketId = merchantTicket.ticketId;
        const [consumerQueue, merchantQueue] = await Promise.all([
          utils.ops.supportTickets.fetch({ ownerApp: "consumer" }),
          utils.ops.supportTickets.fetch({ ownerApp: "merchant" }),
        ]);
        if (!consumerQueue.tickets.some(ticket => ticket.ticketId === consumerTicketId) || !merchantQueue.tickets.some(ticket => ticket.ticketId === merchantTicketId)) {
          throw new Error("소비자·사업자 문의가 각각의 관리자 문의함에 나타나지 않았습니다.");
        }
        await updateSupportTicket.mutateAsync({ ticketId: consumerTicketId, status: "in_progress" });
        const refreshedQueue = await utils.ops.supportTickets.fetch({ ownerApp: "consumer" });
        if (!refreshedQueue.tickets.some(ticket => ticket.ticketId === consumerTicketId && ticket.status === "in_progress")) {
          throw new Error("관리자 문의 처리 상태 변경이 미리보기 문의함에 반영되지 않았습니다.");
        }
        return "양쪽 문의가 분리된 관리자 문의함에 표시되고 상태 변경도 확인";
      });

      await runStep("소비자 커뮤니티 신고 → 관리자 신고 목록", async () => {
        const report = await consumer<{ publicId: string }>("/api/v1/consumer/me/reports", {
          method: "POST",
          headers: { "Idempotency-Key": crypto.randomUUID() },
          body: JSON.stringify({ targetType: "community", category: "other", targetSourceKey: `preview-integration-${runTag}`, targetLabel: `연동 확인 모임 ${runTag}` }),
        });
        if (!report.publicId) throw new Error("소비자 신고 응답에 ID가 없습니다.");
        const adminActivity = await utils.ops.consumerActivity.fetch(undefined);
        if (!adminActivity.reports.some(row => row.publicId === report.publicId)) throw new Error("소비자 신고가 관리자 커뮤니티 신고 목록에 나타나지 않았습니다.");
        return "소비자 미리보기 신고가 관리자 커뮤니티 관리에 반영";
      });

      await runStep("모임 제휴 광고 지역 연동 서버·개인정보 경계", async () => {
        const partnerAds = await consumer<Array<Record<string, unknown>>>(`/api/v1/consumer/partner-stores?regionCodes=${encodeURIComponent(TEST_REGION_CODE)}`);
        const forbiddenKeys = new Set(["latitude", "longitude", "distance", "distanceM", "distanceKm", "radiusKm", "phone", "pin", "targetDongCodes", "targetRegions", "internalId"]);
        const leaked = partnerAds.flatMap(ad => Object.keys(ad).filter(key => forbiddenKeys.has(key)));
        if (leaked.length) throw new Error(`제휴 광고 응답에 보호 대상 필드가 포함됐습니다: ${[...new Set(leaked)].join(", ")}`);
        const invalidResponse = await fetch(`/api/v1/consumer/partner-stores?regionCodes=${encodeURIComponent("역삼1동")}`, { headers: { "X-Preview-Consumer-Session": consumerToken } });
        if (invalidResponse.status !== 400) throw new Error("행정동 이름을 공식 코드 대신 허용했습니다.");
        return `공식 10자리 코드로 조회 성공 · 적격 광고 ${partnerAds.length}건 · 위치/연락처 내부 필드 미노출`;
      });

      await runStep("관리자 팝업 → 양 앱 피드 확인", async () => {
        const created = await createPopupAd.mutateAsync({
          title: `미리보기 연동 팝업 ${runTag}`,
          enabled: true,
          audiences: ["consumer", "merchant"],
          regionTarget: { targetScope: "nationwide", targetAreaLevel: null, targetDistrictCode: null, targetDongCodes: [] },
          startsAt: null,
          endsAt: null,
          priority: 0,
          media: [{ id: `preview-${runTag}`, kind: "image", name: "preview-integration.png", mimeType: "image/png", dataUrl: "data:image/png;base64,AA==", exposureSeconds: 20 }],
        });
        previewArtifacts.current.popupPublicId = created.publicId;
        const [consumerAds, merchantAds, adminAds] = await Promise.all([
          consumer<Array<{ publicId: string }>>("/api/v1/consumer/popup-ads"),
          business<Array<{ publicId: string }>>("/api/v1/business/popup-ads"),
          utils.ops.popupAds.fetch(undefined),
        ]);
        if (!consumerAds.some(ad => ad.publicId === created.publicId) || !merchantAds.some(ad => ad.publicId === created.publicId) || !adminAds.some(ad => ad.publicId === created.publicId)) {
          throw new Error("관리자 팝업 광고가 소비자·사업자 피드에 같은 ID로 나타나지 않았습니다.");
        }
        return "관리자 미리보기 광고가 소비자·사업자 피드에 표시됨";
      });

      await runStep("미리보기 테스트 팝업 정리", async () => {
        const popupPublicId = previewArtifacts.current.popupPublicId;
        if (popupPublicId) {
          await deletePopupAd.mutateAsync({ publicId: popupPublicId });
          previewArtifacts.current.popupPublicId = null;
          await utils.ops.popupAds.invalidate();
        }
        return "양 앱 피드 확인 후 합성 팝업 광고 삭제";
      });

      await Promise.all([
        utils.ops.overview.invalidate(),
        utils.ops.events.invalidate(),
        utils.ops.coupons.invalidate(),
        utils.ops.consumerActivity.invalidate(),
        utils.ops.supportTickets.invalidate(),
        utils.ops.popupAds.invalidate(),
      ]);
      setResult({
        passed: true,
        title: "미리보기 세 앱 연동 확인 완료",
        detail: "쿠폰·사용 확인번호·문의·커뮤니티 신고·팝업 광고의 앱 간 표시를 확인했습니다. 체험단 자료는 조회·생성·변경하지 않습니다. 합성 문의/신고와 쿠폰·수령 기록은 미리보기에 남고, 테스트 팝업은 삭제했습니다. 실제 운영 DB 연결 결과는 포함되지 않습니다.",
      });
      toast.success("미리보기 세 앱 연동 점검을 통과했습니다.");
    } catch (error) {
      const message = getErrorMessage(error);
      setResult({ passed: false, title: "미리보기 연동 점검 실패", detail: message });
      toast.error(message);
    } finally {
      const popupPublicId = previewArtifacts.current.popupPublicId;
      if (popupPublicId) {
        try {
          await deletePopupAd.mutateAsync({ publicId: popupPublicId });
          previewArtifacts.current.popupPublicId = null;
          await utils.ops.popupAds.invalidate();
          executed.push({ label: "실패 후 테스트 팝업 정리", detail: "임시 미리보기 광고를 삭제했습니다.", status: "success" });
          setSteps([...executed]);
        } catch (error) {
          const message = `임시 팝업 광고를 삭제하지 못했습니다: ${getErrorMessage(error)}`;
          executed.push({ label: "테스트 팝업 정리 필요", detail: message, status: "failed" });
          setSteps([...executed]);
          setResult({ passed: false, title: "미리보기 테스트 광고 정리 필요", detail: message });
          toast.error(message);
        }
      }
      setRunning(false);
      void overview.refetch();
    }
  };

  const connections = overview.data?.connections;
  const previewReady = previewBuild && overview.isSuccess;
  const cards = [
    { key: "consumerRest", title: "소비자 앱", protocol: "연동 상태", endpoint: "지역 쿠폰 · 신고 · 제휴 광고 · 팝업", icon: Users, tone: "orange" as const, row: connections?.consumerRest },
    { key: "businessRest", title: "사업자 앱", protocol: "연동 상태", endpoint: "쿠폰 · 문의 · 팝업", icon: Store, tone: "blue" as const, row: connections?.businessRest },
    { key: "dashboard", title: "관리자 대시보드", protocol: "연동 상태", endpoint: "쿠폰 · 문의 · 신고 · 광고", icon: Server, tone: "violet" as const, row: undefined },
  ];

  return <>
    <PageHeading
      eyebrow="미리보기 앱 연동"
      title="앱 연동 상태"
      description="기존 관리자 메뉴에서 소비자·사업자 미리보기 데이터가 같은 중앙 미리보기 저장소를 왕복하는지 확인합니다."
      action={
        <button
          type="button"
          onClick={() => void runRoundTrip()}
          disabled={running || !previewReady}
          title={previewReady ? "미리보기 왕복 시나리오 실행" : "미리보기 연동 서버 연결 후 실행할 수 있습니다."}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#FF6F0F] px-4 text-[15px] font-bold text-white shadow-sm shadow-orange-200 transition hover:bg-[#E85D04] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {running ? <LoaderCircle size={17} className="animate-spin" /> : <Play size={16} fill="currentColor" />}
          {running ? "점검 중" : previewReady ? "미리보기 연동 점검" : "미리보기 연동 서버 대기"}
        </button>
      }
    />

    <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[15px] font-extrabold leading-6 text-amber-950">
      이 화면은 개발 미리보기 전용입니다. 요청은 휘발성 임시 저장소만 사용하며 실제 운영 데이터베이스 조회·저장, 결제, 문자·푸시 발송은 하지 않습니다. 점검은 테스트용 쿠폰 발급·수령 내역·문의·신고만 미리보기에 추가하고, 체험단 자료는 읽거나 생성·변경하지 않습니다. 팝업 광고는 확인 직후 삭제하며 나머지 테스트 기록은 미리보기 초기화 또는 서버 재시작 때 사라집니다.
    </div>

    <div className="mb-5 grid gap-3 md:grid-cols-3">
      {cards.map(item => {
        const Icon = item.icon;
        const tone = item.tone === "orange" ? "bg-orange-50 text-[#E85D04]" : item.tone === "blue" ? "bg-blue-50 text-blue-600" : "bg-violet-50 text-violet-600";
        const ready = item.key === "dashboard" ? previewReady : Boolean(item.row?.lastSeen);
        return (
          <div key={item.key} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_4px_18px_rgba(15,23,42,0.025)]">
            <div className="flex items-start justify-between">
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon size={18} /></span>
              <StatusPill status={ready ? "active" : "waiting"} label={ready ? "미리보기 응답" : "미연결"} />
            </div>
            <h2 className="mt-4 text-[15px] font-extrabold text-slate-900">{item.title}{" "}<span className="ml-2 text-[15px] font-bold text-slate-500">{item.protocol}</span></h2>
            <p className="mt-1 break-words text-[15px] font-bold text-slate-600">{item.endpoint}</p>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[15px] font-bold text-slate-600">
              <span>{item.key === "dashboard" ? (ready ? "중앙 미리보기 저장소 연결" : "미리보기 연동 서버 응답 대기") : `${item.row?.requestCount ?? 0}회 요청`}</span>
              <span>{item.key === "dashboard" ? "운영 데이터베이스 미연결" : formatDateTime(item.row?.lastSeen)}</span>
            </div>
          </div>
        );
      })}
    </div>

    <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
      <Panel title="미리보기 왕복 시나리오" subtitle="서버가 발급한 테스트 세션으로 소비자·사업자 앱과 관리자 미리보기 사이의 데이터 왕복을 확인합니다.">
        <div className="space-y-0">
          {steps.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm"><RefreshCw size={18} /></div>
              <p className="mt-3 text-[15px] font-bold text-slate-700">아직 미리보기 점검을 실행하지 않았습니다.</p>
              <p className="mt-1 text-[15px] font-bold text-slate-600">실행하면 단계별 데이터가 각 앱과 관리자 메뉴에 반영되는지 확인합니다.</p>
            </div>
          ) : steps.map((step, index) => (
            <div key={`${step.label}-${index}`} className="flex gap-3 pb-4 last:pb-0">
              <div className="flex flex-col items-center">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${step.status === "success" ? "bg-emerald-50 text-emerald-600" : step.status === "failed" ? "bg-rose-50 text-rose-600" : "bg-orange-50 text-[#E85D04]"}`}>
                  {step.status === "success" ? <Check size={14} /> : step.status === "failed" ? <CircleAlert size={14} /> : <LoaderCircle size={14} className="animate-spin" />}
                </span>
                {index < steps.length - 1 && <span className="mt-1 h-full min-h-3 w-px bg-slate-200" />}
              </div>
              <div className="min-w-0 flex-1 pb-1">
                <div className="text-[15px] font-bold text-slate-800">{step.label}</div>
                <div className={`mt-1 break-words text-[15px] font-bold leading-6 ${step.status === "failed" ? "text-rose-600" : "text-slate-600"}`}>{step.detail}</div>
              </div>
            </div>
          ))}
        </div>
        {result && (
          <div className={`mt-5 rounded-xl border p-4 ${result.passed ? "border-emerald-100 bg-emerald-50/70" : "border-rose-100 bg-rose-50/70"}`}>
            <div className={`flex items-center gap-2 text-[15px] font-extrabold ${result.passed ? "text-emerald-800" : "text-rose-800"}`}>
              {result.passed ? <Check size={17} /> : <CircleAlert size={17} />}{result.title}
            </div>
            <p className={`mt-1 text-[15px] font-bold leading-6 ${result.passed ? "text-emerald-800/80" : "text-rose-800/80"}`}>{result.detail}</p>
          </div>
        )}
      </Panel>

      <Panel title="관리 메뉴로 들어오는 데이터" subtitle="중복 메뉴를 만들지 않고 기존 운영 화면을 사용합니다.">
        <div className="space-y-3">
          <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4">
            <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-blue-600"><Store size={17} /></span><div><div className="text-[15px] font-extrabold text-slate-800">사업자 → 소비자·관리자</div><div className="mt-0.5 text-[15px] font-bold text-slate-600">쿠폰 발행·수령·사용 확인번호·사용 상태</div></div></div>
          </div>
          <div className="flex items-center gap-2 pl-7 text-[15px] font-bold text-slate-600"><ArrowDown size={15} />미리보기 중앙 상태를 공유</div>
          <div className="rounded-xl border border-orange-100 bg-orange-50/50 p-4">
            <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#E85D04]"><RadioTower size={17} /></span><div><div className="text-[15px] font-extrabold text-slate-800">기존 관리자 화면</div><div className="mt-0.5 text-[15px] font-bold text-slate-600">쿠폰·문의·커뮤니티 신고·팝업 광고</div></div></div>
          </div>
          <div className="flex items-center gap-2 pl-7 text-[15px] font-bold text-slate-600"><ArrowDown size={15} />양 앱 요청·응답 확인</div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-slate-600"><Users size={17} /></span><div><div className="text-[15px] font-extrabold text-slate-800">소비자·사업자 피드</div><div className="mt-0.5 text-[15px] font-bold text-slate-600">문의·신고·팝업·행정동·구독·성인 제한 광고</div></div></div>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[15px] font-bold leading-6 text-amber-950">
            이 점검은 미리보기 연동만 확인합니다. 실제 운영 데이터베이스 연동·저장 및 운영 데이터 검증은 별도 단계입니다.
          </div>
        </div>
      </Panel>
    </div>
  </>;
}
