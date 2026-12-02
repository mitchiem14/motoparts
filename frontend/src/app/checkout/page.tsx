"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Gift, Tag, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/hooks/useCart";
import { useProduct } from "@/hooks/useProducts";
import { api, ApiRequestError } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import { CartItem, Coupon, Order, OrderPreview, PaymentMethod, ShippingAddress } from "@/lib/types";
import { describeCouponValue } from "@/lib/careLabels";
import { useStoreConfig } from "@/hooks/useStoreConfig";
import { VIETNAM_PROVINCES } from "@/lib/vietnamProvinces";

// useSearchParams bắt buộc nằm trong <Suspense> thì Next.js mới build được trang
export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-16 text-center text-ink-muted">Đang tải...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}

function CheckoutContent() {
  const { user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const { data: cart, isLoading: cartLoading } = useCart();

  // Chế độ "Mua ngay": /checkout?buyNow=<productId>&qty=<n> -> chỉ đặt riêng sản phẩm này, giỏ hàng giữ nguyên
  const buyNowId = searchParams.get("buyNow") ?? "";
  const buyNowQty = Math.max(1, Math.floor(Number(searchParams.get("qty"))) || 1);
  const isBuyNow = !!buyNowId;
  const buyNowBody = isBuyNow ? { buyNow: { productId: buyNowId, quantity: buyNowQty } } : {};
  const { data: buyNowProduct, isLoading: buyNowLoading } = useProduct(buyNowId);
  const isLoading = isBuyNow ? buyNowLoading : cartLoading;

  const [address, setAddress] = useState<ShippingAddress>({
    fullName: user?.name ?? "",
    phone: "",
    province: "",
    district: "",
    ward: "",
    detail: "",
  });
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  // ----- Mã giảm giá -----
  const store = useStoreConfig();
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [appliedPreview, setAppliedPreview] = useState<OrderPreview | null>(null); // Có giá trị khi đã áp mã thành công

  // Giá xem trước KHÔNG mã (backend tính, gồm phí ship và quà tặng) - nguồn số liệu duy nhất cho tóm tắt đơn
  const { data: basePreview } = useQuery({
    queryKey: [
      "order-preview",
      isBuyNow ? `buyNow:${buyNowId}:${buyNowQty}` : cart?.items.map((i) => `${i.product._id}:${i.quantity}`).join(","),
    ],
    queryFn: () => api.post<OrderPreview>("/orders/preview", buyNowBody),
    enabled: !!user && (isBuyNow ? !!buyNowProduct : (cart?.items.length ?? 0) > 0),
  });

  const { data: publicCoupons } = useQuery({
    queryKey: ["active-coupons"],
    queryFn: () => api.get<Coupon[]>("/coupons/active"),
    staleTime: 60_000,
  });

  const applyCouponMutation = useMutation({
    mutationFn: (code: string) => api.post<OrderPreview>("/orders/preview", { couponCode: code, ...buyNowBody }),
    onSuccess: (preview) => {
      setAppliedPreview(preview);
      setCouponError("");
    },
    onError: (err) => {
      setAppliedPreview(null);
      setCouponError(err instanceof ApiRequestError ? err.message : "Không áp dụng được mã giảm giá");
    },
  });

  const placeOrderMutation = useMutation({
    mutationFn: () =>
      api.post<Order>("/orders", {
        shippingAddress: address,
        paymentMethod,
        note: note || undefined,
        couponCode: appliedPreview?.couponCode || undefined,
        ...buyNowBody,
      }),
    onSuccess: (order) => {
      // Đơn hàng tạo xong -> giỏ hàng đã được Backend xóa sạch (order.controller.ts) -> làm mới cache
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      router.push(`/orders/${order._id}`);
    },
    onError: (err) => setError(err instanceof ApiRequestError ? err.message : "Đặt hàng thất bại, vui lòng thử lại"),
  });

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-ink-muted">
        Vui lòng <a href="/login" className="text-ignition hover:underline">đăng nhập</a> để đặt hàng.
      </div>
    );
  }

  if (isLoading) {
    return <div className="mx-auto max-w-3xl px-4 py-16 text-center text-ink-muted">Đang tải...</div>;
  }

  // Mua ngay -> chỉ 1 dòng hàng; ngược lại -> toàn bộ giỏ hàng
  const items: CartItem[] = isBuyNow
    ? buyNowProduct
      ? [{ product: buyNowProduct, quantity: buyNowQty }]
      : []
    : cart?.items ?? [];
  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-ink-muted">
        {isBuyNow ? "Không tìm thấy sản phẩm để đặt hàng." : "Giỏ hàng đang trống, không có gì để đặt hàng."}{" "}
        <a href="/products" className="text-ignition hover:underline">
          Quay lại mua sắm
        </a>
      </div>
    );
  }

  const localItemsPrice = items.reduce(
    (sum, item) => sum + (item.product.salePrice || item.product.price) * item.quantity,
    0
  );
  // Ưu tiên số liệu backend tính; trong lúc chờ thì tạm dùng số tự cộng từ giỏ hàng
  const pricing: OrderPreview = appliedPreview ??
    basePreview ?? {
      itemsPrice: localItemsPrice,
      discountAmount: 0,
      shippingFee: store.shippingFee,
      totalPrice: localItemsPrice + store.shippingFee,
      couponCode: null,
      couponDescription: null,
      orderGift: null,
      productGifts: [],
    };
  // Mốc quà tặng kế tiếp mà khách chưa đạt - khuyến khích mua thêm
  const nextGiftRule = store.giftRules.find((r) => r.minOrder > pricing.itemsPrice);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    placeOrderMutation.mutate();
  }

  const inputClass =
    "w-full rounded-lg border border-asphalt-border bg-asphalt-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-ignition";
  const labelClass = "mb-1 block text-xs font-mono uppercase tracking-wide text-ink-faint";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 font-display text-3xl font-bold uppercase tracking-wide text-ink">Thanh toán</h1>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* ----- Form địa chỉ + thanh toán ----- */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-5 lg:col-span-2">
          <div>
            <h2 className="mb-3 font-display text-lg font-bold uppercase text-ink">Địa chỉ giao hàng</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Họ và tên *</label>
                <input
                  required
                  value={address.fullName}
                  onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Số điện thoại *</label>
                <input
                  required
                  value={address.phone}
                  onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Tỉnh/Thành phố *</label>
                <select
                  required
                  value={address.province}
                  onChange={(e) => setAddress({ ...address, province: e.target.value })}
                  className={inputClass}
                >
                  <option value="">-- Chọn tỉnh/thành --</option>
                  {VIETNAM_PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Quận/Huyện *</label>
                <input
                  required
                  value={address.district}
                  onChange={(e) => setAddress({ ...address, district: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Phường/Xã *</label>
                <input
                  required
                  value={address.ward}
                  onChange={(e) => setAddress({ ...address, ward: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Địa chỉ cụ thể (số nhà, tên đường) *</label>
                <input
                  required
                  value={address.detail}
                  onChange={(e) => setAddress({ ...address, detail: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div>
            <h2 className="mb-3 font-display text-lg font-bold uppercase text-ink">Phương thức thanh toán</h2>
            <div className="flex flex-col gap-2">
              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-asphalt-border bg-asphalt-surface p-3">
                <input
                  type="radio"
                  checked={paymentMethod === "cod"}
                  onChange={() => setPaymentMethod("cod")}
                  className="accent-ignition"
                />
                <span className="text-sm text-ink">Thanh toán khi nhận hàng (COD)</span>
              </label>

              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-asphalt-border bg-asphalt-surface p-3">
                <input
                  type="radio"
                  checked={paymentMethod === "bank_transfer"}
                  onChange={() => setPaymentMethod("bank_transfer")}
                  className="accent-ignition"
                />
                <span className="text-sm text-ink">Chuyển khoản ngân hàng (quét mã QR)</span>
              </label>

              {paymentMethod === "bank_transfer" && (
                <p className="pl-3 text-xs text-ink-faint">
                  Mã QR chuyển khoản sẽ hiển thị ngay sau khi bạn đặt hàng thành công.
                </p>
              )}

              {/* VNPay/Momo chưa tích hợp cổng thanh toán thật - để sẵn UI cho hướng phát triển,
                  vô hiệu hóa để tránh gây hiểu nhầm lúc demo. */}
              {(["vnpay", "momo"] as const).map((method) => (
                <label
                  key={method}
                  className="flex cursor-not-allowed items-center gap-3 rounded-lg border border-asphalt-border bg-asphalt-surface p-3 opacity-50"
                >
                  <input type="radio" disabled className="accent-ignition" />
                  <span className="text-sm text-ink-muted">
                    {method === "vnpay" ? "VNPay" : "Momo"} <span className="text-xs">(Sắp ra mắt)</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className={labelClass}>Ghi chú (tùy chọn)</label>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className={inputClass} />
          </div>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={placeOrderMutation.isPending}
            className="rounded-full bg-ignition py-3 font-display font-bold uppercase tracking-wide text-asphalt transition hover:bg-ignition-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {placeOrderMutation.isPending ? "Đang đặt hàng..." : "Đặt hàng"}
          </button>
        </form>

        {/* ----- Tóm tắt đơn hàng ----- */}
        <div className="h-fit rounded-lg border border-asphalt-border bg-asphalt-surface p-4">
          <h2 className="mb-3 font-display text-lg font-bold uppercase text-ink">Đơn hàng</h2>
          {isBuyNow && (
            <p className="mb-3 rounded-lg bg-ignition/10 px-3 py-2 text-xs text-ink-muted">
              Mua ngay: đơn này chỉ gồm sản phẩm bên dưới, các sản phẩm trong giỏ hàng của bạn được giữ nguyên.
            </p>
          )}
          <div className="flex flex-col gap-2">
            {items.map((item) => (
              <div key={item.product._id} className="flex justify-between text-sm">
                <span className="text-ink-muted">
                  {item.product.name} × {item.quantity}
                </span>
                <span className="text-ink">
                  {formatPrice((item.product.salePrice || item.product.price) * item.quantity)}
                </span>
              </div>
            ))}
          </div>
          {/* ----- Mã giảm giá ----- */}
          <div className="mt-4 border-t border-asphalt-border pt-3">
            <p className="mb-1.5 flex items-center gap-1.5 font-mono text-xs uppercase tracking-wide text-ink-faint">
              <Tag size={12} /> Mã giảm giá
            </p>
            {appliedPreview?.couponCode ? (
              <div className="flex items-center justify-between rounded-lg border border-green-400/40 bg-green-400/10 px-3 py-2 text-sm">
                <div>
                  <p className="font-mono font-bold text-green-400">{appliedPreview.couponCode}</p>
                  {appliedPreview.couponDescription && (
                    <p className="text-xs text-ink-muted">{appliedPreview.couponDescription}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedPreview(null);
                    setCouponInput("");
                  }}
                  aria-label="Bỏ mã giảm giá"
                  className="text-ink-muted hover:text-ink"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (couponInput.trim()) applyCouponMutation.mutate(couponInput.trim());
                      }
                    }}
                    placeholder="Nhập mã"
                    className={inputClass + " font-mono uppercase"}
                  />
                  <button
                    type="button"
                    disabled={!couponInput.trim() || applyCouponMutation.isPending}
                    onClick={() => applyCouponMutation.mutate(couponInput.trim())}
                    className="shrink-0 rounded-lg bg-asphalt-raised px-3 text-sm text-ink transition hover:bg-ignition hover:text-asphalt disabled:opacity-50"
                  >
                    Áp dụng
                  </button>
                </div>
                {couponError && <p className="mt-1.5 text-xs text-red-400">{couponError}</p>}
                {publicCoupons && publicCoupons.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {publicCoupons.slice(0, 4).map((c) => (
                      <button
                        key={c._id}
                        type="button"
                        onClick={() => setCouponInput(c.code)}
                        title={c.description}
                        className="rounded border border-dashed border-ignition/50 px-2 py-0.5 font-mono text-[11px] text-ignition transition hover:bg-ignition/10"
                      >
                        {c.code} · {describeCouponValue(c)}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="mt-4 flex flex-col gap-1.5 border-t border-asphalt-border pt-3 text-sm">
            <div className="flex justify-between text-ink-muted">
              <span>Tạm tính</span>
              <span>{formatPrice(pricing.itemsPrice)}</span>
            </div>
            {pricing.discountAmount > 0 && (
              <div className="flex justify-between text-green-400">
                <span>Giảm giá ({pricing.couponCode})</span>
                <span>-{formatPrice(pricing.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-ink-muted">
              <span>Phí vận chuyển</span>
              <span className={pricing.shippingFee === 0 ? "text-green-400" : ""}>
                {pricing.shippingFee === 0 ? "Miễn phí" : formatPrice(pricing.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between border-t border-asphalt-border pt-1.5 font-display text-base font-bold text-ignition">
              <span>Tổng cộng</span>
              <span>{formatPrice(pricing.totalPrice)}</span>
            </div>
          </div>

          {/* ----- Quà tặng ----- */}
          {(pricing.orderGift || pricing.productGifts.length > 0) && (
            <div className="mt-3 rounded-lg border border-hazard/40 bg-hazard/10 p-3 text-sm">
              <p className="mb-1 flex items-center gap-1.5 font-semibold text-hazard">
                <Gift size={14} /> Quà tặng kèm đơn hàng
              </p>
              <ul className="list-inside list-disc text-xs text-ink">
                {pricing.orderGift && <li>{pricing.orderGift}</li>}
                {pricing.productGifts.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            </div>
          )}
          {nextGiftRule && (
            <p className="mt-3 text-xs text-ink-muted">
              Mua thêm <span className="font-semibold text-ignition">{formatPrice(nextGiftRule.minOrder - pricing.itemsPrice)}</span>{" "}
              để nhận: {nextGiftRule.gift}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
