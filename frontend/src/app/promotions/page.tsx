"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Copy, Check, Gift, Tag } from "lucide-react";
import { api } from "@/lib/api";
import { Coupon } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { describeCouponValue } from "@/lib/careLabels";
import { useStoreConfig } from "@/hooks/useStoreConfig";

function CouponCard({ coupon }: { coupon: Coupon }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Trình duyệt chặn clipboard: khách vẫn đọc được mã trên thẻ
    }
  }

  return (
    <div className="flex overflow-hidden rounded-lg border border-asphalt-border bg-asphalt-surface">
      <div className="flex w-28 shrink-0 flex-col items-center justify-center bg-ignition/10 p-3 text-center">
        <Tag size={20} className="mb-1 text-ignition" />
        <p className="font-display text-lg font-bold leading-tight text-ignition">{describeCouponValue(coupon)}</p>
      </div>
      <div className="flex flex-1 flex-col justify-between gap-2 border-l border-dashed border-asphalt-border p-4">
        <div>
          <p className="text-sm text-ink">{coupon.description || "Mã giảm giá"}</p>
          <p className="mt-1 text-xs text-ink-faint">
            {coupon.minOrder > 0 ? `Đơn từ ${formatPrice(coupon.minOrder)}` : "Không yêu cầu giá trị tối thiểu"}
            {coupon.endsAt && ` · HSD ${new Date(coupon.endsAt).toLocaleDateString("vi-VN")}`}
          </p>
        </div>
        <button
          onClick={copy}
          className="flex items-center gap-2 self-start rounded border border-dashed border-ignition/60 px-3 py-1 font-mono text-sm font-bold text-ignition transition hover:bg-ignition/10"
        >
          {coupon.code}
          {copied ? <Check size={14} /> : <Copy size={14} />}
        </button>
      </div>
    </div>
  );
}

export default function PromotionsPage() {
  const store = useStoreConfig();
  const { data: coupons, isLoading } = useQuery({
    queryKey: ["active-coupons"],
    queryFn: () => api.get<Coupon[]>("/coupons/active"),
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-ink">Khuyến mãi</h1>
      <p className="mt-1 text-sm text-ink-muted">Sao chép mã và nhập ở trang thanh toán để được giảm giá.</p>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-xl font-bold text-ink">Mã giảm giá đang chạy</h2>
        {isLoading && <p className="text-ink-muted">Đang tải...</p>}
        {coupons && coupons.length === 0 && <p className="text-ink-muted">Hiện chưa có mã giảm giá nào, bạn quay lại sau nhé.</p>}
        <div className="grid gap-3 md:grid-cols-2">
          {coupons?.map((c) => (
            <CouponCard key={c._id} coupon={c} />
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-bold text-ink">
          <Gift size={20} className="text-hazard" /> Quà tặng theo đơn hàng
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {store.giftRules.map((r) => (
            <div key={r.minOrder} className="rounded-lg border border-hazard/40 bg-hazard/10 p-4">
              <p className="font-display text-lg font-bold text-hazard">Đơn từ {formatPrice(r.minOrder)}</p>
              <p className="text-sm text-ink">Tặng {r.gift}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink-faint">
          Quà tặng tự động áp dụng khi đặt hàng, không cần nhập mã. Xem thêm{" "}
          <Link href="/policy/qua-tang-uu-dai" className="text-ignition hover:underline">
            chính sách quà tặng và ưu đãi
          </Link>
          .
        </p>
      </section>

      <section className="mt-10 rounded-lg border border-asphalt-border bg-asphalt-surface p-5">
        <h2 className="font-display text-xl font-bold text-ink">Sản phẩm đang giảm giá</h2>
        <p className="mt-1 text-sm text-ink-muted">Xem toàn bộ phụ kiện đang có giá ưu đãi và sản phẩm có quà tặng kèm.</p>
        <Link
          href="/products?onSale=true"
          className="mt-3 inline-block rounded-full bg-ignition px-5 py-2 text-sm font-semibold text-asphalt transition hover:bg-ignition-hover"
        >
          Xem sản phẩm giảm giá
        </Link>
      </section>
    </div>
  );
}
