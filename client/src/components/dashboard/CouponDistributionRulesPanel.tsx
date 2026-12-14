import { useMemo, useState, type FormEvent } from "react";
import { Plus, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Panel, formatCount } from "@/components/dashboard/Primitives";
import { trpc } from "@/lib/trpc";
import type {
  CentralAdminBusinessStoreView,
  CentralCouponDistributionRule,
  CouponDistributionDemographicTarget,
  CouponDistributionGenderTarget,
  CouponTargetAgeBand,
} from "@shared/bridge-contracts";
import {
  OTHER_STORE_CATEGORY,
  STORE_CATEGORY_OPTIONS,
  STORE_CATEGORY_SUBCATEGORIES,
  type StoreCategory,
} from "@shared/store-category";
import {
  couponRegionTargetLabel,
  createNationwideCouponTarget,
  RegionTargetPicker,
  type CouponRegionTarget,
} from "@tinkerbell/region-picker";

const selectClass =
  "h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-[14px] font-bold text-slate-700 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100 disabled:bg-slate-50 disabled:text-slate-400";
const filterLabelClass = "mb-1 block text-[14px] font-bold text-slate-700";
const categoryOptions: StoreCategory[] = [
  ...STORE_CATEGORY_OPTIONS,
  OTHER_STORE_CATEGORY,
];
const genderTargetOptions: Array<{
  value: CouponDistributionGenderTarget;
  label: string;
}> = [
  { value: "all", label: "전체" },
  { value: "female", label: "여성" },
  { value: "male", label: "남성" },
];
const ageBandOptions: Array<{ value: CouponTargetAgeBand; label: string }> = [
  { value: "18_29", label: "18–29세" },
  { value: "30_39", label: "30–39세" },
  { value: "40_49", label: "40–49세" },
  { value: "50_plus", label: "50세 이상" },
];

type CouponDistributionRuleDraft = {
  publicId: string | null;
  storePublicId: string;
  regionFilter: CouponRegionTarget;
  category: string;
  subcategory: string;
  extraActivationQuantity: string;
  deliveryRegion: CouponRegionTarget;
  demographicTarget: CouponDistributionDemographicTarget;
};

function emptyRuleDraft(storePublicId = ""): CouponDistributionRuleDraft {
  return {
    publicId: null,
    storePublicId,
    regionFilter: createNationwideCouponTarget(),
    category: "",
    subcategory: "",
    extraActivationQuantity: "0",
    deliveryRegion: createNationwideCouponTarget(),
    demographicTarget: { gender: "all", ageBands: [] },
  };
}

function toRuleTarget(
  target: CouponRegionTarget
): CentralCouponDistributionRule["regionFilter"] {
  if (target.targetScope === "none") {
    throw new Error("지역 범위를 선택해 주세요.");
  }
  return {
    targetScope: target.targetScope,
    targetAreaLevel: target.targetAreaLevel,
    targetDistrictCode: target.targetDistrictCode,
    targetDongCodes: [...target.targetDongCodes],
  };
}

function ruleStoreName(
  storePublicId: string | null,
  stores: CentralAdminBusinessStoreView[]
) {
  return storePublicId
    ? stores.find(store => store.storePublicId === storePublicId)?.name ??
        "사업장 없음"
    : "전체 사업장";
}

function ruleIndustryLabel(rule: CentralCouponDistributionRule) {
  if (!rule.category) return "전체 업종";
  return rule.subcategory
    ? `${rule.category} · ${rule.subcategory}`
    : rule.category;
}

function ruleDemographicLabel(rule: CentralCouponDistributionRule) {
  const target = rule.demographicTarget ?? { gender: "all" as const, ageBands: [] };
  const gender =
    genderTargetOptions.find(option => option.value === target.gender)?.label ??
    "전체";
  const ages = target.ageBands.length
    ? ageBandOptions
        .filter(option => target.ageBands.includes(option.value))
        .map(option => option.label)
        .join(", ")
    : "전체 연령";
  return `${gender} · ${ages}`;
}

export function CouponDistributionRulesPanel() {
  const utils = trpc.useUtils();
  const storesQuery = trpc.ops.stores.useQuery(undefined, {
    refetchInterval: 10_000,
  });
  const rulesQuery = trpc.ops.couponDistributionRules.useQuery(undefined, {
    refetchInterval: 10_000,
  });
  const [storeSearch, setStoreSearch] = useState("");
  const [selectedStorePublicId, setSelectedStorePublicId] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<CouponDistributionRuleDraft>(() =>
    emptyRuleDraft()
  );
  const stores = storesQuery.data ?? [];
  const selectedStore = stores.find(
    store => store.storePublicId === selectedStorePublicId
  );
  const filteredStores = useMemo(() => {
    const search = storeSearch.trim().toLocaleLowerCase("ko-KR");
    if (!search) return stores;
    return stores.filter(store =>
      store.name.toLocaleLowerCase("ko-KR").includes(search)
    );
  }, [storeSearch, stores]);
  const applicableRulesQuery =
    trpc.ops.couponDistributionRulesForStore.useQuery(
      { storePublicId: selectedStorePublicId },
      {
        enabled: Boolean(selectedStorePublicId),
        refetchInterval: 10_000,
      }
    );
  const visibleRules = selectedStorePublicId
    ? (applicableRulesQuery.data ?? [])
    : (rulesQuery.data ?? []);
  const visibleRulesPending = selectedStorePublicId
    ? applicableRulesQuery.isPending
    : rulesQuery.isPending;
  const visibleRulesError = selectedStorePublicId
    ? applicableRulesQuery.error
    : rulesQuery.error;
  const subcategories = draft.category
    ? (STORE_CATEGORY_SUBCATEGORIES[draft.category as StoreCategory] ?? [])
    : [];
  const storesDisabled = storesQuery.isPending || storesQuery.isError;

  const invalidateRules = () =>
    Promise.all([
      utils.ops.couponDistributionRules.invalidate(),
      utils.ops.couponDistributionRulesForStore.invalidate(),
    ]);

  const saveRule = trpc.ops.upsertCouponDistributionRule.useMutation({
    onSuccess: () => {
      void invalidateRules();
      setDraft(emptyRuleDraft(selectedStorePublicId));
      setEditorOpen(false);
      toast.success("쿠폰 확대 발송 설정을 저장했습니다.");
    },
    onError: error => toast.error(error.message),
  });
  const deleteRule = trpc.ops.deleteCouponDistributionRule.useMutation({
    onSuccess: result => {
      void invalidateRules();
      if (draft.publicId === result.publicId) {
        setDraft(emptyRuleDraft(selectedStorePublicId));
        setEditorOpen(false);
      }
      toast.success("쿠폰 확대 발송 설정을 삭제했습니다.");
    },
    onError: error => toast.error(error.message),
  });

  const chooseStore = (storePublicId: string) => {
    setSelectedStorePublicId(storePublicId);
    if (!storePublicId) setStoreSearch("");
  };

  const openNewRule = () => {
    setDraft(emptyRuleDraft(selectedStorePublicId));
    setEditorOpen(true);
  };

  const closeEditor = () => {
    setDraft(emptyRuleDraft(selectedStorePublicId));
    setEditorOpen(false);
  };

  const editRule = (rule: CentralCouponDistributionRule) => {
    setDraft({
      publicId: rule.publicId,
      storePublicId: rule.storePublicId ?? "",
      regionFilter: rule.regionFilter,
      category: rule.category ?? "",
      subcategory: rule.subcategory ?? "",
      extraActivationQuantity: String(rule.extraActivationQuantity),
      deliveryRegion: rule.deliveryRegion,
      demographicTarget: {
        gender: rule.demographicTarget?.gender ?? "all",
        ageBands: [...(rule.demographicTarget?.ageBands ?? [])],
      },
    });
    setEditorOpen(true);
  };

  const submitRule = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const quantity = Number(draft.extraActivationQuantity);
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 1_000_000) {
      toast.error("추가 활성화 수량은 0~1,000,000 사이의 정수로 입력해 주세요.");
      return;
    }

    let regionFilter: CentralCouponDistributionRule["regionFilter"];
    let deliveryRegion: CentralCouponDistributionRule["deliveryRegion"];
    try {
      regionFilter = toRuleTarget(draft.regionFilter);
      deliveryRegion = toRuleTarget(draft.deliveryRegion);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "지역 범위를 확인해 주세요."
      );
      return;
    }

    saveRule.mutate({
      ...(draft.publicId ? { publicId: draft.publicId } : {}),
      storePublicId: draft.storePublicId || null,
      regionFilter,
      category: draft.category || null,
      subcategory: draft.category ? draft.subcategory || null : null,
      extraActivationQuantity: quantity,
      deliveryRegion,
      demographicTarget: draft.demographicTarget,
    });
  };

  const ruleActions = (rule: CentralCouponDistributionRule) => (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => editRule(rule)}
        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[13px] font-extrabold text-slate-700 hover:border-orange-300 hover:text-orange-700"
      >
        수정
      </button>
      <button
        type="button"
        onClick={() => deleteRule.mutate({ publicId: rule.publicId })}
        disabled={deleteRule.isPending}
        className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-[13px] font-extrabold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
      >
        삭제
      </button>
    </div>
  );

  return (
    <Panel
      title="쿠폰 배포 규칙"
      action={
        <button
          type="button"
          onClick={openNewRule}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#FF6F0F] px-3 text-[14px] font-extrabold text-white hover:bg-[#E85D04]"
        >
          <Plus size={15} /> 쿠폰 확대 발송
        </button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className={filterLabelClass}>상호 검색</span>
          <span className="relative block">
            <Search
              size={15}
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              aria-label="상호 검색"
              value={storeSearch}
              onChange={event => setStoreSearch(event.target.value)}
              placeholder="상호 검색"
              className={`${selectClass} pl-9`}
            />
          </span>
        </label>
        <label>
          <span className={filterLabelClass}>사업장 선택</span>
          <select
            aria-label="쿠폰 규칙 적용 사업장 선택"
            className={selectClass}
            value={selectedStorePublicId}
            disabled={storesDisabled}
            onChange={event => chooseStore(event.target.value)}
          >
            <option value="">전체 규칙</option>
            {selectedStore &&
            !filteredStores.some(
              store => store.storePublicId === selectedStorePublicId
            ) ? (
              <option value={selectedStore.storePublicId}>
                {selectedStore.name}
              </option>
            ) : null}
            {filteredStores.map(store => (
              <option key={store.storePublicId} value={store.storePublicId}>
                {store.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {editorOpen ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-[15px] font-extrabold text-slate-900">
              {draft.publicId ? "쿠폰 확대 발송 수정" : "쿠폰 확대 발송 설정"}
            </h3>
            <button
              type="button"
              onClick={closeEditor}
              aria-label="규칙 편집 닫기"
              className="rounded-lg p-2 text-slate-500 hover:bg-white hover:text-slate-800"
            >
              <X size={16} />
            </button>
          </div>
          <form onSubmit={submitRule}>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
              <label>
                <span className={filterLabelClass}>사업장</span>
                <select
                  aria-label="규칙 적용 사업장"
                  className={selectClass}
                  value={draft.storePublicId}
                  disabled={storesDisabled}
                  onChange={event =>
                    setDraft(current => ({
                      ...current,
                      storePublicId: event.target.value,
                    }))
                  }
                >
                  <option value="">전체 사업장</option>
                  {stores.map(store => (
                    <option key={store.storePublicId} value={store.storePublicId}>
                      {store.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={filterLabelClass}>업종 대분류</span>
                <select
                  aria-label="규칙 적용 업종 대분류"
                  className={selectClass}
                  value={draft.category}
                  onChange={event =>
                    setDraft(current => ({
                      ...current,
                      category: event.target.value,
                      subcategory: "",
                    }))
                  }
                >
                  <option value="">전체 업종</option>
                  {categoryOptions.map(category => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={filterLabelClass}>업종 소분류</span>
                <select
                  aria-label="규칙 적용 업종 소분류"
                  className={selectClass}
                  value={draft.subcategory}
                  disabled={!draft.category}
                  onChange={event =>
                    setDraft(current => ({
                      ...current,
                      subcategory: event.target.value,
                    }))
                  }
                >
                  <option value="">전체 소분류</option>
                  {subcategories.map(subcategory => (
                    <option key={subcategory} value={subcategory}>
                      {subcategory}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={filterLabelClass}>추가 활성화 수량</span>
                <input
                  aria-label="추가 활성화 수량"
                  type="number"
                  min={0}
                  max={1_000_000}
                  step={1}
                  required
                  className={selectClass}
                  value={draft.extraActivationQuantity}
                  onChange={event =>
                    setDraft(current => ({
                      ...current,
                      extraActivationQuantity: event.target.value,
                    }))
                  }
                />
              </label>
              <label>
                <span className={filterLabelClass}>성별 타겟</span>
                <select
                  aria-label="성별 타겟"
                  className={selectClass}
                  value={draft.demographicTarget.gender}
                  onChange={event =>
                    setDraft(current => ({
                      ...current,
                      demographicTarget: {
                        ...current.demographicTarget,
                        gender: event.target.value as CouponDistributionGenderTarget,
                      },
                    }))
                  }
                >
                  {genderTargetOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="mt-4">
              <fieldset className="min-w-0 rounded-xl border border-slate-200 bg-white p-3">
                <legend className="px-1 text-[14px] font-extrabold text-slate-700">
                  연령 타겟
                </legend>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-[13px] font-bold text-slate-700">
                    <input
                      type="radio"
                      name="coupon-rule-age-target"
                      aria-label="연령 타겟 전체 연령"
                      checked={draft.demographicTarget.ageBands.length === 0}
                      onChange={() =>
                        setDraft(current => ({
                          ...current,
                          demographicTarget: {
                            ...current.demographicTarget,
                            ageBands: [],
                          },
                        }))
                      }
                    />
                    전체 연령
                  </label>
                  {ageBandOptions.map(option => (
                    <label
                      key={option.value}
                      className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-bold text-slate-700"
                    >
                      <input
                        type="checkbox"
                        aria-label={`연령 타겟 ${option.label}`}
                        checked={draft.demographicTarget.ageBands.includes(
                          option.value
                        )}
                        onChange={event =>
                          setDraft(current => {
                            const ageBands = new Set(
                              current.demographicTarget.ageBands
                            );
                            if (event.target.checked) {
                              ageBands.add(option.value);
                            } else {
                              ageBands.delete(option.value);
                            }
                            return {
                              ...current,
                              demographicTarget: {
                                ...current.demographicTarget,
                                ageBands: [...ageBands],
                              },
                            };
                          })
                        }
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
            <div className="mt-4 grid gap-4 xl:grid-cols-2">
              <fieldset className="min-w-0 rounded-xl border border-slate-200 bg-white p-3">
                <legend className="px-1 text-[14px] font-extrabold text-slate-700">
                  적용 행정지역
                </legend>
                <RegionTargetPicker
                  value={draft.regionFilter}
                  onChange={regionFilter =>
                    setDraft(current => ({ ...current, regionFilter }))
                  }
                  idPrefix="coupon-rule-filter"
                  ariaLabel="규칙 적용 행정지역"
                  searchPlaceholder=""
                  showHints={false}
                />
              </fieldset>
              <fieldset className="min-w-0 rounded-xl border border-slate-200 bg-white p-3">
                <legend className="px-1 text-[14px] font-extrabold text-slate-700">
                  소비자 발송 지역
                </legend>
                <RegionTargetPicker
                  value={draft.deliveryRegion}
                  onChange={deliveryRegion =>
                    setDraft(current => ({ ...current, deliveryRegion }))
                  }
                  idPrefix="coupon-rule-delivery"
                  ariaLabel="소비자 발송 지역"
                  searchPlaceholder=""
                  showHints={false}
                />
              </fieldset>
            </div>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={closeEditor}
                className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-[14px] font-extrabold text-slate-700"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={saveRule.isPending}
                className="h-10 rounded-lg bg-slate-900 px-4 text-[14px] font-extrabold text-white disabled:opacity-50"
              >
                {saveRule.isPending ? "저장 중…" : "설정 저장"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <div className="mt-4">
        {visibleRulesPending ? (
          <div className="py-8 text-center text-[14px] font-bold text-slate-500">
            규칙을 불러오는 중입니다.
          </div>
        ) : visibleRulesError ? (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-[14px] font-bold text-rose-700"
          >
            규칙을 불러오지 못했습니다: {visibleRulesError.message}
          </div>
        ) : visibleRules.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-[14px] font-bold text-slate-500">
            {selectedStorePublicId
              ? "적용되는 규칙이 없습니다."
              : "등록된 규칙이 없습니다."}
          </div>
        ) : (
          <>
            <div className="space-y-2 min-[720px]:hidden">
              {visibleRules.map((rule, index) => (
                <article
                  key={rule.publicId}
                  className="rounded-xl border border-slate-200 p-3 text-[14px] text-slate-700 odd:bg-white even:bg-slate-50"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <strong className="font-extrabold text-slate-900">
                      {ruleStoreName(rule.storePublicId, stores)}
                    </strong>
                    <span className="font-extrabold tabular-nums text-orange-700">
                      +{formatCount(rule.extraActivationQuantity)}
                    </span>
                  </div>
                  {selectedStorePublicId ? (
                    <span
                      className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[12px] font-extrabold ${index === 0 ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`}
                    >
                      {index === 0 ? "실제 적용" : "조건 일치"}
                    </span>
                  ) : null}
                  <div className="mt-2 grid gap-1 break-words text-[13px]">
                    <p>적용 지역 · {couponRegionTargetLabel(rule.regionFilter)}</p>
                    <p>업종 · {ruleIndustryLabel(rule)}</p>
                    <p>대상 · {ruleDemographicLabel(rule)}</p>
                    <p>
                      발송 지역 · {couponRegionTargetLabel(rule.deliveryRegion)}
                    </p>
                  </div>
                  <div className="mt-3">{ruleActions(rule)}</div>
                </article>
              ))}
            </div>
            <div className="hidden min-[720px]:block">
              <table className="admin-data-table w-full table-fixed border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b-2 border-slate-200 bg-slate-100 font-extrabold text-slate-700">
                    {selectedStorePublicId ? (
                      <th className="w-[8%] px-3 py-2.5">적용</th>
                    ) : null}
                    <th className={`${selectedStorePublicId ? "w-[11%]" : "w-[14%]"} px-3 py-2.5`}>사업장</th>
                    <th className={`${selectedStorePublicId ? "w-[13%]" : "w-[16%]"} px-3 py-2.5`}>적용 지역</th>
                    <th className={`${selectedStorePublicId ? "w-[12%]" : "w-[14%]"} px-3 py-2.5`}>업종</th>
                    <th className={`${selectedStorePublicId ? "w-[16%]" : "w-[19%]"} px-3 py-2.5`}>성별·연령</th>
                    <th className="w-[10%] px-3 py-2.5">추가 활성화</th>
                    <th className={`${selectedStorePublicId ? "w-[15%]" : "w-[17%]"} px-3 py-2.5`}>발송 지역</th>
                    <th className={`${selectedStorePublicId ? "w-[15%]" : "w-[10%]"} px-3 py-2.5`}>관리</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRules.map((rule, index) => (
                    <tr
                      key={rule.publicId}
                      className="border-b border-slate-200 align-middle text-slate-700 odd:bg-white even:bg-slate-50"
                    >
                      {selectedStorePublicId ? (
                        <td className="break-words px-3 py-2.5 font-extrabold">
                          {index === 0 ? "실제 적용" : "조건 일치"}
                        </td>
                      ) : null}
                      <td className="break-words px-3 py-2.5 font-bold">
                        {ruleStoreName(rule.storePublicId, stores)}
                      </td>
                      <td className="break-words px-3 py-2.5">
                        {couponRegionTargetLabel(rule.regionFilter)}
                      </td>
                      <td className="break-words px-3 py-2.5">
                        {ruleIndustryLabel(rule)}
                      </td>
                      <td className="break-words px-3 py-2.5">
                        {ruleDemographicLabel(rule)}
                      </td>
                      <td className="px-3 py-2.5 font-extrabold tabular-nums">
                        {formatCount(rule.extraActivationQuantity)}
                      </td>
                      <td className="break-words px-3 py-2.5">
                        {couponRegionTargetLabel(rule.deliveryRegion)}
                      </td>
                      <td className="px-3 py-2.5">{ruleActions(rule)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}
