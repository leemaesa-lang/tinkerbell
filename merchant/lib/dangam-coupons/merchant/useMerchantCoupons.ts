import { useCallback, useEffect, useMemo, useState } from "react";
import type { DangamApi } from "../shared/api";
import { merchantCoupons, type Coupon, type CouponDraft } from "./merchant";

export function useMerchantCoupons(api: DangamApi, storeId: string) {
  const remote = useMemo(() => merchantCoupons(api), [api]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const refresh = useCallback(async () => {
    if (!storeId) { setCoupons([]); setLoading(false); setError("매장 정보가 없습니다."); return; }
    try { setCoupons(await remote.list(storeId)); setError(null); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "쿠폰 목록을 불러오지 못했습니다."); }
    finally { setLoading(false); }
  }, [remote, storeId]);
  useEffect(() => { void refresh(); const controller = new AbortController(); void remote.listen(storeId, () => { void refresh(); }, controller.signal).catch(() => undefined); return () => controller.abort(); }, [refresh, remote, storeId]);
  const createAndPublish = useCallback(async (draft: CouponDraft) => { const created = await remote.createDraft(storeId, draft); const published = await remote.publish(created.id); await refresh(); return published; }, [refresh, remote, storeId]);
  return { coupons, loading, error, refresh, createAndPublish };
}
