import { useCallback, useEffect, useMemo, useState } from "react";
import type { DangamApi } from "../shared/api";
import { consumerCoupons } from "../shared/consumer";
import type { AnyCouponFeedItem, MyCoupon } from "../shared/consumer";
import { createSharedConsumerBridge, toConsumerDto } from "./sharedConsumerBridge";
import type { ConsumerCouponDto } from "./integration-contract";

const wait = (ms: number) => new Promise(resolve => window.setTimeout(resolve, ms));

export function useSharedConsumerFeed(api: DangamApi, regionCodes: string[] = []) {
  const remote = useMemo(() => consumerCoupons(api), [api]);
  const bridge = useMemo(() => createSharedConsumerBridge(api), [api]);
  const regionCodeKey = regionCodes.join(",");
  const [feed, setFeed] = useState<AnyCouponFeedItem[]>([]);
  const [consumerCards, setConsumerCards] = useState<ConsumerCouponDto[]>([]);
  const [wallet, setWallet] = useState<MyCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const rows = await remote.homeFeed({ regionCodes: regionCodeKey ? regionCodeKey.split(",") : [] });
      let mine: MyCoupon[] = [];
      try { const walletRows = await remote.wallet(); if (Array.isArray(walletRows)) mine = walletRows; } catch { /* 사업자 서버가 쿠폰함 API를 별도로 제공하지 않아도 피드는 계속 표시 */ }
      setFeed(rows); setConsumerCards(rows.map(toConsumerDto)); setWallet(mine); setError(null);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "공용 쿠폰 API 조회 실패"); throw cause; }
    finally { setLoading(false); }
  }, [regionCodeKey, remote]);

  useEffect(() => {
    const controller = new AbortController();
    void refresh().catch(() => undefined);
    const listen = async () => { while (!controller.signal.aborted) { try { await bridge.listen(() => { void refresh().catch(() => undefined); }, controller.signal); } catch { /* reconnect below */ } if (!controller.signal.aborted) await wait(1500); } };
    void listen(); return () => controller.abort();
  }, [bridge, refresh]);

  const claim = useCallback(async (uiCouponId: string, options: Parameters<typeof bridge.claimCoupon>[1] = {}) => { const result = await bridge.claimCoupon(uiCouponId, options); await refresh(); return result; }, [bridge, refresh]);
  return { feed, consumerCards, wallet, loading, error, refresh, claim };
}
