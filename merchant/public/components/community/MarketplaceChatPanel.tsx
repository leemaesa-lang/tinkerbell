import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, MessageCircle, Package, Send, UserRound } from "lucide-react";
import type { MarketplaceListing } from "./CommunityMarketplace";
import "./MarketplaceChatPanel.css";
import { MARKETPLACE_STATUS_CHANGED_EVENT, readMarketplaceStatusUpdates } from "./marketplace-status";

export type CommunityChatSubtab = "marketplace" | "meetings";

type DirectMessage = {
  id: string;
  sender: "buyer" | "seller" | "system";
  text: string;
  createdAt: number;
};

type DirectRoom = {
  id: string;
  listing: MarketplaceListing;
  messages: DirectMessage[];
  updatedAt: number;
};

type MarketplaceChatPanelProps = {
  currentUserId: string;
  pendingListing: MarketplaceListing | null;
  onPendingListingHandled: () => void;
  onBackToList: () => void;
};

function removeEmoji(value: string): string {
  return value
    .replace(/(?:[#*0-9]\uFE0F?\u20E3)|[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\uFE0F\u200D\u20E3\u{E0020}-\u{E007F}]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function directRoomId(currentUserId: string, listing: MarketplaceListing): string {
  return `marketplace:${currentUserId}:${listing.sellerId}:${listing.id}`;
}

function readRooms(storageKey: string): DirectRoom[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is DirectRoom => {
      if (!value || typeof value !== "object") return false;
      const room = value as Partial<DirectRoom>;
      return typeof room.id === "string"
        && Boolean(room.listing && typeof room.listing === "object")
        && typeof room.listing?.title === "string"
        && typeof room.listing?.sellerId === "string"
        && Array.isArray(room.messages)
        && typeof room.updatedAt === "number";
    });
  } catch {
    return [];
  }
}

function moneyLabel(price: number | null): string {
  return price === null ? "나눔" : `${new Intl.NumberFormat("ko-KR").format(price)}원`;
}

function compactTime(timestamp: number): string {
  const elapsed = Math.max(0, Date.now() - timestamp);
  if (elapsed < 60_000) return "방금 전";
  if (elapsed < 3_600_000) return `${Math.floor(elapsed / 60_000)}분 전`;
  if (elapsed < 86_400_000) return `${Math.floor(elapsed / 3_600_000)}시간 전`;
  return new Date(timestamp).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric" });
}

function clockTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false });
}

function statusClass(status: MarketplaceListing["status"]): string {
  if (status === "판매중") return "selling";
  if (status === "예약중") return "reserved";
  return "done";
}

function ListingVisual({ listing, compact = false }: { listing: MarketplaceListing; compact?: boolean }) {
  const title = removeEmoji(listing.title) || "중고 상품";
  const representativePhoto = listing.photoDataUrls?.[0] ?? listing.photoDataUrl;
  return (
    <span className={`marketplace-chat-product-visual ${compact ? "compact" : ""}`} aria-label={`${title} 상품 사진`}>
      {representativePhoto ? <img src={representativePhoto} alt="" /> : <Package size={compact ? 22 : 25} aria-hidden="true" />}
    </span>
  );
}

function persistedRoom(room: DirectRoom): DirectRoom {
  const listing = { ...room.listing };
  const representativePhoto = listing.photoDataUrls?.[0] ?? listing.photoDataUrl;
  listing.photoDataUrls = representativePhoto && representativePhoto.length <= 350_000 ? [representativePhoto] : [];
  delete listing.photoDataUrl;
  return { ...room, listing };
}

function syncRoomStatuses(rooms: DirectRoom[]): DirectRoom[] {
  const updates = readMarketplaceStatusUpdates();
  return rooms.map((room) => {
    const update = updates[String(room.listing.id)];
    if (!update) return room;
    return {
      ...room,
      listing: { ...room.listing, status: update.status, updatedAt: update.updatedAt },
      updatedAt: Math.max(room.updatedAt, update.updatedAt),
    };
  });
}

export function MarketplaceChatPanel({ currentUserId, pendingListing, onPendingListingHandled, onBackToList }: MarketplaceChatPanelProps) {
  const userKey = encodeURIComponent(currentUserId || "guest");
  const storageKey = `dangam_marketplace_direct_rooms_v1_${userKey}`;
  const activeStorageKey = `${storageKey}_active`;
  const [rooms, setRooms] = useState<DirectRoom[]>(() => syncRoomStatuses(readRooms(storageKey)));
  const [activeRoomId, setActiveRoomId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(activeStorageKey);
  });
  const [draft, setDraft] = useState("");
  const messageEndRef = useRef<HTMLDivElement>(null);
  const processedListingRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(rooms.map(persistedRoom)));
    } catch (error) {
      console.warn("[중고거래 채팅 저장 실패]", error);
    }
  }, [rooms, storageKey]);

  useEffect(() => {
    const refreshStatuses = () => setRooms((current) => syncRoomStatuses(current));
    window.addEventListener(MARKETPLACE_STATUS_CHANGED_EVENT, refreshStatuses);
    window.addEventListener("storage", refreshStatuses);
    return () => {
      window.removeEventListener(MARKETPLACE_STATUS_CHANGED_EVENT, refreshStatuses);
      window.removeEventListener("storage", refreshStatuses);
    };
  }, []);

  useEffect(() => {
    try {
      if (activeRoomId) window.localStorage.setItem(activeStorageKey, activeRoomId);
      else window.localStorage.removeItem(activeStorageKey);
    } catch {
      // The open conversation remains usable for this session if storage is unavailable.
    }
  }, [activeRoomId, activeStorageKey]);

  useEffect(() => {
    if (!pendingListing) {
      processedListingRef.current = null;
      return;
    }
    const roomId = directRoomId(currentUserId, pendingListing);
    if (processedListingRef.current === roomId) return;
    processedListingRef.current = roomId;
    const now = Date.now();
    setRooms(current => {
      const existing = current.find(room => room.id === roomId);
      if (existing) {
        const updated = { ...existing, listing: { ...existing.listing, ...pendingListing }, updatedAt: now };
        return [updated, ...current.filter(room => room.id !== roomId)];
      }
      const title = removeEmoji(pendingListing.title) || "상품";
      const firstMessage: DirectMessage = {
        id: `${roomId}:started:${now}`,
        sender: "system",
        text: `${title} 거래 대화가 시작되었습니다. 판매자에게 궁금한 점을 남겨보세요.`,
        createdAt: now,
      };
      return [{ id: roomId, listing: pendingListing, messages: [firstMessage], updatedAt: now }, ...current];
    });
    setActiveRoomId(roomId);
    onPendingListingHandled();
  }, [pendingListing, currentUserId, onPendingListingHandled]);

  const selectedRoomId = pendingListing ? directRoomId(currentUserId, pendingListing) : activeRoomId;
  const activeRoom = useMemo(() => rooms.find(room => room.id === selectedRoomId) ?? null, [rooms, selectedRoomId]);
  const orderedRooms = useMemo(() => [...rooms].sort((a, b) => b.updatedAt - a.updatedAt), [rooms]);

  useEffect(() => {
    if (!activeRoomId || !activeRoom) return;
    messageEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeRoomId, activeRoom?.messages.length]);

  const openRoom = (roomId: string) => {
    setActiveRoomId(roomId);
    setDraft("");
  };

  const sendMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeRoom) return;
    const text = removeEmoji(draft);
    if (!text) return;
    const now = Date.now();
    const message: DirectMessage = {
      id: `${activeRoom.id}:buyer:${now}`,
      sender: "buyer",
      text,
      createdAt: now,
    };
    setRooms(current => current.map(room => room.id === activeRoom.id
      ? { ...room, messages: [...room.messages, message], updatedAt: now }
      : room));
    setDraft("");
  };



  if (activeRoom) {
    const sellerName = removeEmoji(activeRoom.listing.sellerNickname) || "판매자";
    const productTitle = removeEmoji(activeRoom.listing.title) || "중고 상품";
    return (
      <section className="marketplace-chat-panel marketplace-chat-room-view" aria-label={`${productTitle} 중고거래 1:1 채팅`}>
        <header className="marketplace-chat-room-header">
          <button type="button" aria-label="중고거래 대화 목록으로" onClick={() => { setActiveRoomId(null); setDraft(""); onBackToList(); }}><ArrowLeft size={20} /></button>
          <strong>{sellerName}</strong>
          <span>1:1 거래 대화</span>
        </header>
        <div className="marketplace-chat-product-bar">
          <ListingVisual listing={activeRoom.listing} compact />
          <span className="marketplace-chat-product-copy"><strong>{productTitle}</strong><b>{moneyLabel(activeRoom.listing.price)}</b></span>
          <span className="marketplace-chat-status-readonly" aria-label={`거래 상태: ${activeRoom.listing.status}`}>
            <small>거래 상태</small>
            <em className={`marketplace-chat-status ${statusClass(activeRoom.listing.status)}`}>{activeRoom.listing.status}</em>
          </span>
        </div>
        <div className="marketplace-chat-messages" role="log" aria-label="대화 내용" aria-live="polite">
          {activeRoom.messages.map(message => message.sender === "system" ? (
            <p className="marketplace-chat-system-message" key={message.id}>{removeEmoji(message.text)}<time>{clockTime(message.createdAt)}</time></p>
          ) : (
            <article className={`marketplace-chat-message ${message.sender === "buyer" ? "mine" : "theirs"}`} key={message.id}>
              {message.sender === "seller" && <span className="marketplace-chat-message-author">{sellerName}</span>}
              <p>{removeEmoji(message.text)}</p>
              <time>{clockTime(message.createdAt)}</time>
            </article>
          ))}
          <div ref={messageEndRef} />
        </div>
        <form className="marketplace-chat-composer" onSubmit={sendMessage}>
          <input value={draft} onChange={event => setDraft(removeEmoji(event.currentTarget.value))} aria-label="메시지 입력" placeholder="메시지를 입력하세요" />
          <button type="submit" aria-label="메시지 보내기" disabled={!removeEmoji(draft)}><Send size={18} /></button>
        </form>
      </section>
    );
  }

  return (
    <section className="marketplace-chat-panel marketplace-chat-list-view" aria-label="중고거래 채팅 목록">
      <h2>중고거래 대화</h2>
      <div className="marketplace-direct-room-list">
        {orderedRooms.map(room => {
          const sellerName = removeEmoji(room.listing.sellerNickname) || "판매자";
          const lastMessage = room.messages[room.messages.length - 1];
          const title = removeEmoji(room.listing.title) || "중고 상품";
          return (
            <button type="button" className="marketplace-direct-room-card" key={room.id} onClick={() => openRoom(room.id)} aria-label={`${sellerName}님과 ${title} 거래 대화 열기`}>
              <span className="marketplace-chat-avatar" aria-hidden="true">{sellerName ? sellerName.slice(0, 1) : <UserRound size={20} />}</span>
              <span className="marketplace-direct-room-copy">
                <span className="marketplace-direct-room-heading"><strong>{sellerName}</strong><time>{compactTime(lastMessage?.createdAt ?? room.updatedAt)}</time></span>
                <span className="marketplace-direct-room-preview">{removeEmoji(lastMessage?.text ?? "대화를 시작해 보세요.")}</span>
              </span>
              <span className="marketplace-direct-room-product">
                <ListingVisual listing={room.listing} compact />
                <em className={`marketplace-chat-status ${statusClass(room.listing.status)}`}>{room.listing.status}</em>
              </span>
            </button>
          );
        })}
        {!orderedRooms.length && (
          <div className="marketplace-chat-empty">
            <MessageCircle size={28} aria-hidden="true" />
            <strong>중고거래 대화가 없습니다.</strong>
            <span>상품 상세에서 거래 문의를 시작하면 대화가 여기에 표시됩니다.</span>
          </div>
        )}
      </div>
    </section>
  );
}
