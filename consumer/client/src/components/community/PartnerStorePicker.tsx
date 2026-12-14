import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Search, Video, X } from "lucide-react";
import { consumerApi } from "@/lib/consumer-api";
import type { ConsumerCouponMediaDto, ConsumerPartnerStoreDto } from "@shared/integration-contract";
import { STORE_CATEGORY_SUBCATEGORIES, liveStoreCategoryOptions, normalizeStoreCategory, type StandardStoreCategory } from "../../../../../shared/store-category";

export type PartnerStore = {
  storePublicId: string;
  name: string;
  category: string;
  subcategory?: string;
  area: string;
  address: string;
  benefit: string;
  adTitle?: string;
  adDescription?: string;
  image?: string;
  mediaItems?: ConsumerCouponMediaDto[];
};

type CategoryFilter = "전체" | StandardStoreCategory;

export type PartnerStorePickerProps = {
  selectedRegionCodes: string[];
  selectedCategory?: string;
  onSelect: (store: PartnerStore) => void;
  onClose: () => void;
  onClear?: () => void;
  overlayPriority?: boolean;
};

const filters: CategoryFilter[] = ["전체", ...liveStoreCategoryOptions()];

function matchesFilter(store: ConsumerPartnerStoreDto, filter: CategoryFilter) {
  if (filter === "전체") return true;
  return normalizeStoreCategory(store.category, store.subcategory) === filter;
}

function preferredCategory(store: ConsumerPartnerStoreDto, selectedCategory?: string) {
  if (!selectedCategory) return false;
  const storeCategory = normalizeStoreCategory(store.category, store.subcategory);
  const selected = normalizeStoreCategory(selectedCategory);
  if (selected !== "기타") return storeCategory === selected;
  const title = selectedCategory.toLocaleLowerCase();
  const aliases: [RegExp, StandardStoreCategory][] = [
    [/골프|스크린|golf/, "골프"],
    [/카페|커피|디저트|베이커리|cafe|coffee/, "카페·디저트"],
    [/식당|음식|맛집|주점|restaurant|food/, "식당·맛집"],
    [/운동|헬스|스포츠|피트니스|fitness|exercise/, "운동·헬스"],
    [/뷰티|미용|네일|피부|beauty/, "뷰티·미용"],
    [/생활|편의|세탁|수선|반려|lifestyle|convenience/, "생활·편의"],
    [/병원|의료|약국|치과|의원|medical|healthcare|pharmacy/, "병원·약국"],
  ];
  const preferred = aliases.find(([pattern]) => pattern.test(title))?.[1];
  return preferred ? storeCategory === preferred : false;
}

function formatStore(store: ConsumerPartnerStoreDto): PartnerStore {
  return {
    storePublicId: store.storePublicId,
    name: store.name,
    category: store.category,
    subcategory: store.subcategory,
    area: store.area,
    address: store.address,
    benefit: store.benefit,
    adTitle: store.adTitle,
    adDescription: store.adDescription,
    image: store.image,
    mediaItems: store.mediaItems,
  };
}

function storeMedia(store: ConsumerPartnerStoreDto) {
  const media = (store.mediaItems ?? []).filter((item) => item.url.trim());
  if (store.image?.trim() && !media.some((item) => item.url === store.image)) {
    return [{ id: `${store.storePublicId}-ad-image`, kind: "image" as const, name: store.name, url: store.image }, ...media];
  }
  return media;
}

export function formatPartnerStoreAddress(store: PartnerStore) {
  return store.address;
}

export function PartnerStorePicker({
  selectedRegionCodes,
  selectedCategory,
  onSelect,
  onClose,
  onClear,
  overlayPriority = false,
}: PartnerStorePickerProps) {
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>("전체");
  const [activeSubcategory, setActiveSubcategory] = useState("전체");
  const [detailStore, setDetailStore] = useState<ConsumerPartnerStoreDto | null>(null);
  const regionCodes = useMemo(
    () => Array.from(new Set(selectedRegionCodes.filter((code) => /^\d{10}$/.test(code)))),
    [selectedRegionCodes],
  );
  const storesQuery = useQuery({
    queryKey: ["consumer-partner-store-catalog", regionCodes],
    queryFn: () => consumerApi.listPartnerStores({ regionCodes }),
    enabled: regionCodes.length > 0,
    staleTime: 15_000,
    retry: false,
  });
  const stores = storesQuery.data ?? [];
  const subcategories = useMemo(() => {
    if (activeFilter === "전체") return [];
    const standardSubcategories = [...STORE_CATEGORY_SUBCATEGORIES[activeFilter]]
      .filter((subcategory) => activeFilter !== "식당·맛집" || subcategory !== "주점");
    const returnedSubcategories = stores
      .filter((store) => matchesFilter(store, activeFilter))
      .map((store) => store.subcategory?.trim())
      .filter((subcategory): subcategory is string => Boolean(subcategory))
      .filter((subcategory) => !standardSubcategories.includes(subcategory))
      .sort((a, b) => a.localeCompare(b, "ko"));
    return [...standardSubcategories, ...returnedSubcategories];
  }, [activeFilter, stores]);
  const filteredStores = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return stores
      .filter((store) => matchesFilter(store, activeFilter))
      .filter((store) => activeSubcategory === "전체" || store.subcategory === activeSubcategory)
      .filter((store) => !normalizedQuery || [store.name, store.adTitle, store.adDescription, store.category, store.subcategory, store.area, store.address, store.benefit].join(" ").toLocaleLowerCase().includes(normalizedQuery))
      .sort((a, b) => {
        const categoryA = preferredCategory(a, selectedCategory) ? 1 : 0;
        const categoryB = preferredCategory(b, selectedCategory) ? 1 : 0;
        if (categoryA !== categoryB) return categoryB - categoryA;
        return a.name.localeCompare(b.name, "ko");
      });
  }, [activeFilter, activeSubcategory, query, selectedCategory, stores]);

  return (
    <div className={`meeting-schedule-partner-overlay${overlayPriority ? " marketplace-chat-partner-picker-overlay" : ""}`} role="dialog" aria-modal="true" aria-label="팅커벨 제휴 매장" onClick={(event) => event.stopPropagation()}>
      <header className="meeting-schedule-partner-header">
        <h2>모임 장소 제휴 광고</h2>
        <button type="button" onClick={onClose} aria-label="제휴 매장 선택 닫기"><X size={20} /></button>
      </header>
      <div className="meeting-schedule-partner-search">
        <Search size={17} aria-hidden="true" />
        <input autoFocus value={query} onChange={(event) => setQuery(event.currentTarget.value)} placeholder="예: 매장명 또는 동네 이름 검색" aria-label="제휴 매장 검색" />
        {query && <button type="button" onClick={() => setQuery("")} aria-label="검색어 지우기"><X size={15} /></button>}
      </div>
      <div className="meeting-schedule-partner-filters" role="tablist" aria-label="제휴 매장 분류">
        {filters.map((filter) => (
          <button key={filter} type="button" role="tab" aria-selected={activeFilter === filter} className={activeFilter === filter ? "active" : ""} onClick={() => { setActiveFilter(filter); setActiveSubcategory("전체"); }}>{filter}</button>
        ))}
      </div>
      {activeFilter !== "전체" && subcategories.length > 0 && <div className="meeting-schedule-partner-subfilters" role="tablist" aria-label="제휴 매장 세부분류">
        {["전체", ...subcategories].map((subcategory) => (
          <button key={subcategory} type="button" role="tab" aria-selected={activeSubcategory === subcategory} className={activeSubcategory === subcategory ? "active" : ""} onClick={() => setActiveSubcategory(subcategory)}>{subcategory}</button>
        ))}
      </div>}
      <div className="meeting-schedule-partner-list">
        {regionCodes.length === 0 ? (
          <p className="meeting-schedule-partner-empty">지역을 먼저 선택해 주세요.<small>공식 행정동 지역이 선택된 경우에만 해당 지역의 제휴 광고를 보여드려요.</small></p>
        ) : storesQuery.isLoading ? (
          <p className="meeting-schedule-partner-empty">지역 제휴 광고를 불러오는 중입니다.</p>
        ) : storesQuery.isError ? (
          <div className="meeting-schedule-partner-empty-state"><p>제휴 광고를 불러오지 못했어요.</p><button type="button" onClick={() => void storesQuery.refetch()}>다시 불러오기</button></div>
        ) : stores.length === 0 ? (
          <p className="meeting-schedule-partner-empty">선택한 지역에 표시 가능한 제휴 광고가 없어요.</p>
        ) : filteredStores.length === 0 ? (
          <p className="meeting-schedule-partner-empty">검색 또는 선택한 소분류에 맞는 매장이 없습니다.</p>
        ) : filteredStores.map((item) => {
          const media = storeMedia(item)[0];
          return (
            <button type="button" className="meeting-schedule-partner-item partner-ad-card" key={item.storePublicId} onClick={() => setDetailStore(item)} aria-label={`${item.name}, ${item.adTitle} 광고 상세 보기`}>
              <span className="partner-ad-card-media" aria-hidden="true">
                {media?.kind === "video" ? <video src={media.url} poster={media.posterUrl ?? item.image} muted playsInline preload="metadata" /> : media ? <img src={media.url} alt="" /> : <span className="meeting-schedule-partner-placeholder">{item.category}</span>}
                {media?.kind === "video" && <i><Video size={14} /> 영상</i>}
              </span>
              <span className="partner-ad-card-copy"><small>{item.area} · {item.category}{item.subcategory ? ` · ${item.subcategory}` : ""}</small><strong>{item.name}</strong><b>{item.adTitle}</b><em>{item.benefit}</em><small>{item.address}</small></span>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          );
        })}
      </div>
      {onClear && <button type="button" className="meeting-schedule-partner-clear" onClick={onClear}>제휴 매장 없이 진행하기</button>}
      {detailStore && <div className="partner-ad-detail-overlay" role="presentation" onClick={() => setDetailStore(null)}>
        <section className="partner-ad-detail-dialog" role="dialog" aria-modal="true" aria-label={`${detailStore.name} 광고 상세`} onClick={(event) => event.stopPropagation()}>
          <header><div><small>모임 장소 제휴 광고</small><h2>{detailStore.name}</h2></div><button type="button" onClick={() => setDetailStore(null)} aria-label="광고 상세 닫기"><X size={20} /></button></header>
          <div className="partner-ad-detail-content">
            <p className="partner-ad-detail-category">{detailStore.area} · {detailStore.category}{detailStore.subcategory ? ` · ${detailStore.subcategory}` : ""}</p>
            <h3>{detailStore.adTitle}</h3>
            <div className="partner-ad-detail-media">
              {storeMedia(detailStore).length > 0 ? storeMedia(detailStore).map((media) => media.kind === "video" ? <video key={media.id} src={media.url} poster={media.posterUrl} controls playsInline preload="metadata" aria-label={`${detailStore.name} 광고 영상`} /> : <img key={media.id} src={media.url} alt={`${detailStore.name} 광고 이미지`} />) : <p>등록된 광고 이미지나 영상이 없습니다.</p>}
            </div>
            <p className="partner-ad-detail-description">{detailStore.adDescription}</p>
            <section className="partner-ad-benefit"><small>모임 방문 혜택</small><strong>{detailStore.benefit}</strong></section>
            <p className="partner-ad-detail-address">{detailStore.address}</p>
          </div>
          <footer><button type="button" className="partner-ad-detail-cancel" onClick={() => setDetailStore(null)}>닫기</button><button type="button" className="partner-ad-detail-select" onClick={() => { onSelect(formatStore(detailStore)); setDetailStore(null); }}>모임 장소로 선택</button></footer>
        </section>
      </div>}
    </div>
  );
}
