import { useMemo, useState } from "react";
import { RegionPicker, findAdminRegionByCode, getAdminDistricts } from "@tinkerbell/region-picker";
import { useRegionSelection } from "@/contexts/RegionContext";
import { createDangamApi } from "@/lib/dangam-coupons/shared/createDangamApi";
import { useMerchantCoupons } from "@/lib/dangam-coupons/merchant/useMerchantCoupons";

const today = new Date().toISOString().slice(0, 10);
const monthEnd = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

export default function CouponManagement() {
  const { selection, setRegionCodes } = useRegionSelection();
  const initialRegion = findAdminRegionByCode(selection.codes[0] ?? "") ?? findAdminRegionByCode("1168064000")!;
  const [province, setProvince] = useState(initialRegion.province);
  const [district, setDistrict] = useState(initialRegion.district);
  const [regionQuery, setRegionQuery] = useState("");
  const api = useMemo(() => createDangamApi(() => window.localStorage.getItem("dangam_access_token") ?? ""), []);
  const storeId = window.localStorage.getItem("dangam_merchant_store_id") ?? "demo-store";
  const { coupons, loading, error, createAndPublish } = useMerchantCoupons(api, storeId);
  const [title, setTitle] = useState("");
  const [discount, setDiscount] = useState("30");
  const [quantity, setQuantity] = useState("20");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const publish = async () => {
    if (!title.trim()) { setMessage("쿠폰명을 입력해 주세요."); return; }
    if (!selection.codes.length) { setMessage("대상 읍·면·동을 선택해 주세요."); return; }
    setBusy(true); setMessage("");
    try {
      await createAndPublish({
        title: title.trim(),
        description: "사업자 발행 쿠폰",
        terms: "매장 결제 시 쿠폰을 보여주세요.",
        campaignKind: "standard",
        discountType: "percent",
        discountValue: Number(discount),
        originalPrice: 10000,
        discountedPrice: Math.max(0, 10000 - Number(discount) * 100),
        quantity: Math.max(1, Number(quantity)),
        perCustomerLimit: 1,
        startsAt: `${today}T00:00:00.000Z`,
        endsAt: `${monthEnd}T23:59:59.000Z`,
        metadata: {
          targetRegionCodes: selection.codes,
          merchantInfo: { storeRegionCode: selection.codes[0] },
          usageModes: ["visit"],
          branchName: "본점",
          merchantName: "팅커벨 제휴 매장",
        },
      });
      setTitle("");
      setMessage("쿠폰이 발행되어 소비자 앱에 반영되었습니다.");
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "쿠폰 발행에 실패했습니다.");
    } finally {
      setBusy(false);
    }
  };
  return <main className="merchant-management-screen"><header><h1>쿠폰 관리</h1><p>발행 중 쿠폰</p></header><section className="merchant-publish-card"><h2>새 쿠폰 발행</h2><label>쿠폰명<input value={title} onChange={event => setTitle(event.target.value)} placeholder="예: 아메리카노 30% 할인" /></label><div className="merchant-form-grid"><label>할인율(%)<input type="number" min="1" max="100" value={discount} onChange={event => setDiscount(event.target.value)} /></label><label>수량<input type="number" min="1" value={quantity} onChange={event => setQuantity(event.target.value)} /></label></div><section aria-label="쿠폰 대상 지역"><h3>대상 지역 ({selection.labels.map(label => label.split(" ").slice(-1)[0]).join(", ") || "선택 필요"})</h3><RegionPicker idPrefix="consumer-coupon-target" province={province} district={district} selectedCodes={selection.codes} onProvinceChange={nextProvince => { setProvince(nextProvince); setDistrict(getAdminDistricts(nextProvince)[0] ?? ""); }} onDistrictChange={setDistrict} onSelectedCodesChange={setRegionCodes} searchQuery={regionQuery} onSearchQueryChange={setRegionQuery} searchPlaceholder="쿠폰 대상 읍·면·동 검색" /></section><button type="button" onClick={() => void publish()} disabled={busy}>{busy ? "발행 중..." : "쿠폰 발행"}</button>{message && <p role="status">{message}</p>}</section><section className="merchant-coupon-list"><h2>발행 중 쿠폰</h2>{loading && <p>불러오는 중...</p>}{error && <p role="alert">{error}</p>}{!loading && !coupons.length && <p>발행된 쿠폰이 없습니다.</p>}{coupons.map(coupon => <article key={coupon.id}><div><h3>{coupon.title}</h3><p>{coupon.discountValue}% 할인 · 잔여 {coupon.remaining_quantity}장</p></div><strong>{coupon.status === "active" ? "발행 중" : coupon.status}</strong></article>)}</section></main>;
}
