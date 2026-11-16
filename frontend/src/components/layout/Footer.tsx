"use client";

import Link from "next/link";
import { MapPin } from "lucide-react";
import { useStoreConfig } from "@/hooks/useStoreConfig";

export function Footer() {
  const store = useStoreConfig();

  return (
    <footer className="mt-16 border-t border-asphalt-border bg-asphalt-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <p className="font-display text-xl font-bold uppercase text-ink">
            Moto<span className="text-ignition">Parts</span> AI
          </p>
          <p className="mt-2 text-sm text-ink-muted">Phụ kiện xe máy đúng dòng xe của bạn, có trợ lý AI tư vấn.</p>
        </div>

        <div>
          <p className="mb-2 font-mono text-xs uppercase tracking-wide text-ink-faint">Chính sách</p>
          <ul className="space-y-1.5 text-sm text-ink-muted">
            <li><Link href="/policy/qua-tang-uu-dai" className="hover:text-ignition">Quà tặng và ưu đãi</Link></li>
            <li><Link href="/policy/doi-tra" className="hover:text-ignition">Đổi trả hàng lỗi</Link></li>
            <li><Link href="/policy/huy-don" className="hover:text-ignition">Hủy đơn hàng</Link></li>
            <li><Link href="/policy/van-chuyen-thanh-toan" className="hover:text-ignition">Vận chuyển và thanh toán</Link></li>
          </ul>
        </div>

        <div>
          <p className="mb-2 font-mono text-xs uppercase tracking-wide text-ink-faint">Mua sắm</p>
          <ul className="space-y-1.5 text-sm text-ink-muted">
            <li><Link href="/products" className="hover:text-ignition">Tất cả phụ kiện</Link></li>
            <li><Link href="/promotions" className="hover:text-ignition">Khuyến mãi</Link></li>
            <li><Link href="/orders" className="hover:text-ignition">Đơn hàng của tôi</Link></li>
            <li><Link href="/returns" className="hover:text-ignition">Yêu cầu đổi trả</Link></li>
          </ul>
        </div>

        <div>
          <p className="mb-2 font-mono text-xs uppercase tracking-wide text-ink-faint">Chăm sóc khách hàng</p>
          <ul className="space-y-1.5 text-sm text-ink-muted">
            <li>Hotline: <span className="text-ink">{store.contact.hotline}</span></li>
            <li>Email: {store.contact.email}</li>
            <li>{store.contact.workingHours}</li>
            <li><Link href="/support" className="text-ignition hover:underline">Gửi yêu cầu hỗ trợ</Link></li>
          </ul>
        </div>
      </div>
      {/* Bản đồ vị trí cửa hàng (Google Maps nhúng theo địa chỉ, không cần API key) */}
      <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm text-ink">
            <MapPin size={16} className="text-ignition" />
            <span className="font-medium">Địa chỉ cửa hàng:</span>
            <span className="text-ink-muted">{store.contact.address}</span>
          </p>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.contact.address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-ignition hover:underline"
          >
            Chỉ đường bằng Google Maps →
          </a>
        </div>
        <iframe
          title="Bản đồ cửa hàng"
          src={`https://maps.google.com/maps?q=${encodeURIComponent(store.contact.address)}&hl=vi&z=16&output=embed`}
          className="h-64 w-full rounded-lg border border-asphalt-border"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>

      <p className="border-t border-asphalt-border py-4 text-center text-xs text-ink-faint">
        © {new Date().getFullYear()} MotoParts AI · Đồ án tốt nghiệp
      </p>
    </footer>
  );
}
