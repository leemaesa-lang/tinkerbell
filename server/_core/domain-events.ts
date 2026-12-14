export type BusinessDomainEntity = "coupon" | "wallet" | "review" | "booking";

/** Public identifiers only: do not include names, phone numbers, PINs, or other user data. */
export type BusinessDomainEvent = {
  entity: BusinessDomainEntity;
  action: string;
  couponPublicId?: string;
  storePublicId?: string;
  claimPublicId?: string;
  reviewPublicId?: string;
  at: string;
};

type EventListener = (event: BusinessDomainEvent) => void;
const listeners = new Set<EventListener>();

/**
 * The unified MariaDB API currently runs as one Node process. This in-process bus
 * lets its tRPC and Consumer REST routes share updates without a second database.
 * If the API is later horizontally scaled, replace this transport with MariaDB
 * outbox polling or a shared pub/sub service; do not claim cross-process delivery.
 */
export function emitBusinessDomainEvent(event: Omit<BusinessDomainEvent, "at"> & { at?: string }): BusinessDomainEvent {
  const complete: BusinessDomainEvent = { ...event, at: event.at ?? new Date().toISOString() };
  for (const listener of listeners) {
    try {
      listener(complete);
    } catch (error) {
      console.error("Business domain event listener failed", error);
    }
  }
  return complete;
}

export function subscribeBusinessDomainEvents(listener: EventListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function businessDomainListenerCount(): number {
  return listeners.size;
}
