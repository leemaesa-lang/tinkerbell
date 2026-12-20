import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import { Camera, ChevronLeft, ChevronRight, Heart, MessageCircle, Package, Plus, X } from "lucide-react";
import { findAdminRegionByCode } from "@tinkerbell/region-picker";
import { filterByRegionCodes } from "../../lib/community-region";
import { createDemoMarketplaceListings } from "./marketplace-demo-data";
import "./CommunityMarketplace.css";
import {
  canManageMarketplaceListing,
  MARKETPLACE_STATUS_CHANGED_EVENT,
  isMarketplaceListingStatus,
  readMarketplaceStatusUpdates,
  saveMarketplaceStatusUpdate,
  type MarketplaceListingStatus,
} from "./marketplace-status";

type ListingStatus = MarketplaceListingStatus;
type MarketplaceTab = "meetings" | "marketplace";

export type MarketplaceListing = {
  id: number;
  title: string;
  category: string;
  price: number | null;
  description: string;
  regionCode: string;
  regionLabel: string;
  createdLabel: string;
  createdAt?: number;
  updatedAt?: number;
  sellerId: string;
  sellerNickname: string;
  favoriteCount: number;
  chatCount: number;
  status: ListingStatus;
  tone: string;
  photoDataUrls?: string[];
  photoDataUrl?: string; // legacy local-storage field; normalized into photoDataUrls on read
};

type CommunitySectionProps = {
  children: ReactNode;
  regionCodes: string[];
  regionNames: string[];
  currentUserId: string;
  onStartChat: (listing: MarketplaceListing) => void;
  onToast?: (message: string) => void;
};

type MarketplaceProps = Omit<CommunitySectionProps, "children"> & {
  regionCode: string;
  regionName: string;
};

const LISTING_STORAGE_KEY = "dangam_marketplace_listings_v1";
const MAX_LISTING_PHOTOS = 6;
const MAX_INPUT_PHOTO_BYTES = 2 * 1024 * 1024;
const CATEGORIES = ["디지털기기", "가구/인테리어", "유아동", "생활가전", "스포츠/레저", "도서/취미", "기타"];
const PROVINCE_SHORT_NAMES: Record<string, string> = {
  서울특별시: "서울",
  부산광역시: "부산",
  대구광역시: "대구",
  인천광역시: "인천",
  광주광역시: "광주",
  대전광역시: "대전",
  울산광역시: "울산",
  세종특별자치시: "세종",
  경기도: "경기",
  강원특별자치도: "강원",
  충청북도: "충북",
  충청남도: "충남",
  전북특별자치도: "전북",
  전라북도: "전북",
  전라남도: "전남",
  경상북도: "경북",
  경상남도: "경남",
  제주특별자치도: "제주",
};

function formatMarketplaceRegion(code: string, fallbackName: string): string {
  const region = code ? findAdminRegionByCode(code) : undefined;
  if (!region) return fallbackName || "우리 동네";
  const province = PROVINCE_SHORT_NAMES[region.province] ?? region.province;
  return [province, region.district, region.dong].filter(Boolean).join(" ");
}

function isMarketplaceListing(value: unknown): value is MarketplaceListing {
  if (!value || typeof value !== "object") return false;
  const listing = value as Partial<MarketplaceListing>;
  return typeof listing.id === "number"
    && typeof listing.title === "string"
    && typeof listing.regionCode === "string"
    && typeof listing.sellerId === "string"
    && (typeof listing.price === "number" || listing.price === null);
}

function readSavedListings(): MarketplaceListing[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = window.localStorage.getItem(LISTING_STORAGE_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed.filter(isMarketplaceListing).map(normalizeListingPhotos) : [];
  } catch {
    return [];
  }
}

function removeEmojiText(value: string): string {
  return value
    .replace(/(?:[#*0-9]\uFE0F?\u20E3)|[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\uFE0F\u200D\u20E3\u{E0020}-\u{E007F}]/gu, "")
    .replace(/[ \t]{2,}/g, " ");
}

function priceLabel(price: number | null): string {
  return price === null ? "나눔" : `${new Intl.NumberFormat("ko-KR").format(price)}원`; 
}

function getListingPhotos(listing: MarketplaceListing): string[] {
  const photos = Array.isArray(listing.photoDataUrls)
    ? listing.photoDataUrls.filter((photo): photo is string => typeof photo === "string" && photo.startsWith("data:image/"))
    : [];
  if (photos.length) return photos.slice(0, MAX_LISTING_PHOTOS);
  return listing.photoDataUrl?.startsWith("data:image/") ? [listing.photoDataUrl] : [];
}

function normalizeListingPhotos(listing: MarketplaceListing): MarketplaceListing {
  const { photoDataUrl: _legacyPhoto, ...rest } = listing;
  const photoDataUrls = getListingPhotos(listing);
  const createdAt = typeof listing.createdAt === "number" && Number.isFinite(listing.createdAt)
    ? listing.createdAt
    : listing.id > 1_000_000_000_000 ? listing.id : 0;
  const updatedAt = typeof listing.updatedAt === "number" && Number.isFinite(listing.updatedAt)
    ? listing.updatedAt
    : undefined;
  return {
    ...rest,
    title: removeEmojiText(listing.title),
    description: removeEmojiText(listing.description),
    sellerNickname: removeEmojiText(listing.sellerNickname),
    createdAt,
    ...(updatedAt === undefined ? {} : { updatedAt }),
    photoDataUrls,
  };
}

function ListingImage({ listing, compact = false }: { listing: MarketplaceListing; compact?: boolean }) {
  const representativePhoto = getListingPhotos(listing)[0];
  return (
    <div
      className={`marketplace-thumb marketplace-thumb-${listing.tone} ${compact ? "compact" : ""}`}
      aria-label={`${listing.title} 대표 이미지`}
    >
      {representativePhoto ? <img src={representativePhoto} alt="" /> : <Package size={compact ? 34 : 48} aria-hidden="true" />}
    </div>
  );
}

function ListingGallery({
  listing,
  index,
  onIndexChange,
}: {
  listing: MarketplaceListing;
  index: number;
  onIndexChange: (index: number) => void;
}) {
  const photos = getListingPhotos(listing);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || photos.length < 2) return;
    track.scrollTo({ left: index * track.clientWidth, behavior: "smooth" });
  }, [index, photos.length]);

  const scrollTo = (nextIndex: number) => {
    const boundedIndex = Math.max(0, Math.min(photos.length - 1, nextIndex));
    onIndexChange(boundedIndex);
    trackRef.current?.scrollTo({ left: boundedIndex * (trackRef.current?.clientWidth ?? 0), behavior: "smooth" });
  };

  return (
    <div className="marketplace-photo-gallery">
      <div
        className="marketplace-photo-gallery-track"
        ref={trackRef}
        onScroll={event => {
          const track = event.currentTarget;
          if (!track.clientWidth) return;
          const nextIndex = Math.round(track.scrollLeft / track.clientWidth);
          if (nextIndex !== index) onIndexChange(nextIndex);
        }}
        aria-label="상품 사진 갤러리"
      >
        {photos.length ? photos.map((photo, photoIndex) => (
          <div className="marketplace-photo-gallery-slide" key={`${listing.id}-photo-${photoIndex}`}>
            <img src={photo} alt={`${listing.title} 사진 ${photoIndex + 1}`} />
          </div>
        )) : (
          <div className="marketplace-photo-gallery-slide marketplace-photo-gallery-placeholder" aria-label="등록된 사진 없음">
            <Package size={60} aria-hidden="true" />
          </div>
        )}
      </div>
      <button
        type="button"
        className="marketplace-gallery-arrow previous"
        onClick={() => scrollTo(index - 1)}
        disabled={index <= 0 || photos.length < 2}
        aria-label="이전 사진"
      ><ChevronLeft size={22} /></button>
      <button
        type="button"
        className="marketplace-gallery-arrow next"
        onClick={() => scrollTo(index + 1)}
        disabled={index >= photos.length - 1 || photos.length < 2}
        aria-label="다음 사진"
      ><ChevronRight size={22} /></button>
      {photos.length > 0 && <span className="marketplace-gallery-indicator" aria-live="polite">{Math.min(index + 1, photos.length)}/{photos.length}</span>}
    </div>
  );
}

function favoriteStorageKey(userId: string): string {
  return `dangam_marketplace_favorites_v1_${encodeURIComponent(userId || "guest")}`;
}

function readFavoriteIds(userId: string): number[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(favoriteStorageKey(userId)) ?? "[]");
    return Array.isArray(parsed) ? [...new Set(parsed.filter((id): id is number => Number.isInteger(id) && id > 0))] : [];
  } catch {
    return [];
  }
}

function compressPhotoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("사진을 읽지 못했습니다."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("사진을 열지 못했습니다."));
      image.onload = () => {
        const maxSide = 1200;
        const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight));
        let width = Math.max(1, Math.round(image.naturalWidth * scale));
        let height = Math.max(1, Math.round(image.naturalHeight * scale));
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("사진을 처리할 수 없습니다."));
          return;
        }
        const encode = (quality: number) => {
          canvas.width = width;
          canvas.height = height;
          context.fillStyle = "#fff";
          context.fillRect(0, 0, width, height);
          context.drawImage(image, 0, 0, width, height);
          return canvas.toDataURL("image/jpeg", quality);
        };
        let result = encode(0.72);
        if (result.length > 280_000) result = encode(0.56);
        if (result.length > 280_000) {
          const downscale = Math.min(1, 900 / Math.max(width, height));
          width = Math.max(1, Math.round(width * downscale));
          height = Math.max(1, Math.round(height * downscale));
          result = encode(0.5);
        }
        resolve(result);
      };
      image.src = typeof reader.result === "string" ? reader.result : "";
    };
    reader.readAsDataURL(file);
  });
}

export function CommunitySection({ children, regionCodes, regionNames, currentUserId, onStartChat, onToast }: CommunitySectionProps) {
  const [activeTab, setActiveTab] = useState<MarketplaceTab>("meetings");
  const regionCode = regionCodes.find(Boolean) ?? "";
  const regionName = regionNames.find(Boolean) ?? "우리 동네";

  return (
    <section className="community-section">
      <div className="community-subtabs" role="tablist" aria-label="커뮤니티 메뉴">
        <button type="button" role="tab" aria-selected={activeTab === "meetings"} className={activeTab === "meetings" ? "active" : ""} onClick={() => setActiveTab("meetings")}>동네 모임</button>
        <button type="button" role="tab" aria-selected={activeTab === "marketplace"} className={activeTab === "marketplace" ? "active" : ""} onClick={() => setActiveTab("marketplace")}>동네 중고장터</button>
      </div>
      <div className="community-subtab-panel" role="tabpanel" hidden={activeTab !== "meetings"}>{children}</div>
      <div className="community-subtab-panel" role="tabpanel" hidden={activeTab !== "marketplace"}>
        <CommunityMarketplace regionCode={regionCode} regionName={regionName} regionCodes={regionCodes} regionNames={regionNames} currentUserId={currentUserId} onStartChat={onStartChat} onToast={onToast} />
      </div>
    </section>
  );
}

function CommunityMarketplace({ regionCode, regionName, currentUserId, onStartChat, onToast }: MarketplaceProps) {
  const currentRegionLabel = useMemo(() => formatMarketplaceRegion(regionCode, regionName), [regionCode, regionName]);
  const [savedListings, setSavedListings] = useState<MarketplaceListing[]>(readSavedListings);
  const [favoriteState, setFavoriteState] = useState(() => ({ userId: currentUserId, ids: readFavoriteIds(currentUserId) }));
  const [listingStatusOverrides, setListingStatusOverrides] = useState(readMarketplaceStatusUpdates);
  const favoriteIds = favoriteState.userId === currentUserId ? favoriteState.ids : readFavoriteIds(currentUserId);
  const [selectedListing, setSelectedListing] = useState<MarketplaceListing | null>(null);
  const [detailPhotoIndex, setDetailPhotoIndex] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [price, setPrice] = useState("");
  const [isGiveaway, setIsGiveaway] = useState(false);
  const [description, setDescription] = useState("");
  const [photoDataUrls, setPhotoDataUrls] = useState<string[]>([]);
  const [representativePhotoIndex, setRepresentativePhotoIndex] = useState(0);
  const [photoProcessing, setPhotoProcessing] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    try {
      window.localStorage.setItem(LISTING_STORAGE_KEY, JSON.stringify(savedListings));
    } catch {
      console.warn("[중고장터] 로컬 저장에 실패했습니다.");
    }
  }, [savedListings]);

  useEffect(() => {
    if (favoriteState.userId !== currentUserId) {
      setFavoriteState({ userId: currentUserId, ids: readFavoriteIds(currentUserId) });
      return;
    }
    try {
      window.localStorage.setItem(favoriteStorageKey(currentUserId), JSON.stringify(favoriteState.ids));
    } catch {
      console.warn("[중고장터] 찜 상태 저장에 실패했습니다.");
    }
  }, [currentUserId, favoriteState]);

  useEffect(() => {
    const refresh = () => setListingStatusOverrides(readMarketplaceStatusUpdates());
    const handleStatusChanged = (event: Event) => {
      const detail = (event as CustomEvent<{ listingId: number; status: unknown; updatedAt: number }>).detail;
      const listingId = detail?.listingId;
      const status = detail?.status;
      const updatedAt = detail?.updatedAt;
      if (!detail || !Number.isSafeInteger(listingId) || !isMarketplaceListingStatus(status) || !Number.isFinite(updatedAt)) {
        refresh();
        return;
      }
      setListingStatusOverrides((current) => ({
        ...current,
        [String(listingId)]: { status, updatedAt },
      }));
    };
    window.addEventListener(MARKETPLACE_STATUS_CHANGED_EVENT, handleStatusChanged);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(MARKETPLACE_STATUS_CHANGED_EVENT, handleStatusChanged);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  useEffect(() => {
    setSelectedListing(null);
    setDetailPhotoIndex(0);
  }, [regionCode]);

  const listings = useMemo(() => {
    const seeded = createDemoMarketplaceListings(regionCode, currentRegionLabel);
    const local = filterByRegionCodes(savedListings, regionCode ? [regionCode] : []);
    return [...local, ...seeded]
      .map((listing) => {
        const statusUpdate = listingStatusOverrides[String(listing.id)];
        return {
          ...listing,
          regionLabel: currentRegionLabel,
          ...(statusUpdate ? { status: statusUpdate.status, updatedAt: statusUpdate.updatedAt } : {}),
        };
      })
      .sort((a, b) => {
        const aCompleted = a.status === "거래완료";
        const bCompleted = b.status === "거래완료";
        if (aCompleted !== bCompleted) return aCompleted ? 1 : -1;
        return (b.updatedAt ?? b.createdAt ?? 0) - (a.updatedAt ?? a.createdAt ?? 0);
      });
  }, [currentRegionLabel, listingStatusOverrides, regionCode, savedListings]);

  const favoriteListings = useMemo(
    () => listings.filter((listing) => favoriteIds.includes(listing.id)),
    [favoriteIds, listings],
  );

  const toggleFavorite = (listing: MarketplaceListing) => {
    setFavoriteState(current => {
      const currentIds = current.userId === currentUserId ? current.ids : readFavoriteIds(currentUserId);
      const nextIds = currentIds.includes(listing.id)
        ? currentIds.filter(id => id !== listing.id)
        : [...currentIds, listing.id];
      return { userId: currentUserId, ids: nextIds };
    });
  };

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const selectedFiles = Array.from(input.files ?? []);
    input.value = "";
    if (!selectedFiles.length) return;

    const remaining = MAX_LISTING_PHOTOS - photoDataUrls.length;
    if (remaining <= 0) {
      setFormError("사진은 최대 6장까지 등록할 수 있습니다.");
      return;
    }
    const files = selectedFiles.slice(0, remaining);
    let nextError = selectedFiles.length > remaining ? "사진은 최대 6장까지 등록할 수 있습니다." : "";
    const validFiles: File[] = [];
    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        nextError = "이미지 파일만 등록할 수 있습니다.";
        continue;
      }
      if (file.size > MAX_INPUT_PHOTO_BYTES) {
        nextError = "각 사진은 2MB 이하로 선택해 주세요.";
        continue;
      }
      validFiles.push(file);
    }
    if (!validFiles.length) {
      setFormError(nextError || "이미지 파일을 선택해 주세요.");
      return;
    }

    setPhotoProcessing(true);
    try {
      const compressed = await Promise.all(validFiles.map(compressPhotoFile));
      setPhotoDataUrls(current => [...current, ...compressed].slice(0, MAX_LISTING_PHOTOS));
      setFormError(nextError);
    } catch {
      setFormError("사진을 불러오지 못했습니다. 다시 선택해 주세요.");
    } finally {
      setPhotoProcessing(false);
    }
  };

  const removePhoto = (photoIndex: number) => {
    setPhotoDataUrls(current => current.filter((_, index) => index !== photoIndex));
    setRepresentativePhotoIndex(current => {
      if (current === photoIndex) return 0;
      return current > photoIndex ? current - 1 : current;
    });
    setFormError("");
  };

  const resetForm = () => {
    setTitle("");
    setCategory(CATEGORIES[0]);
    setPrice("");
    setIsGiveaway(false);
    setDescription("");
    setPhotoDataUrls([]);
    setRepresentativePhotoIndex(0);
    setPhotoProcessing(false);
    setFormError("");
  };

  const submitListing = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (photoProcessing) return;
    const numericPrice = Number(price.replace(/[^0-9]/g, ""));
    if (!title.trim()) {
      setFormError("상품명을 입력해 주세요.");
      return;
    }
    if (!isGiveaway && (!Number.isFinite(numericPrice) || numericPrice <= 0)) {
      setFormError("판매 가격을 입력하거나 나눔을 선택해 주세요.");
      return;
    }
    const primaryIndex = Math.max(0, Math.min(representativePhotoIndex, photoDataUrls.length - 1));
    const orderedPhotoDataUrls = photoDataUrls.length
      ? [photoDataUrls[primaryIndex], ...photoDataUrls.filter((_, index) => index !== primaryIndex)]
      : [];
    const listing: MarketplaceListing = {
      id: Date.now(),
      title: title.trim(),
      category,
      price: isGiveaway ? null : numericPrice,
      description: description.trim() || "동네 이웃과 편하게 거래해요.",
      regionCode,
      regionLabel: currentRegionLabel,
      createdLabel: "방금 전",
      createdAt: Date.now(),
      sellerId: currentUserId,
      sellerNickname: "나",
      favoriteCount: 0,
      chatCount: 0,
      status: "판매중",
      tone: "peach",
      ...(orderedPhotoDataUrls.length ? { photoDataUrls: orderedPhotoDataUrls } : {}),
    };
    setSavedListings((current) => [listing, ...current]);
    setCreateOpen(false);
    resetForm();
    onToast?.("상품이 동네 중고장터에 등록됐어요.");
  };

  const changeListingStatus = (status: ListingStatus) => {
    if (!selectedListing || !canManageMarketplaceListing(selectedListing.sellerId, currentUserId)) return;
    const updatedAt = Date.now();
    saveMarketplaceStatusUpdate(selectedListing.id, status, updatedAt);
    setSelectedListing((current) => current?.id === selectedListing.id ? { ...current, status, updatedAt } : current);
  };

  const startChat = (listing: MarketplaceListing) => {
    if (listing.sellerId === currentUserId) {
      onToast?.("내가 등록한 상품에는 거래 문의를 보낼 수 없어요.");
      return;
    }
    setSelectedListing(null);
    onStartChat(listing);
  };

  return (
    <div className="marketplace-page">
      <section className="marketplace-favorites" aria-label="내가 찜한 상품">
        <div className="marketplace-favorites-heading"><h3>내가 찜한 상품</h3></div>
        {favoriteListings.length === 0 ? (
          <p className="marketplace-favorites-empty">관심 있는 상품에 하트를 눌러보세요</p>
        ) : (
          <div className="marketplace-favorites-scroll" aria-live="polite">
            {favoriteListings.map((listing) => (
              <button
                type="button"
                className="marketplace-favorite-item"
                key={listing.id}
                aria-label={`${listing.title} 상세 보기`}
                onClick={() => { setSelectedListing(listing); setDetailPhotoIndex(0); }}
              >
                <ListingImage listing={listing} compact />
                <span>{listing.title}</span>
              </button>
            ))}
          </div>
        )}
      </section>
      <header className="marketplace-heading">
        <div>
          <h2>동네 중고장터</h2>
        </div>
      </header>
      <div className="marketplace-feed" aria-label="중고 상품 목록">
        {listings.length === 0 ? <p className="marketplace-feed-empty">이 동네에는 등록된 상품이 없습니다.</p> : listings.map((listing) => {
          const isFavorite = favoriteIds.includes(listing.id);
          return (
            <button type="button" className={`marketplace-listing ${listing.status === "거래완료" ? "is-completed" : ""}`} key={listing.id} onClick={() => { setSelectedListing(listing); setDetailPhotoIndex(0); }}>
              <ListingImage listing={listing} compact />
              <span className="marketplace-listing-copy">
                <span className="marketplace-listing-title-row">
                  <em className={`marketplace-status marketplace-status-${listing.status === "판매중" ? "selling" : listing.status === "예약중" ? "reserved" : "done"}`}>{listing.status}</em>
                  <strong>{listing.title}</strong>
                </span>
                <span className="marketplace-listing-meta">{listing.regionLabel} <i>·</i> {listing.createdLabel}</span>
                <b className={`marketplace-price ${listing.price === null ? "giveaway" : ""}`}>{priceLabel(listing.price)}</b>
                <span className="marketplace-listing-stats"><span className={isFavorite ? "favorited" : ""}><Heart size={14} fill={isFavorite ? "currentColor" : "none"} /> {listing.favoriteCount + (isFavorite ? 1 : 0)}</span><span><MessageCircle size={14} /> {listing.chatCount}</span></span>
              </span>
            </button>
          );
        })}
      </div>
      <button type="button" className="marketplace-fab" onClick={() => setCreateOpen(true)} aria-label="중고 상품 판매하기"><Plus size={19} strokeWidth={2.8} /><span>판매하기</span></button>

      {selectedListing && (
        <div className="marketplace-overlay marketplace-detail-overlay" onClick={() => setSelectedListing(null)}>
          <section className="marketplace-sheet marketplace-detail-sheet" role="dialog" aria-modal="true" aria-label="상품 상세" onClick={(event) => event.stopPropagation()}>
            <div className="marketplace-detail-scroll">
              <div className="marketplace-detail-hero">
                <ListingGallery listing={selectedListing} index={detailPhotoIndex} onIndexChange={setDetailPhotoIndex} />
                <button type="button" className="marketplace-detail-back" onClick={() => setSelectedListing(null)} aria-label="상품 상세 닫기"><X size={22} /></button>
              </div>
              <div className="marketplace-detail-content">
                <div className="marketplace-seller-row"><div className="marketplace-avatar">{selectedListing.sellerNickname.slice(0, 1)}</div><div><strong>{selectedListing.sellerNickname}</strong><span>{selectedListing.regionLabel}</span></div></div>
                <div className="marketplace-detail-title"><span>{selectedListing.category} <i>·</i> {selectedListing.createdLabel}</span><h2>{selectedListing.title}</h2><strong className={selectedListing.price === null ? "giveaway" : ""}>{priceLabel(selectedListing.price)}</strong></div>
                <div className="marketplace-detail-description"><p>{selectedListing.description}</p><span>관심 {selectedListing.favoriteCount + (favoriteIds.includes(selectedListing.id) ? 1 : 0)} · 채팅 {selectedListing.chatCount}</span></div>
                <div className="marketplace-status-line">
                  <span>거래 상태</span>
                  {canManageMarketplaceListing(selectedListing.sellerId, currentUserId) ? (
                    <div className="marketplace-seller-status-controls" role="group" aria-label="판매자 거래 상태 변경">
                      {(["판매중", "예약중", "거래완료"] as ListingStatus[]).map((status) => (
                        <button type="button" key={status} aria-pressed={selectedListing.status === status} onClick={() => changeListingStatus(status)}>{status}</button>
                      ))}
                    </div>
                  ) : (
                    <b className={`marketplace-status marketplace-status-${selectedListing.status === "판매중" ? "selling" : selectedListing.status === "예약중" ? "reserved" : "done"}`}>{selectedListing.status}</b>
                  )}
                </div>
              </div>
            </div>
            <footer className="marketplace-detail-actions"><button type="button" className={`marketplace-heart-button ${favoriteIds.includes(selectedListing.id) ? "active" : ""}`} aria-pressed={favoriteIds.includes(selectedListing.id)} onClick={() => toggleFavorite(selectedListing)}><Heart size={20} fill={favoriteIds.includes(selectedListing.id) ? "currentColor" : "none"} /><span>찜</span></button><button type="button" className="marketplace-chat-button" onClick={() => startChat(selectedListing)}><MessageCircle size={18} />1:1 채팅으로 거래하기</button></footer>
          </section>
        </div>
      )}

      {createOpen && (
        <div className="marketplace-overlay marketplace-create-overlay" onClick={() => { if (photoProcessing) return; setCreateOpen(false); resetForm(); }}>
          <section className="marketplace-sheet marketplace-create-sheet" role="dialog" aria-modal="true" aria-label="중고거래 글쓰기" onClick={(event) => event.stopPropagation()}>
            <header className="marketplace-sheet-header marketplace-create-header"><div><strong>중고거래 글쓰기</strong><span>{currentRegionLabel}</span></div><button type="button" onClick={() => { if (photoProcessing) return; setCreateOpen(false); resetForm(); }} aria-label="등록 닫기" disabled={photoProcessing}><X size={20} /></button></header>
            <form className="marketplace-create-form" onSubmit={submitListing}>
              <div className="marketplace-create-fields">
                <div className="marketplace-photo-manager">
                  <label className={`marketplace-photo-upload ${photoDataUrls.length >= MAX_LISTING_PHOTOS ? "disabled" : ""}`}>
                    <Camera size={24} aria-hidden="true" />
                    <strong>사진 추가 ({photoDataUrls.length}/6)</strong>
                    <span>{photoProcessing ? "사진 처리 중" : "최대 6장 · 원하는 대표 사진 선택"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={photoProcessing || photoDataUrls.length >= MAX_LISTING_PHOTOS}
                      onChange={handlePhotoChange}
                      aria-label="상품 사진 여러 장 선택"
                    />
                  </label>
                  {photoDataUrls.length > 0 && (
                    <div className="marketplace-photo-preview-list" aria-label="등록할 사진 미리보기">
                      {photoDataUrls.map((photo, photoIndex) => {
                        const isRepresentative = photoIndex === representativePhotoIndex;
                        return (
                          <div
                            className={`marketplace-photo-preview ${isRepresentative ? "is-representative" : ""}`}
                            key={`${photoIndex}-${photo.slice(-24)}`}
                          >
                            <button
                              type="button"
                              className="marketplace-photo-preview-select"
                              onClick={() => setRepresentativePhotoIndex(photoIndex)}
                              aria-pressed={isRepresentative}
                              aria-label={`사진 ${photoIndex + 1}을 대표 사진으로 선택`}
                            >
                              <img src={photo} alt={`등록할 상품 사진 ${photoIndex + 1}`} />
                            </button>
                            {isRepresentative && <span className="marketplace-photo-primary-label">대표</span>}
                            <button
                              type="button"
                              className="marketplace-photo-delete"
                              onClick={() => removePhoto(photoIndex)}
                              aria-label={`사진 ${photoIndex + 1} 삭제`}
                            >
                              <X size={14} />
                            </button>
                            <button
                              type="button"
                              className="marketplace-photo-make-primary"
                              onClick={() => setRepresentativePhotoIndex(photoIndex)}
                              aria-pressed={isRepresentative}
                              disabled={isRepresentative}
                            >
                              {isRepresentative ? "대표 사진" : "대표 선택"}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                <label className="marketplace-form-field"><span>상품명</span><input value={title} onChange={(event) => setTitle(removeEmojiText(event.target.value))} placeholder="어떤 물건을 판매하나요?" maxLength={40} /></label>
                <label className="marketplace-form-field"><span>카테고리</span><select value={category} onChange={(event) => setCategory(event.target.value)}>{CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
                <div className="marketplace-form-field"><span>가격</span><div className="marketplace-price-input-row"><input inputMode="numeric" value={price} onChange={(event) => setPrice(event.target.value.replace(/[^0-9]/g, ""))} placeholder="가격을 입력해 주세요" disabled={isGiveaway} /><span>원</span></div><label className="marketplace-giveaway-check"><input type="checkbox" checked={isGiveaway} onChange={(event) => { setIsGiveaway(event.target.checked); setFormError(""); }} /><span>무료 나눔으로 올리기</span></label></div>
                <label className="marketplace-form-field"><span>자세한 설명</span><textarea value={description} onChange={(event) => setDescription(removeEmojiText(event.target.value))} placeholder="상품 상태와 거래 방법을 적어주세요." rows={4} maxLength={500} /></label>
                {formError && <p className="marketplace-form-error" role="alert">{formError}</p>}
              </div>
              <footer className="marketplace-create-footer"><button type="submit" className="marketplace-submit-button" disabled={photoProcessing}>동네에 올리기</button></footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
