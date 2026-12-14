import { useMemo, useState } from "react";
import { Plus, Search, Settings2, TicketPercent } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  PageHeading,
  Panel,
  StatusPill,
  formatDate,
  formatCount,
} from "@/components/dashboard/Primitives";
import { CouponModerationQueue } from "@/components/dashboard/CouponModerationQueue";
import { AdultCouponApprovalQueue } from "@/components/dashboard/AdultCouponApprovalQueue";
import { TrialCouponList } from "@/components/dashboard/TrialCouponList";
import { CouponDistributionRulesPanel } from "@/components/dashboard/CouponDistributionRulesPanel";
import { HqPromotionCampaigns } from "@/pages/HqPromotionCampaigns";
import { trpc } from "@/lib/trpc";

const STORE_ID = "550e8400-e29b-41d4-a716-446655440001";
const koreaDateKey = (date: Date) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = (type: "year" | "month" | "day") =>
    parts.find(part => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
};

function PreviewCouponsPage() {
  const [activeTab, setActiveTab] = useState<"general" | "hq">("general");
  const [generalSubTab, setGeneralSubTab] = useState<"coupons" | "trial" | "adult">(
    "coupons"
  );
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [settingsCouponId, setSettingsCouponId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("10");
  const [quantity, setQuantity] = useState("50");
  const [issueLimitDrafts, setIssueLimitDrafts] = useState<
    Record<string, string>
  >({});
  const utils = trpc.useUtils();
  const coupons = trpc.ops.generalCoupons.useQuery(undefined, {
    refetchInterval: 7000,
  });
  const adultReviews = trpc.ops.adultCouponReviews.useQuery(undefined, {
    refetchInterval: 7000,
  });
  const trialCoupons = trpc.ops.trialCoupons.useQuery(undefined, {
    refetchInterval: 7000,
  });
  const ageRestrictedCoupons = trpc.ops.ageRestrictedCoupons.useQuery(undefined, {
    refetchInterval: 7000,
  });
  const create = trpc.ops.createCoupon.useMutation();
  const setAdminStatus = trpc.ops.setCouponStatus.useMutation();
  const setAdultOnly = trpc.ops.setCouponAdultOnly.useMutation();
  const setIssueLimit = trpc.ops.setCouponIssueQuantityLimit.useMutation();
  const ageRestrictedIds = useMemo(
    () => new Set((ageRestrictedCoupons.data ?? []).map(item => item.coupon.publicId)),
    [ageRestrictedCoupons.data]
  );
  const ordinaryCoupons = useMemo(
    () => (coupons.data ?? [])
      .filter(row => !ageRestrictedIds.has(row.publicId))
      .filter(row => row.adultApprovalStatus !== "pending_approval" && row.status !== "pending_approval")
      .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime()),
    [coupons.data, ageRestrictedIds]
  );
  const rows = useMemo(
    () => ordinaryCoupons.filter(row =>
      `${row.title} ${row.publicId}`.toLowerCase().includes(search.toLowerCase())
      && (filter === "all" || row.status === filter)
    ),
    [ordinaryCoupons, search, filter]
  );
  const trialRows = useMemo(
    () => (trialCoupons.data ?? [])
      .filter(row => !ageRestrictedIds.has(row.publicId))
      .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime()),
    [trialCoupons.data, ageRestrictedIds]
  );

  const toggleStatus = async (couponId: string, status: string) => {
    const next = status === "active" ? "paused" : "active";
    try {
      await setAdminStatus.mutateAsync({
        couponPublicId: couponId,
        status: next,
      });
      await Promise.all([
        utils.ops.coupons.invalidate(),
        utils.ops.generalCoupons.invalidate(),
        utils.ops.studentRewardCouponOptions.invalidate(),
        utils.ops.overview.invalidate(),
      ]);
      toast.success(
        next === "active" ? "쿠폰을 활성화했습니다." : "쿠폰을 중지했습니다."
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "쿠폰 상태 변경 실패"
      );
    }
  };

  const toggleAdultOnly = async (couponId: string, current: boolean) => {
    const next = !current;
    if (
      !next &&
      !window.confirm(
        "성인 전용을 해제하면 미성년 또는 연령 미확인 계정에 쿠폰이 노출될 수 있습니다. 설정을 해제할까요?"
      )
    )
      return;
    try {
      await setAdultOnly.mutateAsync({
        couponPublicId: couponId,
        isAdultOnly: next,
      });
      await Promise.all([
        utils.ops.coupons.invalidate(),
        utils.ops.generalCoupons.invalidate(),
        utils.ops.adultCouponReviews.invalidate(),
        utils.ops.ageRestrictedCoupons.invalidate(),
        utils.ops.studentRewardCouponOptions.invalidate(),
        utils.ops.events.invalidate(),
      ]);
      toast.success(next
        ? "19세 이상 인증 소비자에게만 노출되도록 제한했습니다."
        : "19세 이상 제한을 해제했습니다. 쿠폰 발행 상태는 변경되지 않았습니다.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "성인 전용 상태 변경 실패"
      );
    }
  };

  const saveIssueLimit = async (couponId: string) => {
    const rawValue = issueLimitDrafts[couponId]?.trim() ?? "";
    const issueQuantityLimit = Number(rawValue);
    if (
      !rawValue ||
      !Number.isInteger(issueQuantityLimit) ||
      issueQuantityLimit < 0 ||
      issueQuantityLimit > 1_000_000
    ) {
      toast.error(
        "이벤트 발급 상한은 0~1,000,000 사이의 정수로 입력해 주세요."
      );
      return;
    }
    try {
      await setIssueLimit.mutateAsync({
        couponPublicId: couponId,
        issueQuantityLimit,
      });
      await Promise.all([
        utils.ops.coupons.invalidate(),
        utils.ops.generalCoupons.invalidate(),
        utils.ops.studentRewardCouponOptions.invalidate(),
        utils.ops.events.invalidate(),
      ]);
      setIssueLimitDrafts(current => {
        const next = { ...current };
        delete next[couponId];
        return next;
      });
      toast.success("이벤트 쿠폰 발급 상한을 저장했습니다.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "이벤트 발급 상한 변경 실패"
      );
    }
  };

  const openCouponSettings = (
    couponId: string,
    issueQuantityOverride: number | null
  ) => {
    setIssueLimitDrafts(current => ({
      ...current,
      [couponId]:
        issueQuantityOverride == null ? "" : String(issueQuantityOverride),
    }));
    setSettingsCouponId(couponId);
  };

  const closeCouponSettings = () => {
    if (settingsCouponId) {
      setIssueLimitDrafts(current => {
        const next = { ...current };
        delete next[settingsCouponId];
        return next;
      });
    }
    setSettingsCouponId(null);
  };

  const settingsCoupon = coupons.data?.find(
    coupon => coupon.publicId === settingsCouponId
  );
  const settingsIssueLimitValue = settingsCoupon
    ? (issueLimitDrafts[settingsCoupon.publicId] ??
      (settingsCoupon.issueQuantityOverride == null
        ? ""
        : String(settingsCoupon.issueQuantityOverride)))
    : "";

  const createCoupon = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim()) return;
    const startsOn = koreaDateKey(new Date());
    const endsOn = koreaDateKey(new Date(Date.now() + 30 * 86400000));
    try {
      const created = await create.mutateAsync({
        storePublicId: STORE_ID,
        idempotencyKey: crypto.randomUUID(),
        title: title.trim(),
        description: "새로운 할인 혜택입니다.",
        couponType: "discount",
        discountMode: "rate",
        discountValue: Number(amount),
        originalPrice: 5000,
        startsOn,
        endsOn,
        quantity: Number(quantity),
        distributionMultiplier: 3,
        targetMode: "region",
        targetScope: "dong",
        targetAreaLevel: null,
        targetDistrictCode: null,
        targetDongCodes: ["1168064000"],
        targetGender: "all",
        targetAges: [],
        mediaAssetPublicIds: [],
      });
      await setAdminStatus.mutateAsync({
        couponPublicId: created.publicId,
        status: "active",
      });
      await Promise.all([
        utils.ops.coupons.invalidate(),
        utils.ops.generalCoupons.invalidate(),
        utils.ops.ageRestrictedCoupons.invalidate(),
        utils.ops.overview.invalidate(),
        utils.ops.events.invalidate(),
      ]);
      toast.success("쿠폰이 등록되었습니다.");
      setTitle("");
      setCreateOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "쿠폰 생성 실패");
    }
  };

  return (
    <>
      <PageHeading
        title="쿠폰 관리"
        description="일반 사업자 쿠폰 현황과 본사 지원 프로모션 발행을 관리합니다."
        action={
          activeTab === "general" && generalSubTab === "coupons" ? (
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#FF6F0F] px-4 text-[15px] font-bold text-white shadow-sm shadow-orange-200 hover:bg-[#E85D04]"
            >
              <Plus size={16} /> 쿠폰 생성
            </button>
          ) : undefined
        }
      />
      <CouponDistributionRulesPanel />
      <div
        role="tablist"
        aria-label="쿠폰 관리 탭"
        className="mb-4 flex flex-wrap gap-2 border-b border-slate-200"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "general"}
          onClick={() => setActiveTab("general")}
          className={`min-h-12 rounded-t-xl border-b-2 px-4 text-[15px] font-extrabold transition ${activeTab === "general" ? "border-[#FF6F0F] text-orange-800" : "border-transparent text-slate-700 hover:text-slate-950"}`}
        >
              일반 쿠폰 관리
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "hq"}
          onClick={() => setActiveTab("hq")}
          className={`min-h-12 rounded-t-xl border-b-2 px-4 text-[15px] font-extrabold transition ${activeTab === "hq" ? "border-[#FF6F0F] text-orange-800" : "border-transparent text-slate-700 hover:text-slate-950"}`}
        >
          본사 지원·프로모션 발행
        </button>
      </div>
      {activeTab === "hq" ? (
        <div className="space-y-5">
          {coupons.isPending || ageRestrictedCoupons.isPending ? <Panel title="일반 쿠폰 후속 관리"><div className="py-12 text-center text-[15px] font-semibold text-slate-600">쿠폰 분류 정보를 불러오는 중입니다.</div></Panel>
            : coupons.isError || ageRestrictedCoupons.isError ? <Panel title="일반 쿠폰 후속 관리"><div className="py-12 text-center text-[15px] font-semibold text-rose-700">쿠폰 분류 정보를 불러오지 못했습니다. 목록은 표시하지 않습니다.</div></Panel>
              : <CouponModerationQueue coupons={ordinaryCoupons} />}
          <HqPromotionCampaigns />
        </div>
      ) : (
        <>
          <div
            role="tablist"
            aria-label="쿠폰 분류"
            className="mb-4 flex flex-wrap gap-2 border-b border-slate-200"
          >
            <button
              type="button"
              role="tab"
              aria-selected={generalSubTab === "coupons"}
              onClick={() => setGeneralSubTab("coupons")}
              className={`min-h-11 rounded-t-xl border-b-2 px-4 text-[15px] font-bold transition ${generalSubTab === "coupons" ? "border-orange-600 text-orange-800" : "border-transparent text-slate-700 hover:text-slate-950"}`}
            >
              일반 쿠폰
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={generalSubTab === "trial"}
              onClick={() => setGeneralSubTab("trial")}
              className={`inline-flex min-h-11 items-center gap-2 rounded-t-xl border-b-2 px-4 text-[15px] font-bold transition ${generalSubTab === "trial" ? "border-orange-600 text-orange-800" : "border-transparent text-slate-700 hover:text-slate-950"}`}
            >
              체험단 쿠폰
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[13px] font-extrabold text-slate-700">{trialRows.length}건</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={generalSubTab === "adult"}
              onClick={() => setGeneralSubTab("adult")}
              className={`inline-flex min-h-11 items-center gap-2 rounded-t-xl border-b-2 px-4 text-[15px] font-bold transition ${generalSubTab === "adult" ? "border-orange-600 text-orange-800" : "border-transparent text-slate-700 hover:text-slate-950"}`}
            >
              19세 전용 쿠폰 심사
              <span className="rounded-full bg-rose-100 px-3 py-1.5 text-[14px] font-extrabold text-rose-900">
                {ageRestrictedCoupons.isPending ? "확인 중" : ageRestrictedCoupons.isError ? "조회 실패" : `${ageRestrictedCoupons.data?.length ?? 0}건`}
              </span>
            </button>
          </div>
          {generalSubTab === "adult" ? (
            <AdultCouponApprovalQueue
              items={ageRestrictedCoupons.data ?? []}
              isPending={ageRestrictedCoupons.isPending}
              isError={ageRestrictedCoupons.isError}
              pendingCount={adultReviews.data?.length ?? 0}
            />
          ) : generalSubTab === "trial" ? (
            <TrialCouponList
              coupons={trialRows}
              isPending={trialCoupons.isPending || ageRestrictedCoupons.isPending}
              isError={trialCoupons.isError || ageRestrictedCoupons.isError}
            />
          ) : (
            <>
              <Panel
                title="일반 쿠폰 목록"
                subtitle={`${rows.length}개 표시 · 이벤트 발급 상한은 관리자 설정값`}
                action={
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <label className="relative text-[14px] font-bold">
                      <Search
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                      />
                      <input
                        value={search}
                        onChange={event => setSearch(event.target.value)}
                        placeholder="쿠폰 검색"
                        className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-[15px] font-bold outline-none focus:border-orange-400 sm:w-48"
                      />
                    </label>
                    <select
                      value={filter}
                      onChange={event => setFilter(event.target.value)}
                      aria-label="쿠폰 상태 필터"
                      className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-[15px] font-bold text-slate-700 outline-none focus:border-orange-400"
                    >
                      <option value="all">전체 상태</option>
                      <option value="active">활성</option>
                      <option value="paused">중지</option>
                      <option value="draft">초안</option>
                      <option value="pending_review">
                        무료 쿠폰 검토 대기
                      </option>
                      <option value="rejected">반려</option>
                      <option value="ended">종료</option>
                      <option value="closed">마감</option>
                    </select>
                  </div>
                }
              >
                {coupons.isPending || ageRestrictedCoupons.isPending ? (
                  <div className="py-16 text-center text-[15px] font-bold text-slate-600">
                    쿠폰을 불러오는 중입니다.
                  </div>
                ) : coupons.isError || ageRestrictedCoupons.isError ? (
                  <div className="py-16 text-center text-[15px] font-bold text-rose-700">
                    쿠폰 분류 정보를 확인할 수 없어 목록을 표시하지 않습니다.
                  </div>
                ) : rows.length === 0 ? (
                  <div className="py-16 text-center">
                    <TicketPercent
                      size={24}
                      className="mx-auto text-slate-300"
                    />
                    <p className="mt-3 text-[15px] font-bold text-slate-500">
                      쿠폰이 없습니다.
                    </p>
                  </div>
                ) : (
                  <>
                  <div className="space-y-3 p-3 lg:hidden">
                    {rows.map(row => {
                      const currentCapacity = row.issueQuantityOverride ?? row.quantity * row.distributionMultiplier;
                      const held = Math.max(0, row.issuedCount - row.usedCount);
                      return <article key={row.publicId} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="break-words text-[15px] font-extrabold text-slate-900">{row.title}</div><div className="mt-1 break-all font-mono text-[12px] font-semibold text-slate-500">{row.publicId}</div></div><StatusPill status={row.status} /></div>
                        <div className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
                          <div className="rounded-lg bg-slate-50 p-2.5"><div className="font-semibold text-slate-500">수령 / 발급 용량</div><div className="mt-1 font-extrabold text-slate-900">{formatCount(row.issuedCount)} / {formatCount(currentCapacity)}</div><div className="mt-1 text-slate-600">잔여 발급 {formatCount(row.remaining)}개</div></div>
                          <div className="rounded-lg bg-slate-50 p-2.5"><div className="font-semibold text-slate-500">사용 현황</div><div className="mt-1 font-extrabold text-slate-900">사용 {formatCount(row.usedCount)}개</div><div className="mt-1 text-slate-600">미사용 보유 {formatCount(held)}개</div></div>
                          <div className="rounded-lg bg-slate-50 p-2.5"><div className="font-semibold text-slate-500">이벤트 무료 발급 상한</div><div className="mt-1 font-extrabold text-slate-900">{row.issueQuantityOverride == null ? "미설정" : `${formatCount(row.issueQuantityOverride)}개`}</div></div>
                          <div className="rounded-lg bg-slate-50 p-2.5"><div className="font-semibold text-slate-500">유효 기간</div><div className="mt-1 font-extrabold text-slate-900">{formatDate(row.startsOn)} – {formatDate(row.endsOn)}</div></div>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button type="button" onClick={() => openCouponSettings(row.publicId, row.issueQuantityOverride ?? null)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-[14px] font-bold text-slate-700 hover:bg-slate-50"><Settings2 size={15} /> 설정</button>
                          {["active", "paused", "draft"].includes(row.status) && <button type="button" onClick={() => void toggleStatus(row.publicId, row.status)} disabled={setAdminStatus.isPending} className={`h-10 rounded-lg px-3 text-[14px] font-bold disabled:opacity-50 ${row.status === "active" ? "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}>{row.status === "active" ? "일시 중지" : row.status === "paused" ? "재개" : "발행"}</button>}
                        </div>
                      </article>;
                    })}
                  </div>
                  <div className="hidden lg:block">
                    <table className="w-full table-fixed border-collapse text-left text-[13px] font-semibold">
                      <colgroup><col className="w-[22%]" /><col className="w-[10%]" /><col className="w-[22%]" /><col className="w-[18%]" /><col className="w-[14%]" /><col className="w-[14%]" /></colgroup>
                      <thead><tr className="border-b-2 border-slate-200 bg-slate-50 text-[13px] font-extrabold text-slate-700"><th className="px-3 py-3">쿠폰</th><th className="px-3 py-3">상태</th><th className="px-3 py-3">발급 현황</th><th className="px-3 py-3">사용 현황</th><th className="px-3 py-3">유효 기간</th><th className="px-3 py-3 text-right">관리</th></tr></thead>
                      <tbody>{rows.map((row, index) => {
                        const currentCapacity = row.issueQuantityOverride ?? row.quantity * row.distributionMultiplier;
                        const held = Math.max(0, row.issuedCount - row.usedCount);
                        return <tr key={row.publicId} className={`border-b border-slate-200 align-top text-slate-800 hover:bg-orange-50/30 ${index % 2 === 0 ? "bg-white" : "bg-slate-50/70"}`}>
                          <td className="break-words px-3 py-3.5"><div className="font-extrabold text-slate-900">{row.title}</div><div className="mt-1 break-all font-mono text-[11px] font-semibold text-slate-500">{row.publicId.slice(0, 22)}…</div><div className="mt-2 text-[12px] font-semibold text-slate-600">상한 {row.issueQuantityOverride == null ? "미설정" : `${formatCount(row.issueQuantityOverride)}개`}</div></td>
                          <td className="px-3 py-3.5"><StatusPill status={row.status} /></td>
                          <td className="px-3 py-3.5"><div className="font-extrabold text-slate-900">{formatCount(row.issuedCount)} / {formatCount(currentCapacity)}</div><div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-[#FF6F0F]" style={{ width: `${Math.min(100, (row.issuedCount / Math.max(1, currentCapacity)) * 100)}%` }} /></div><div className="mt-1 text-[12px] text-slate-600">잔여 발급 {formatCount(row.remaining)}개</div></td>
                          <td className="px-3 py-3.5"><div>사용 완료 <strong>{formatCount(row.usedCount)}개</strong></div><div className="mt-1 text-slate-600">미사용 보유 {formatCount(held)}개</div></td>
                          <td className="break-words px-3 py-3.5 text-[12px]">{formatDate(row.startsOn)} – {formatDate(row.endsOn)}</td>
                          <td className="px-3 py-3.5 text-right"><div className="flex flex-col items-end gap-2"><button type="button" onClick={() => openCouponSettings(row.publicId, row.issueQuantityOverride ?? null)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 text-[13px] font-bold text-slate-700 hover:bg-slate-50"><Settings2 size={14} /> 설정</button>{["active", "paused", "draft"].includes(row.status) && <button type="button" onClick={() => void toggleStatus(row.publicId, row.status)} disabled={setAdminStatus.isPending} className={`h-9 rounded-lg px-2.5 text-[13px] font-bold disabled:opacity-50 ${row.status === "active" ? "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}>{row.status === "active" ? "일시 중지" : row.status === "paused" ? "재개" : "발행"}</button>}</div></td>
                        </tr>;
                      })}</tbody>
                    </table>
                  </div>
                  </>
                )}
              </Panel>
            </>
          )}
        </>
      )}
      <Dialog
        open={Boolean(settingsCoupon)}
        onOpenChange={open => {
          if (!open) closeCouponSettings();
        }}
      >
        {settingsCoupon && (
          <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="pr-8 text-[21px] font-extrabold text-slate-900">
                쿠폰 설정
              </DialogTitle>
              <DialogDescription className="text-[15px] font-semibold leading-6 text-slate-600">
                {settingsCoupon.title}의 성인 전용 여부와 이벤트 무료 발급
                상한을 각각 설정합니다.
              </DialogDescription>
            </DialogHeader>
            <section className="rounded-xl border border-slate-200 p-4">
              <h3 className="text-[15px] font-extrabold text-slate-900">
                성인 전용 / 주류·유해업종
              </h3>
              <p className="mt-1 text-[14px] font-semibold leading-5 text-slate-600">
                {settingsCoupon.isAdultOnly === true
                  ? "현재 만 19세 인증이 필요한 제한이 적용됩니다. 주류/유흥 업종 쿠폰은 즉시 노출되고 사후 검토 큐에서 확인합니다."
                  : "연령 제한을 켜면 만 19세 미만 또는 본인인증 미완료 계정의 조회·다운로드·PIN 사용이 차단됩니다. 주류/유흥 업종은 카테고리 기준으로 사후 검토됩니다."}
              </p>
              {settingsCoupon.isAdultOnly === true && (
                <p className="mt-2 text-[14px] font-semibold leading-5 text-amber-800">
                  성인 전용을 해제하면 미성년 또는 연령 미확인 계정에 쿠폰이
                  노출될 수 있습니다. 해제 시 확인 창이 표시됩니다.
                </p>
              )}
              <button
                type="button"
                onClick={() =>
                  void toggleAdultOnly(
                    settingsCoupon.publicId,
                    settingsCoupon.isAdultOnly === true
                  )
                }
                disabled={setAdultOnly.isPending}
                className="mt-3 h-10 rounded-lg bg-slate-900 px-4 text-[14px] font-bold text-white disabled:opacity-50"
              >
                {setAdultOnly.isPending
                  ? "적용 중…"
                  : settingsCoupon.isAdultOnly === true
                    ? "성인 전용 해제 적용"
                    : "성인 전용 심사 신청"}
              </button>
            </section>
            <section className="rounded-xl border border-slate-200 p-4">
              <label
                htmlFor="coupon-issue-limit"
                className="block text-[15px] font-extrabold text-slate-900"
              >
                이벤트 무료 발급 상한
                <input
                  id="coupon-issue-limit"
                  type="number"
                  min={0}
                  max={1_000_000}
                  step={1}
                  value={settingsIssueLimitValue}
                  onChange={event =>
                    setIssueLimitDrafts(current => ({
                      ...current,
                      [settingsCoupon.publicId]: event.target.value,
                    }))
                  }
                  placeholder="미설정"
                  aria-label={`${settingsCoupon.title} 이벤트 무료 발급 상한`}
                  disabled={setIssueLimit.isPending}
                  className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-[15px] font-bold outline-none focus:border-orange-400 disabled:opacity-50"
                />
              </label>
              <p className="mt-2 text-[14px] font-semibold text-slate-500">
                0~1,000,000 사이의 정수로 입력해 주세요. 현재 상한:{" "}
                {settingsCoupon.issueQuantityOverride == null
                  ? "미설정 · 이벤트별 결정"
                  : `${formatCount(settingsCoupon.issueQuantityOverride)}개`}
              </p>
              <button
                type="button"
                onClick={() => void saveIssueLimit(settingsCoupon.publicId)}
                disabled={
                  setIssueLimit.isPending ||
                  settingsIssueLimitValue.trim() === ""
                }
                className="mt-3 h-10 rounded-lg bg-slate-900 px-4 text-[14px] font-bold text-white disabled:opacity-40"
              >
                {setIssueLimit.isPending ? "저장 중…" : "발급 상한 저장"}
              </button>
            </section>
            <DialogFooter>
              <button
                type="button"
                onClick={closeCouponSettings}
                className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-[14px] font-bold text-slate-700 hover:bg-slate-50"
              >
                취소
              </button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
      {createOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/30 p-4"
          onClick={() => setCreateOpen(false)}
        >
          <form
            onSubmit={createCoupon}
            onClick={event => event.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-slate-900">
                쿠폰 생성
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
                aria-label="닫기"
              >
                ×
              </button>
            </div>
            <div className="mt-5 space-y-4">
              <label className="block text-[15px] font-bold text-slate-800">
                쿠폰명
                <input
                  value={title}
                  onChange={event => setTitle(event.target.value)}
                  required
                  className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3 text-[15px] font-bold outline-none focus:border-orange-400"
                  placeholder="예: 아메리카노 10% 할인"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-[15px] font-bold text-slate-800">
                  할인율
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={amount}
                    onChange={event => setAmount(event.target.value)}
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3 text-[15px] font-bold outline-none focus:border-orange-400"
                  />
                </label>
                <label className="text-[15px] font-bold text-slate-800">
                  기본 수량
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    value={quantity}
                    onChange={event => setQuantity(event.target.value)}
                    className="mt-1.5 h-11 w-full rounded-lg border border-slate-300 px-3 text-[15px] font-bold outline-none focus:border-orange-400"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={create.isPending}
                className="h-12 w-full rounded-lg bg-[#FF6F0F] text-[15px] font-extrabold text-white hover:bg-[#E85D04] disabled:opacity-50"
              >
                {create.isPending ? "생성 중…" : "쿠폰 생성"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

export default function CouponsPage() {
  return <PreviewCouponsPage />;
}
