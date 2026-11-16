"use client";

import { Check, MapPin, Package, Truck, PackageCheck, XCircle } from "lucide-react";
import { Order } from "@/lib/types";

// Bản đồ Google nhúng theo tên địa điểm (không cần API key): hiển thị vị trí mốc hành trình mới nhất
function MapEmbed({ query }: { query: string }) {
  return (
    <iframe
      title={`Bản đồ ${query}`}
      src={`https://maps.google.com/maps?q=${encodeURIComponent(query)}&hl=vi&z=14&output=embed`}
      className="h-52 w-full rounded-lg border border-asphalt-border"
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
    />
  );
}

const STEPS = [
  { key: "pending", label: "Đã đặt hàng", icon: Package },
  { key: "confirmed", label: "Đã xác nhận", icon: Check },
  { key: "shipping", label: "Đang giao", icon: Truck },
  { key: "completed", label: "Hoàn tất", icon: PackageCheck },
] as const;

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });

// Theo dõi hành trình đơn hàng: thanh tiến trình 4 bước + vị trí hiện tại trên bản đồ + dòng thời gian chi tiết
export function OrderTracking({ order }: { order: Order }) {
  const cancelled = order.orderStatus === "cancelled";
  const currentIdx = STEPS.findIndex((s) => s.key === order.orderStatus);

  // Đơn cũ (tạo trước khi có tính năng này) chưa có mốc nào -> dựng 1 mốc từ ngày đặt để timeline không trống
  const events = [...(order.trackingEvents?.length ? order.trackingEvents : [{ title: "Đơn hàng đã được đặt thành công", at: order.createdAt }])].reverse();

  // Vị trí hiện tại = mốc MỚI NHẤT có ghi địa điểm; chỉ hiện bản đồ khi đơn còn đang di chuyển
  const latestWithLocation = events.find((e) => e.location);
  const showMap = !cancelled && order.orderStatus !== "completed" && !!latestWithLocation;

  return (
    <section className="mt-6 rounded-lg border border-asphalt-border bg-asphalt-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-lg font-bold uppercase text-ink">Hành trình đơn hàng</h2>
        {(order.carrier || order.trackingCode) && (
          <p className="text-xs text-ink-muted">
            {order.carrier}
            {order.trackingCode && (
              <>
                {order.carrier && " · "}Mã vận đơn: <span className="font-mono text-ignition">{order.trackingCode}</span>
              </>
            )}
          </p>
        )}
      </div>

      {cancelled ? (
        <p className="mb-4 flex items-center gap-2 text-sm text-red-400">
          <XCircle size={16} /> Đơn hàng đã hủy
        </p>
      ) : (
        <ol className="mb-5 flex items-center">
          {STEPS.map((step, i) => {
            const done = i <= currentIdx;
            const Icon = step.icon;
            return (
              <li key={step.key} className="flex flex-1 items-center last:flex-none">
                <div className="flex flex-col items-center gap-1">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full border-2 ${
                      done ? "border-ignition bg-ignition text-asphalt" : "border-asphalt-border text-ink-faint"
                    }`}
                  >
                    <Icon size={16} />
                  </span>
                  <span className={`text-center text-[11px] ${done ? "text-ink" : "text-ink-faint"}`}>{step.label}</span>
                </div>
                {i < STEPS.length - 1 && (
                  <span className={`mx-1 mb-5 h-0.5 flex-1 ${i < currentIdx ? "bg-ignition" : "bg-asphalt-border"}`} />
                )}
              </li>
            );
          })}
        </ol>
      )}

      {showMap && latestWithLocation && (
        <div className="mb-5">
          <p className="mb-2 flex items-center gap-1.5 text-sm text-ink">
            <MapPin size={15} className="text-ignition" />
            Vị trí mới nhất: <span className="font-medium">{latestWithLocation.location}</span>
          </p>
          <MapEmbed query={latestWithLocation.location!} />
        </div>
      )}

      <ul className="space-y-0">
        {events.map((e, i) => (
          <li key={`${e.at}-${i}`} className="relative flex gap-3 pb-4 last:pb-0">
            {i < events.length - 1 && <span className="absolute left-[5px] top-3 h-full w-px bg-asphalt-border" />}
            <span className={`relative mt-1 h-[11px] w-[11px] shrink-0 rounded-full ${i === 0 ? "bg-ignition ring-4 ring-ignition/20" : "bg-asphalt-border"}`} />
            <div>
              <p className={`text-sm ${i === 0 ? "font-semibold text-ink" : "text-ink-muted"}`}>{e.title}</p>
              {e.location && (
                <p className="flex items-center gap-1 text-xs text-ink-muted">
                  <MapPin size={11} /> {e.location}
                </p>
              )}
              {e.note && <p className="text-xs text-ink-faint">{e.note}</p>}
              <p className="font-mono text-[10px] text-ink-faint">{fmt(e.at)}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
